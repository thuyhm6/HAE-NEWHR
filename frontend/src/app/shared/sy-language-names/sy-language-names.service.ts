import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Một ô tên theo ngôn ngữ (SY_LANGUAGE x SY_GLOBAL_NAME). */
export interface SyLanguageName {
  language: string;
  description?: string;
  content?: string;
}

const LANGUAGE_NAMES_URL = '/api/sy/languageNames';

/** Backend: SyLanguageNameController (thay taglib <ait:SyLanguage/> bản cũ). */
@Injectable({ providedIn: 'root' })
export class SyLanguageNamesService {
  private readonly http = inject(HttpClient);

  /** Ngôn ngữ đang hoạt động + tên hiện có của mã `no` (bỏ trống khi thêm mới). */
  getLanguageNames(no?: string | null): Promise<SyLanguageName[]> {
    const params: Record<string, string> = {};
    if (no) params['no'] = no;
    return firstValueFrom(this.http.get<SyLanguageName[]>(LANGUAGE_NAMES_URL, { params }));
  }

  /** Đủ tên cho mọi ngôn ngữ (bản cũ: mọi ô đều class='required'). */
  static isComplete(names: SyLanguageName[]): boolean {
    return names.length > 0 && names.every((n) => !!n.content?.trim());
  }
}
