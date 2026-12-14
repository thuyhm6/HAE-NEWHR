import { Injectable } from '@angular/core';

/** Các thao tác điều hướng do AppShellComponent cung cấp cho trang con. */
export interface ShellNavigationHandler {
  /** Mở url (SyMenu.menuUrl cũ) dưới dạng tab nội bộ - tra MIGRATED_ROUTES như menu sidebar. */
  openUrl(url: string, title: string): void;
  /** Mở nhánh menu có menuCode tương ứng trên sidebar; trả về false nếu không tìm thấy. */
  openMenuByCode(menuCode: string): boolean;
}

/**
 * Cầu nối để trang nằm trong shell (vd. hrm-home) mở tab/menu mà không phải biết
 * MIGRATED_ROUTES hay cây menu - AppShellComponent đăng ký handler lúc khởi tạo.
 */
@Injectable({ providedIn: 'root' })
export class ShellNavigationService {
  private handler: ShellNavigationHandler | null = null;

  register(handler: ShellNavigationHandler): void {
    this.handler = handler;
  }

  unregister(handler: ShellNavigationHandler): void {
    if (this.handler === handler) this.handler = null;
  }

  openUrl(url: string, title: string): void {
    this.handler?.openUrl(url, title);
  }

  openMenuByCode(menuCode: string): boolean {
    return this.handler?.openMenuByCode(menuCode) ?? false;
  }
}
