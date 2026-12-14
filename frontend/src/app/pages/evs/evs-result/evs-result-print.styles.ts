/**
 * CSS phiếu in kết quả đánh giá (mô phỏng viewConfirmTargetInfoPrint.jsp bản cũ). Dùng chung cho
 * phần xem trước trong modal (ViewEncapsulation.None) và cửa sổ in (printEvsResultSheets).
 */
export const EVS_RESULT_PRINT_CSS = `
.verp-sheet { background: #fff; color: #000; font: 12px/1.5 Arial, sans-serif; padding: 5px 10px 20px; }
.verp-sheet + .verp-sheet { border-top: 1px dashed #bbb; margin-top: 12px; }
.verp-title { font: bold 14px/20px Arial, sans-serif; margin: 8px 0 4px; }
.verp-table { width: 100%; border-collapse: collapse; margin-bottom: 6px; table-layout: fixed; }
.verp-table th, .verp-table td { border: 1px solid #b8c7dc; padding: 5px; vertical-align: top; word-wrap: break-word; }
.verp-table th, .verp-table .verp-th { background: #e8eef7; font-weight: bold; text-align: center; }
.verp-head td { background: #e8eef7; text-align: left; }
.verp-head .verp-group { font-weight: bold; }
.verp-center { text-align: center; }
.verp-right { text-align: right; }
.verp-rich { white-space: pre-wrap; }
@media print {
  .verp-sheet { page-break-after: always; break-after: page; border: none !important; margin: 0 !important; }
  .verp-sheet:last-child { page-break-after: auto; break-after: auto; }
}
`;

/** In nội dung phần tử areaId ra cửa sổ mới (A4 dọc, mỗi người 1 trang). */
export function printEvsResultSheets(areaId: string, title: string): boolean {
  const area = document.getElementById(areaId);
  if (!area) return false;
  const win = window.open('', '_blank');
  if (!win) return false;
  const css = `@page { size: A4 portrait; margin: 10mm; }
    html, body { margin: 0; padding: 0; background: #fff; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    ${EVS_RESULT_PRINT_CSS}`;
  const safeTitle = title.replace(/[<>&]/g, '');
  win.document.write(
    `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${safeTitle}</title><style>${css}</style></head><body>${area.innerHTML}</body></html>`,
  );
  win.document.close();
  win.onload = () => {
    win.focus();
    win.print();
    win.close();
  };
  return true;
}
