import { Injectable, inject } from '@angular/core';

import {
  OrgChangeProcessService,
  ResumeOption,
  ResumeProcessInfo,
  WriteResponse,
} from '../org-change-process.service';

/** Các bước có checkbox - đúng giá trị processType của viewResumeProcess.jsp bản cũ. */
export type ResumeProcessType = 'copyOrg' | 'scfl' | 'sczz' | 'qdzz';

/**
 * Quy trình xử lý thay đổi tổ chức (viewResumeProcess) - port viewResumeProcess.jsp dự án cũ. Gọi
 * OrgChangeProcessController (dropdown phiên bản, trạng thái bước ORG_RESUME_PROCESS, thực hiện 1 bước
 * PKG_RESUME_PROCESS.PR_PROCESS_EXECUTE). Thay cho API cũ /org/api/process/execute (cho chạy nhiều bước 1
 * lần, khác bản gốc).
 */
@Injectable({ providedIn: 'root' })
export class OrgResumeProcessService {
  private readonly api = inject(OrgChangeProcessService);

  getResumes(): Promise<ResumeOption[]> {
    return this.api.getResumes();
  }

  getProcess(resumeNo: string): Promise<ResumeProcessInfo | null> {
    return this.api.getProcess(resumeNo);
  }

  execute(resumeNo: string, type: ResumeProcessType): Promise<WriteResponse> {
    return this.api.execute(resumeNo, type);
  }
}
