import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

/**
 * Tooltip nội dung đầy đủ cho ô nz-table bị cắt "..." (white-space: nowrap + text-overflow: ellipsis,
 * xem styles.scss). Thay vì thêm [title] vào từng <td> ở mọi trang, chỉ cần 1 listener mouseover
 * toàn cục: khi chuột vào ô (th/td) mà nội dung thực sự tràn (scrollWidth > clientWidth) thì gắn
 * title = text của ô; ô không bị cắt thì gỡ title tự gắn trước đó (vd. sau khi kéo rộng cột).
 * Không đụng tới ô đã có title do trang tự khai báo.
 *
 * Service singleton, listener sống cùng vòng đời app nên không cần gỡ.
 */
const AUTO_FLAG = 'tctAuto';

@Injectable({ providedIn: 'root' })
export class TableCellTitleService {
  private readonly document = inject(DOCUMENT);
  private started = false;

  init(): void {
    if (this.started) {
      return;
    }
    this.started = true;
    this.document.addEventListener('mouseover', (event) => this.onMouseOver(event), { passive: true });
  }

  private onMouseOver(event: Event): void {
    const target = event.target as HTMLElement | null;
    const cell = target?.closest?.('.ant-table-thead > tr > th, .ant-table-tbody > tr > td') as HTMLElement | null;
    if (!cell) {
      return;
    }
    const autoTitle = cell.dataset[AUTO_FLAG] === '1';
    // Ô có title do trang tự đặt => giữ nguyên
    if (cell.hasAttribute('title') && !autoTitle) {
      return;
    }
    const overflowing = cell.scrollWidth > cell.clientWidth + 1;
    const text = overflowing ? (cell.textContent ?? '').replace(/\s+/g, ' ').trim() : '';
    if (text) {
      cell.setAttribute('title', text);
      cell.dataset[AUTO_FLAG] = '1';
    } else if (autoTitle) {
      cell.removeAttribute('title');
      delete cell.dataset[AUTO_FLAG];
    }
  }
}
