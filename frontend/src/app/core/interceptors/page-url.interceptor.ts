import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Gắn header X-Page-Url (màn hình đang mở, không có ?query) cho request cùng origin, để backend
 * (UserActionLogInterceptor) ghi nhật ký thao tác theo từng giao diện - xem /sys/rightsManagement/viewLoginInfo.
 */
export const pageUrlInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/') || req.url.startsWith('//') || req.headers.has('X-Page-Url')) {
    return next(req);
  }
  const page = inject(Router).url.split(/[?#]/)[0];
  if (!page || page === '/') {
    return next(req);
  }
  return next(req.clone({ setHeaders: { 'X-Page-Url': page } }));
};
