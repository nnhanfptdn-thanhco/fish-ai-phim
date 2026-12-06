import { Suspense } from 'react';
import { HomeClient } from '@/components/HomeClient';
import { getPublicMovies } from '@/lib/supabase/queries';
import { HomeSkeleton } from './loading';

async function MoviesFeed() {
  const { movies, configured } = await getPublicMovies();
  return <HomeClient movies={movies} configured={configured} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <MoviesFeed />
    </Suspense>
  );
}
