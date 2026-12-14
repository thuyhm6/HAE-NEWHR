/**
 * Tiện ích ngày dùng chung cho các trang module recruitManage - dữ liệu ngày ở các bảng
 * HR_RECRUIT_REGISTER_INFO / HR_EXPERIENCE_INSIDE lưu dạng chuỗi DD/MM/YYYY (một số bản ghi cũ
 * dùng DD.MM.YYYY) nên cần chuyển qua lại với Date của nz-date-picker.
 */
export function formatDdMmYyyy(date: Date | null | undefined): string {
  if (!date) return '';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${date.getFullYear()}`;
}

export function parseDdMmYyyy(value: string | null | undefined): Date | null {
  if (!value) return null;
  const m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/.exec(value.trim());
  if (!m) return null;
  const date = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return isNaN(date.getTime()) ? null : date;
}

/** Ngày cách hôm nay n tháng (giống DateUtil.getMonthStrAgo dự án cũ). */
export function monthsAgo(n: number): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  return d;
}
