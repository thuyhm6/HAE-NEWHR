import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';

const PAGE_VIEW_URL = '/api/user-action/page-view';

/**
 * Báo backend mỗi lần người dùng mở/chuyển sang 1 màn hình (NavigationEnd) để nhật ký thao tác có dòng
 * "Mở giao diện" kể cả khi màn hình không gọi API nào. Khởi động ở app-shell (chỉ khi đã đăng nhập).
 */
@Injectable({ providedIn: 'root' })
export class UserActionTrackerService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private sub?: Subscription;

  start(): void {
    if (this.sub) return;
    this.report(this.router.url);
    this.sub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => this.report(e.urlAfterRedirects));
  }

  stop(): void {
    this.sub?.unsubscribe();
    this.sub = undefined;
  }

  private report(url: string): void {
    const page = (url ?? '').split(/[?#]/)[0];
    if (!page || page === '/' || page.startsWith('/login')) return;
    // Lỗi ghi nhận không được ảnh hưởng người dùng -> bỏ qua.
    this.http
      .post(PAGE_VIEW_URL, null, { params: new HttpParams().set('url', page), headers: { 'X-Page-Url': page } })
      .subscribe({ error: () => undefined });
  }
}
