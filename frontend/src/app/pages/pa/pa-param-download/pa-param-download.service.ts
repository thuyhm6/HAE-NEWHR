import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Hạng mục nhập theo nhân viên (cây bên trái). */
export interface PaParamUploadItem {
  paramNo?: string;
  paramItemNo: string;
  paramItemId?: string;
  aliasName?: string;
  /** '1'..'10' - nhóm hạng mục */
  itemType?: string;
}

/** 1 dòng dữ liệu đã import (PA_PARAM_DATA_TEMP). Tháng dạng MMYYYY. */
export interface PaParamUploadTempRow {
  paramItemNo?: string;
  paramItemName?: string;
  empId?: string;
  startMonth?: string;
  endMonth?: string;
  returnValue?: string;
  remark?: string;
  uploadErrorMsg?: string;
}

export interface PaParamUploadResult {
  rows: PaParamUploadTempRow[];
  errorCount: number;
}

export interface PaParamUploadResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  errorCount?: number;
  inserted?: number;
}

const ITEM_LIST_URL = '/pa/workManagement/api/paParamUpload/itemList';
const TEMPLATE_URL = '/pa/workManagement/api/paParamUpload/downloadTemplate';
const IMPORT_URL = '/pa/workManagement/api/paParamUpload/import';
const RESULT_URL = '/pa/workManagement/api/paParamUpload/result';
const CONFIRM_URL = '/pa/workManagement/api/paParamUpload/confirm';

/**
 * Import dữ liệu lương (/pa/workManagement/viewPaParamDownloud) - port từ viewPaParamDownloud.jsp +
 * viewPaParamUploudList.jsp dự án cũ. Backend: PaParamUploadController.
 */
@Injectable({ providedIn: 'root' })
export class PaParamDownloadService {
  private readonly http = inject(HttpClient);

  getItemList(): Promise<PaParamUploadItem[]> {
    return firstValueFrom(this.http.get<PaParamUploadItem[]>(ITEM_LIST_URL));
  }

  /** Tải file mẫu wage_upload.xlsx cho các hạng mục đã chọn. */
  async downloadTemplate(paramItemNos: string[]): Promise<void> {
    const blob = await firstValueFrom(this.http.post(TEMPLATE_URL, paramItemNos, { responseType: 'blob' }));
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wage_upload.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  }

  importExcel(file: File): Promise<PaParamUploadResponse> {
    const form = new FormData();
    form.append('file', file);
    return firstValueFrom(this.http.post<PaParamUploadResponse>(IMPORT_URL, form));
  }

  getResult(): Promise<PaParamUploadResult> {
    return firstValueFrom(this.http.get<PaParamUploadResult>(RESULT_URL));
  }

  confirm(): Promise<PaParamUploadResponse> {
    return firstValueFrom(this.http.post<PaParamUploadResponse>(CONFIRM_URL, {}));
  }
}
