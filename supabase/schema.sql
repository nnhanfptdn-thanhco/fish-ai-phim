-- ============================================================================
-- FISH AI PHIM — SUPABASE DATABASE, RLS, RPC & STORAGE SCHEMA
-- Chạy toàn bộ file này một lần trong Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Extension hỗ trợ sinh UUID (thường đã bật sẵn trên Supabase)
create extension if not exists pgcrypto;

-- 2. Hàm Trigger tự động cập nhật cột updated_at khi chỉnh sửa bản ghi
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3. Bảng movies: Lưu danh sách bộ phim / series AI
create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  genre text not null default 'Khác',
  status text not null default 'ongoing' check (status in ('ongoing', 'completed')),
  aspect_ratio text not null default '16:9' check (aspect_ratio in ('16:9', '9:16')),
  poster_url text,
  banner_url text,
  is_featured boolean not null default false,
  views bigint not null default 0 check (views >= 0),
  likes bigint not null default 0 check (likes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Bảng episodes: Lưu danh sách từng tập của mỗi bộ phim
create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  movie_id uuid not null references public.movies(id) on delete cascade,
  episode_number integer not null check (episode_number > 0),
  title text not null default '',
  description text not null default '',
  video_url text not null,
  duration text,
  views bigint not null default 0 check (views >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- DEFERRABLE để hỗ trợ hoán đổi thứ tự 2 tập trong một transaction mà không bị trùng khóa
  constraint episodes_movie_ep_unique unique (movie_id, episode_number) deferrable initially deferred
);

-- 5. Indexes tối ưu truy vấn trang chủ, lọc thể loại, banner và trang xem phim
create index if not exists idx_movies_created_at on public.movies (created_at desc);
create index if not exists idx_movies_genre on public.movies (genre);
create index if not exists idx_movies_is_featured on public.movies (is_featured) where is_featured = true;
create index if not exists idx_episodes_movie_id_number on public.episodes (movie_id, episode_number asc);

-- 6. Gắn Trigger updated_at cho cả 2 bảng
drop trigger if exists set_movies_updated_at on public.movies;
create trigger set_movies_updated_at
  before update on public.movies
  for each row execute function public.handle_updated_at();

drop trigger if exists set_episodes_updated_at on public.episodes;
create trigger set_episodes_updated_at
  before update on public.episodes
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS)
-- - Người xem công khai (anon): chỉ được SELECT phim và tập phim.
-- - Quản trị viên đã đăng nhập (authenticated): toàn quyền INSERT / UPDATE / DELETE.
-- ============================================================================
alter table public.movies enable row level security;
alter table public.episodes enable row level security;

-- Policies cho bảng movies
drop policy if exists "Public can view movies" on public.movies;
create policy "Public can view movies"
  on public.movies
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated admin can insert movies" on public.movies;
create policy "Authenticated admin can insert movies"
  on public.movies
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated admin can update movies" on public.movies;
create policy "Authenticated admin can update movies"
  on public.movies
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete movies" on public.movies;
create policy "Authenticated admin can delete movies"
  on public.movies
  for delete
  to authenticated
  using (true);

-- Policies cho bảng episodes
drop policy if exists "Public can view episodes" on public.episodes;
create policy "Public can view episodes"
  on public.episodes
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated admin can insert episodes" on public.episodes;
create policy "Authenticated admin can insert episodes"
  on public.episodes
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated admin can update episodes" on public.episodes;
create policy "Authenticated admin can update episodes"
  on public.episodes
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete episodes" on public.episodes;
create policy "Authenticated admin can delete episodes"
  on public.episodes
  for delete
  to authenticated
  using (true);

-- ============================================================================
-- 8. RPC FUNCTIONS (An toàn cho người xem công khai tăng view / thả tim)
-- ============================================================================

-- Tăng lượt xem khi người dùng mở xem một tập phim
create or replace function public.increment_movie_view(
  p_movie_id uuid,
  p_episode_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.movies
  set views = views + 1
  where id = p_movie_id;

  if p_episode_id is not null then
    update public.episodes
    set views = views + 1
    where id = p_episode_id and movie_id = p_movie_id;
  end if;
end;
$$;

revoke all on function public.increment_movie_view(uuid, uuid) from public;
grant execute on function public.increment_movie_view(uuid, uuid) to anon, authenticated;

-- Thả tim / Bỏ tim cho bộ phim (p_delta chỉ nhận +1 hoặc -1)
create or replace function public.toggle_movie_like(
  p_movie_id uuid,
  p_delta integer
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_likes bigint;
begin
  if p_delta not in (-1, 1) then
    raise exception 'Invalid like delta';
  end if;

  update public.movies
  set likes = greatest(0, likes + p_delta)
  where id = p_movie_id
  returning likes into v_likes;

  return coalesce(v_likes, 0);
end;
$$;

revoke all on function public.toggle_movie_like(uuid, integer) from public;
grant execute on function public.toggle_movie_like(uuid, integer) to anon, authenticated;

-- Hoán đổi thứ tự 2 tập phim trong cùng một bộ phim (chỉ dành cho Admin đã đăng nhập)
create or replace function public.swap_episode_order(
  p_episode_a uuid,
  p_episode_b uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_movie_a uuid;
  v_movie_b uuid;
  v_num_a integer;
  v_num_b integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select movie_id, episode_number into v_movie_a, v_num_a
  from public.episodes where id = p_episode_a;

  select movie_id, episode_number into v_movie_b, v_num_b
  from public.episodes where id = p_episode_b;

  if v_movie_a is null or v_movie_b is null or v_movie_a <> v_movie_b then
    raise exception 'Episodes must exist and belong to the same movie';
  end if;

  set constraints episodes_movie_ep_unique deferred;

  update public.episodes set episode_number = v_num_b where id = p_episode_a;
  update public.episodes set episode_number = v_num_a where id = p_episode_b;
end;
$$;

revoke all on function public.swap_episode_order(uuid, uuid) from public;
grant execute on function public.swap_episode_order(uuid, uuid) to authenticated;

-- ============================================================================
-- 9. SUPABASE STORAGE BUCKET & POLICIES ('media')
-- Lưu ảnh poster, banner và các file video ngắn (giới hạn 50MB/file ở gói Free)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  52428800,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read media bucket" on storage.objects;
create policy "Public can read media bucket"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'media');

drop policy if exists "Authenticated admin can upload media" on storage.objects;
create policy "Authenticated admin can upload media"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'media');

drop policy if exists "Authenticated admin can update media" on storage.objects;
create policy "Authenticated admin can update media"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'media')
  with check (bucket_id = 'media');

drop policy if exists "Authenticated admin can delete media" on storage.objects;
create policy "Authenticated admin can delete media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'media');
