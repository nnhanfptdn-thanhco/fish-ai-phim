import type { Episode, Movie, MovieDetail, MovieWithEpisodeCount } from '@/types/database';
import { createServerSupabaseClient } from './server';

interface RawMovieRow extends Movie {
  episodes?: Array<{ count: number }> | null;
}

export async function getPublicMovies(): Promise<{
  movies: MovieWithEpisodeCount[];
  configured: boolean;
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { movies: [], configured: false };
  }

  try {
    const { data, error } = await supabase
      .from('movies')
      .select('*, episodes(count)')
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });

    if (error || !data) {
      return { movies: [], configured: true };
    }

    const movies: MovieWithEpisodeCount[] = (data as RawMovieRow[]).map((row) => {
      const episodeCount = row.episodes?.[0]?.count ?? 0;
      return {
        id: row.id,
        title: row.title,
        slug: row.slug,
        description: row.description ?? '',
        genre: row.genre ?? 'Khác',
        status: row.status === 'completed' ? 'completed' : 'ongoing',
        aspect_ratio: row.aspect_ratio === '9:16' ? '9:16' : '16:9',
        poster_url: row.poster_url ?? null,
        banner_url: row.banner_url ?? null,
        is_featured: Boolean(row.is_featured),
        views: Number(row.views ?? 0),
        likes: Number(row.likes ?? 0),
        created_at: row.created_at,
        updated_at: row.updated_at,
        episode_count: Number(episodeCount),
      };
    });

    return { movies, configured: true };
  } catch {
    return { movies: [], configured: true };
  }
}

export async function getMovieBySlug(slug: string): Promise<{
  movie: MovieDetail | null;
  related: MovieWithEpisodeCount[];
  configured: boolean;
}> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { movie: null, related: [], configured: false };
  }

  try {
    const { data: movieRow, error: movieError } = await supabase
      .from('movies')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (movieError || !movieRow) {
      return { movie: null, related: [], configured: true };
    }

    const { data: episodesRows } = await supabase
      .from('episodes')
      .select('*')
      .eq('movie_id', movieRow.id)
      .order('episode_number', { ascending: true });

    const { data: relatedRows } = await supabase
      .from('movies')
      .select('*, episodes(count)')
      .neq('id', movieRow.id)
      .order('created_at', { ascending: false })
      .limit(6);

    const movie: MovieDetail = {
      ...(movieRow as Movie),
      status: movieRow.status === 'completed' ? 'completed' : 'ongoing',
      aspect_ratio: movieRow.aspect_ratio === '9:16' ? '9:16' : '16:9',
      episodes: ((episodesRows ?? []) as Episode[]).map((ep) => ({
        ...ep,
        episode_number: Number(ep.episode_number),
        views: Number(ep.views ?? 0),
      })),
    };

    const related: MovieWithEpisodeCount[] = ((relatedRows ?? []) as RawMovieRow[]).map(
      (row) => ({
        id: row.id,
        title: row.title,
        slug: row.slug,
        description: row.description ?? '',
        genre: row.genre ?? 'Khác',
        status: row.status === 'completed' ? 'completed' : 'ongoing',
        aspect_ratio: row.aspect_ratio === '9:16' ? '9:16' : '16:9',
        poster_url: row.poster_url ?? null,
        banner_url: row.banner_url ?? null,
        is_featured: Boolean(row.is_featured),
        views: Number(row.views ?? 0),
        likes: Number(row.likes ?? 0),
        created_at: row.created_at,
        updated_at: row.updated_at,
        episode_count: Number(row.episodes?.[0]?.count ?? 0),
      })
    );

    return { movie, related, configured: true };
  } catch {
    return { movie: null, related: [], configured: true };
  }
}
