/**
 * CSS của phiếu lương - dùng chung cho hiển thị trên màn hình (ViewEncapsulation.None)
 * và cửa sổ in (printPayStubSheets). Mọi class có tiền tố "pss-" (pay-stub-sheet)
 * để không đụng các màn hình khác.
 */
export const PAY_STUB_SHEET_CSS = `
.pss-sheet { width: 850px; max-width: 100%; margin: 0 auto 16px; padding: 16px 20px 24px; background: #fff;
  color: #222; font-family: Arial, Helvetica, sans-serif; font-size: 12px; box-sizing: border-box;
  border: 1px solid #e5e7eb; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06); }
.pss-sheet *, .pss-sheet *::before, .pss-sheet *::after { box-sizing: border-box; }
.pss-header { display: flex; align-items: center; margin-bottom: 12px; }
.pss-header-side { width: 25%; }
.pss-header-side img { max-height: 48px; max-width: 100%; }
.pss-title { flex: 1; text-align: center; font-size: 20px; font-weight: bold; line-height: 1.4; }
.pss-title-date { display: block; font-size: 16px; font-weight: normal; }
.pss-section { margin: 14px 0 4px; padding: 3px 8px; font-size: 13px; font-weight: bold; color: #1f3a5f;
  border-left: 4px solid #1f3a5f; background: #eef3f9; }
.pss-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.pss-table + .pss-table { margin-top: -1px; }
.pss-table td { border: 1px solid #c9ced6; padding: 5px 6px; vertical-align: middle; word-break: break-word; }
.pss-table td.pss-th { background: #f2f4f7; font-weight: bold; color: #333; }
.pss-c { text-align: center; }
.pss-l { text-align: left; }
.pss-r { text-align: right; }
.pss-b { font-weight: bold; }
.pss-sum td { background: #fafbfc; }
.pss-net td { background: #fef9e7; font-size: 13px; }
.pss-gap { height: 16px; }
.pss-empty { color: #999; }
@media print {
  .pss-sheet { border: none; box-shadow: none; margin: 0 auto; padding: 0; page-break-after: always; break-after: page; }
  .pss-sheet:last-child { page-break-after: auto; break-after: auto; }
  .pss-table tr { page-break-inside: avoid; break-inside: avoid; }
  .pss-section { break-after: avoid; page-break-after: avoid; }
}
`;

/** In các phiếu lương đang hiển thị trong phần tử areaId (mở cửa sổ mới, mỗi phiếu 1 trang A4). */
export function printPayStubSheets(areaId: string): boolean {
  const area = document.getElementById(areaId);
  if (!area) return false;
  const win = window.open('', '_blank');
  if (!win) return false;
  const css = `@page { size: A4 portrait; margin: 8mm; }
    html, body { margin: 0; padding: 0; background: #fff; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    ${PAY_STUB_SHEET_CSS}`;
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
