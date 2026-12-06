'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Eye, EyeOff, Lock, LogIn } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { FishLogo } from '@/components/FishLogo';

interface LoginFormProps {
  configured: boolean;
}

export function LoginForm({ configured }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!configured) return;

    setError(null);
    setLoading(true);

    const supabase = createClient();
    if (!supabase) {
      setError('Chưa cấu hình biến môi trường Supabase.');
      setLoading(false);
      return;
    }

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError) {
      setError('Email hoặc mật khẩu quản trị không chính xác.');
      setLoading(false);
      return;
    }

    setPassword('');
    setLoading(false);
    router.push('/admin');
    router.refresh();
  };

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-md rounded-3xl border border-white/[0.08] bg-[#0f172a]/85 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        <div className="flex flex-col items-center text-center">
          <FishLogo />
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-50">
            Đăng nhập Quản trị
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Dành riêng cho quản trị viên đăng tải và quản lý kho phim AI.
          </p>
        </div>

        {!configured && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div>
              <p className="font-semibold text-amber-100">
                Chưa kết nối Supabase
              </p>
              <p className="mt-1 leading-relaxed text-amber-200/90">
                Hãy tạo project Supabase miễn phí, chạy file{' '}
                <code className="font-semibold">supabase/schema.sql</code> và cấu
                hình <code className="font-semibold">NEXT_PUBLIC_SUPABASE_URL</code>{' '}
                cùng <code className="font-semibold">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{' '}
                theo hướng dẫn trong <code className="font-semibold">HUONG_DAN_DEPLOY.md</code>.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Email quản trị
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              disabled={!configured || loading}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@fishaiphim.com"
              className="h-11 w-full rounded-xl border border-white/12 bg-[#090d16] px-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Mật khẩu
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                disabled={!configured || loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="h-11 w-full rounded-xl border border-white/12 bg-[#090d16] pl-4 pr-11 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-200"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!configured || loading}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 text-sm font-bold text-[#090d16] shadow-[0_8px_28px_-6px_rgba(6,182,212,0.6)] transition-[filter,transform] duration-150 hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <span>Đang xác thực...</span>
            ) : (
              <>
                {configured ? (
                  <LogIn className="h-4 w-4" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                <span>Đăng nhập hệ thống</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
