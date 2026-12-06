import { Suspense } from 'react';
import Link from 'next/link';
import { Film, Home } from 'lucide-react';
import { WatchClient } from '@/components/WatchClient';
import { getMovieBySlug } from '@/lib/supabase/queries';
import { WatchSkeleton } from './loading';

interface WatchPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ep?: string }>;
}

async function WatchContent({ params, searchParams }: WatchPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { movie, related } = await getMovieBySlug(slug);

  if (!movie) {
    return (
      <section className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
          <Film className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-50">
          Không tìm thấy bộ phim này
        </h1>
        <p className="mt-2 text-base text-slate-300">
          Bộ phim có thể đã bị gỡ hoặc đường dẫn chưa chính xác.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-cyan-400 px-5 text-sm font-semibold text-[#090d16] hover:brightness-110"
          >
            <Home className="h-4 w-4" />
            <span>Về trang chủ</span>
          </Link>
          <Link
            href="/admin"
            className="inline-flex h-10 items-center rounded-full border border-white/15 px-5 text-sm font-medium text-slate-200 hover:border-cyan-400/50"
          >
            Trang quản trị
          </Link>
        </div>
      </section>
    );
  }

  const parsedEp = query.ep ? Number.parseInt(query.ep, 10) : NaN;
  const initialEpNumber =
    Number.isFinite(parsedEp) && parsedEp > 0 ? parsedEp : null;

  return (
    <WatchClient
      movie={movie}
      related={related}
      initialEpNumber={initialEpNumber}
    />
  );
}

export default function WatchPage({ params, searchParams }: WatchPageProps) {
  return (
    <Suspense fallback={<WatchSkeleton />}>
      <WatchContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
