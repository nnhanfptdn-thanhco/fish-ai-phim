import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { getPublicMovies } from '@/lib/supabase/queries';
import { createServerSupabaseClient } from '@/lib/supabase/server';

async function AdminGate() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect('/admin/login');
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/admin/login');
  }

  const { movies } = await getPublicMovies();

  return (
    <AdminDashboard
      initialMovies={movies}
      adminEmail={user.email ?? 'Admin'}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <div className="h-14 w-72 rounded-xl skeleton-shimmer" />
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-2xl skeleton-shimmer" />
            ))}
          </div>
          <div className="mt-6 h-72 w-full rounded-2xl skeleton-shimmer" />
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}
