import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { SearchProvider } from '@/components/SearchProvider';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  variable: '--font-be-vietnam',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Fish AI phim — Phim ngắn & Series AI trực tuyến',
    template: '%s | Fish AI phim',
  },
  description:
    'Xem phim ngắn, phim bộ và series sáng tạo bằng trí tuệ nhân tạo với trải nghiệm điện ảnh mượt mà trên mọi thiết bị.',
};

function NavbarFallback() {
  return (
    <header className="sticky top-0 z-50 h-16 w-full border-b border-white/[0.06] bg-[#090d16]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="h-8 w-40 rounded-lg bg-white/5" />
        <div className="h-9 w-24 rounded-full bg-white/5" />
      </div>
    </header>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} h-full dark`}>
      <body className="flex min-h-full flex-col bg-[#090d16] text-slate-50 antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
        <SearchProvider>
          <Suspense fallback={<NavbarFallback />}>
            <Navbar />
          </Suspense>
          <main className="flex flex-1 flex-col">{children}</main>
          <Footer />
        </SearchProvider>
      </body>
    </html>
  );
}
