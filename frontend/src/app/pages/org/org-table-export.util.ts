import * as XLSX from 'xlsx';

/**
 * Xuất bảng ra file .xlsx phía client. Thay cho /disc/autoExcel/exportLOtImportExcel?SQL_SEQMEAN=... của
 * bản cũ (xuất theo SQL cấu hình sẵn) - ở đây xuất đúng các cột đang hiển thị trên màn hình.
 * `headerRows` cho phép nhiều dòng tiêu đề (bảng có tiêu đề gộp "Trước/Hiện tại").
 */
export function exportRowsToXlsx(
  fileName: string,
  sheetName: string,
  headerRows: string[][],
  dataRows: (string | number | null | undefined)[][],
): void {
  const aoa = [...headerRows, ...dataRows.map((r) => r.map((v) => (v === null || v === undefined ? '' : v)))];
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  const colCount = Math.max(...aoa.map((r) => r.length));
  worksheet['!cols'] = Array.from({ length: colCount }, () => ({ wch: 18 }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}

/** In 1 vùng HTML (bản cũ gọi print() cho div sysLong="printDiv") - mở cửa sổ tạm chỉ chứa nội dung cần in. */
export function printElement(element: HTMLElement | null | undefined, title: string): void {
  if (!element) return;
  const win = window.open('', '_blank', 'width=1100,height=800');
  if (!win) return;
  const safeTitle = title.replace(/[<>&]/g, '');
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${safeTitle}</title>
<style>
  body { font-family: Arial, sans-serif; font-size: 12px; margin: 12px; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #999; padding: 4px 6px; text-align: left; }
  th { background: #f0f0f0; }
  input, button, .ant-checkbox, .ant-table-selection-column { display: none !important; }
</style></head><body><h3>${safeTitle}</h3>${element.innerHTML}</body></html>`);
  win.document.close();
  win.focus();
  win.print();
  win.close();
}
