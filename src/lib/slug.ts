/**
 * Chuẩn hóa chuỗi tiếng Việt có dấu thành không dấu phục vụ tìm kiếm realtime.
 */
export function normalizeVietnameseText(input: string): string {
  return input
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Chuyển tên tiếng Việt có dấu thành slug URL thân thiện (ví dụ: "Cá Chép Hóa Rồng" -> "ca-chep-hoa-rong").
 */
export function vietnameseToSlug(input: string): string {
  return normalizeVietnameseText(input)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}
