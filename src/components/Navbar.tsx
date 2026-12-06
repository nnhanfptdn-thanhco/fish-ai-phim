'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, ShieldCheck, X } from 'lucide-react';
import { FishLogo } from './FishLogo';
import { useMovieSearch } from './SearchProvider';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { query, setQuery } = useMovieSearch();

  const [scrolled, setScrolled] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [localInput, setLocalInput] = useState(() => searchParams.get('q') ?? '');

  const isHome = pathname === '/';
  const isAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Đồng bộ query khởi tạo từ URL ?q= khi ở trang chủ
  useEffect(() => {
    const urlQuery = searchParams.get('q') ?? '';
    if (isHome && urlQuery && !query) {
      setQuery(urlQuery);
    }
  }, [isHome, searchParams, query, setQuery]);

  const activeValue = isHome ? query : localInput;

  const handleChange = (value: string) => {
    if (isHome) {
      setQuery(value);
    } else {
      setLocalInput(value);
    }
  };

  const handleClear = () => {
    setQuery('');
    setLocalInput('');
    if (isHome && searchParams.get('q')) {
      router.replace('/', { scroll: false });
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = activeValue.trim();
    if (!isHome) {
      setQuery(trimmed);
      router.push(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : '/');
      setMobileSearchOpen(false);
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-[background-color,border-color,backdrop-filter] duration-200 ${
        scrolled || isAdmin || mobileSearchOpen
          ? 'border-b border-white/[0.08] bg-[#090d16]/85 backdrop-blur-xl'
          : 'border-b border-transparent bg-gradient-to-b from-[#090d16]/85 via-[#090d16]/45 to-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          onClick={() => {
            setQuery('');
            setLocalInput('');
          }}
          className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          aria-label="Fish AI phim - Trang chủ"
        >
          <FishLogo />
        </Link>

        {/* Thanh tìm kiếm trên Desktop / Tablet */}
        {!isAdmin && (
          <form
            onSubmit={handleSubmit}
            className="hidden flex-1 max-w-md md:flex items-center"
            role="search"
          >
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={activeValue}
                onChange={(e) => handleChange(e.target.value)}
                placeholder="Tìm tên phim, thể loại..."
                aria-label="Tìm kiếm phim"
                className="h-10 w-full rounded-full border border-white/10 bg-white/[0.06] pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-400 backdrop-blur-md transition-[border-color,background-color] duration-150 focus:border-cyan-400/70 focus:bg-[#0f172a]/90 focus:outline-none"
              />
              {activeValue && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-slate-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </form>
        )}

        <div className="flex items-center gap-2 shrink-0">
          {!isAdmin && (
            <button
              type="button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              aria-label="Mở thanh tìm kiếm"
              aria-expanded={mobileSearchOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-300 md:hidden"
            >
              {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>
          )}

          {isAdmin ? (
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-3.5 text-sm font-medium text-slate-100 transition-[background-color,border-color,color] duration-150 hover:border-cyan-400/50 hover:bg-cyan-500/15 hover:text-cyan-200"
            >
              <span>Trang xem phim</span>
            </Link>
          ) : (
            <Link
              href="/admin"
              aria-label="Trang quản trị"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3.5 text-sm font-medium text-slate-200 transition-[background-color,border-color,color] duration-150 hover:border-cyan-400/50 hover:bg-cyan-500/15 hover:text-cyan-200"
            >
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
              <span className="hidden sm:inline">Quản trị</span>
            </Link>
          )}
        </div>
      </div>

      {/* Thanh tìm kiếm mở rộng trên Mobile */}
      {!isAdmin && mobileSearchOpen && (
        <div className="border-t border-white/[0.06] px-4 py-3 md:hidden">
          <form onSubmit={handleSubmit} role="search" className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={activeValue}
              onChange={(e) => handleChange(e.target.value)}
              placeholder="Tìm tên phim, thể loại..."
              aria-label="Tìm kiếm phim trên điện thoại"
              autoFocus
              className="h-10 w-full rounded-full border border-white/12 bg-[#0f172a] pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-400 focus:border-cyan-400/70 focus:outline-none"
            />
            {activeValue && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Xóa từ khóa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>
        </div>
      )}
    </header>
  );
}
