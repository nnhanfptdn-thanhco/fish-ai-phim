# Hướng dẫn cài đặt Supabase & Vận hành Fish AI phim (100% Miễn phí)

Website **Fish AI phim** hoạt động hoàn toàn miễn phí trên hạ tầng **Supabase (Free)** + **GitHub** + **Vercel (Hobby Free)**.

---

## Bước 1: Tạo Database & Storage miễn phí trên Supabase

1. Truy cập [https://supabase.com](https://supabase.com) và đăng nhập (có thể đăng nhập nhanh bằng GitHub).
2. Chọn **New Project**:
   - Đặt tên dự án (ví dụ: `fish-ai-phim`).
   - Chọn khu vực gần Việt Nam nhất như **Singapore (`ap-southeast-1`)**.
   - Tạo mật khẩu Database rồi bấm **Create new project** (chờ ~1 phút).
3. Vào menu bên trái chọn **SQL Editor** → **New query**:
   - Mở file `supabase/schema.sql` trong dự án này, copy toàn bộ nội dung dán vào SQL Editor và bấm **Run**.
   - Lệnh SQL sẽ tự tạo sẵn bảng `movies`, `episodes`, các hàm tăng lượt xem/thả tim, bảo mật RLS và thư mục Storage `media`.

---

## Bước 2: Tạo tài khoản Admin (chỉ riêng bạn đăng nhập)

1. Trong Supabase Dashboard, vào **Authentication** → **Sign In / Providers** (hoặc **Configuration**):
   - Tắt tùy chọn **Allow new users to sign up** để người ngoài không thể tự đăng ký tài khoản Admin.
2. Vào **Authentication** → **Users** → **Add user** → **Create new user**:
   - Nhập Email và Mật khẩu của riêng bạn → bấm **Create user**.
   - Dùng tài khoản này để đăng nhập tại trang `/admin/login`.

---

## Bước 3: Lấy API Key gắn vào Website

1. Vào **Project Settings** (biểu tượng bánh răng) → **Data API** (hoặc **API Keys**):
   - Copy **Project URL** (`https://xxxxx.supabase.co`).
   - Copy **Publishable / anon public key**.
2. **Nếu chạy trên máy cá nhân:**
   - Tạo file `.env.local` từ `.env.example` và điền 2 giá trị trên, sau đó chạy `npm run dev`.
3. **Trên trang web thật (Vercel):**
   - Vào Vercel Dashboard → chọn dự án `fish-ai-phim` → **Settings** → **Environment Variables**.
   - Thêm 2 biến:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Vào tab **Deployments** → bấm dấu `...` ở bản deploy mới nhất → chọn **Redeploy** để áp dụng ngay.

---

## Bước 4: Mẹo lưu trữ Video miễn phí lâu dài (Không lo hết dung lượng)

Supabase gói Free tặng **500MB Database** và **1GB Storage (tối đa 50MB/file)**. Để đăng hàng trăm tập phim hoàn toàn miễn phí và không bao giờ hết dung lượng:

1. **YouTube Không công khai (Khuyên dùng — Không giới hạn dung lượng):**
   - Tải video lên YouTube ở chế độ **Không công khai (Unlisted)**.
   - Copy đường dẫn video (`https://youtu.be/...` hoặc `https://youtube.com/shorts/...`) dán trực tiếp vào ô **Nguồn Video** trong `/admin`. Trình phát của web sẽ tự động nhúng mượt cả khung ngang `16:9` và khung dọc `9:16`.
2. **Cloudflare R2 (10GB miễn phí mãi mãi, 0 đồng phí băng thông):**
   - Phù hợp nếu bạn muốn dùng file `.mp4` hoặc stream HLS `.m3u8` với trình phát custom riêng của web.
   - Tải video lên R2 Bucket bật Public Access, rồi copy URL `.mp4` / `.m3u8` dán vào ô **Nguồn Video**.
3. **Supabase Storage (Upload trực tiếp trong `/admin`):**
   - Rất tiện để tải trực tiếp **Ảnh Poster**, **Ảnh Banner** và các **clip ngắn AI dưới 50MB** ngay trên giao diện quản trị.
