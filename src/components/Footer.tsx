import Link from 'next/link';
import { FishLogo } from './FishLogo';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/[0.07] bg-[#070b12]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1.5">
          <FishLogo />
          <p className="text-sm text-slate-400">
            Nền tảng xem phim ngắn và series sáng tạo bằng AI miễn phí.
          </p>
        </div>

        <nav className="flex items-center gap-6 text-sm text-slate-400" aria-label="Điều hướng chân trang">
          <Link
            href="/"
            className="transition-colors hover:text-cyan-300"
          >
            Trang chủ
          </Link>
          <Link
            href="/admin"
            className="transition-colors hover:text-cyan-300"
          >
            Trang quản trị
          </Link>
        </nav>
      </div>
    </footer>
  );
}
