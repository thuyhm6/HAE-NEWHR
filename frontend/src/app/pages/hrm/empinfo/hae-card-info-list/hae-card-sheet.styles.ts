/**
 * CSS của Thẻ nhân sự HAE - dùng chung cho hiển thị trên màn hình (ViewEncapsulation.None)
 * và cửa sổ in (printHaeCards). Mô phỏng viewHAECardInfoList.jsp cũ: khung rộng 850px,
 * font Calibri, ô tiêu đề nền #F1F1F1, viền đen, mỗi thẻ một trang.
 * Mọi class có tiền tố "hcv-" để không đụng màn hình khác.
 */
export const HAE_CARD_SHEET_CSS = `
.hcv-sheet { width: 850px; max-width: 100%; margin: 0 auto 16px; padding: 12px 14px 20px; background: #fff;
  color: #000; font-family: Calibri, Arial, Helvetica, sans-serif; font-size: 12px; box-sizing: border-box;
  border: 1px solid #e5e7eb; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06); }
.hcv-sheet *, .hcv-sheet *::before, .hcv-sheet *::after { box-sizing: border-box; }
.hcv-sheet-header { display: flex; align-items: center; height: 40px; margin-bottom: 14px; }
.hcv-sheet-header-side { width: 40%; }
.hcv-sheet-header-side img { max-height: 40px; max-width: 100%; }
.hcv-sheet-title { width: 20%; text-align: center; font-size: 20px; font-weight: bold; }
.hcv-sec-title { margin: 12px 0 2px; font-size: 14px; font-weight: bold; }
.hcv-tbl { width: 100%; border-collapse: collapse; table-layout: fixed; word-break: break-all; }
.hcv-tbl td { border: 1px solid #000; padding: 2px 4px; height: 20px; text-align: center; vertical-align: middle; }
.hcv-tbl td.hcv-th { background: #f1f1f1; }
.hcv-tbl td.hcv-lbl { background: #f1f1f1; text-align: left; }
.hcv-tbl td.hcv-photo { padding: 0 1px; }
.hcv-tbl td.hcv-photo img { width: 90px; height: 118px; object-fit: cover; display: block; margin: 0 auto; }
.hcv-pair { display: flex; gap: 10px; align-items: flex-start; }
.hcv-pair-left { width: 59%; }
.hcv-pair-right { flex: 1; min-width: 0; }
@media print {
  .hcv-sheet { border: none; box-shadow: none; margin: 0 auto; padding: 0; page-break-after: always; break-after: page; }
  .hcv-sheet:last-child { page-break-after: auto; break-after: auto; }
  .hcv-tbl tr { page-break-inside: avoid; break-inside: avoid; }
}
`;

/** In các thẻ đang hiển thị trong phần tử areaId (mở cửa sổ mới, mỗi thẻ 1 trang A4). */
export function printHaeCards(areaId: string): boolean {
  const area = document.getElementById(areaId);
  if (!area) return false;
  const win = window.open('', '_blank');
  if (!win) return false;
  const css = `@page { size: A4 portrait; margin: 8mm; }
    html, body { margin: 0; padding: 0; background: #fff; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    ${HAE_CARD_SHEET_CSS}`;
  win.document.write(
    `<!DOCTYPE html><html><head><meta charset="UTF-8"><base href="${document.baseURI}"><style>${css}</style></head><body>${area.innerHTML}</body></html>`,
  );
  win.document.close();
  win.onload = () => {
    win.focus();
    win.print();
    win.close();
  };
  return true;
}
