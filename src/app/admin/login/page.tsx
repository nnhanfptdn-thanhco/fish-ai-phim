import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/LoginForm';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';

async function LoginContent() {
  const configured = isSupabaseConfigured();
  if (configured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        redirect('/admin');
      }
    }
  }

  return <LoginForm configured={configured} />;
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center p-8">
          <div className="h-80 w-full max-w-md rounded-3xl skeleton-shimmer" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
