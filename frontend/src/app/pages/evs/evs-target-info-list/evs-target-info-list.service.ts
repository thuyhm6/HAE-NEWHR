import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Dòng tình trạng đăng ký mục tiêu - xem EvsAffirmorSetupDto (EvsAffirmorSetupMapper#selectTargetInfoList). */
export interface EvsTargetInfoRow {
  seq?: string;
  personId?: string;
  empid?: string;
  localName?: string;
  deptname?: string;
  postGradeName?: string;
  dateStarted?: string;
  activityName?: string;
  evsItemCnt?: string;
  evsScoreSum?: string;
  updatedBy?: string;
  updateDate?: string;
}

export interface EvsTargetInfoFilter {
  resumeSeq: string;
  keyword: string;
  searchDeptNo: string;
  sonFlag: string;
  /** Mã nhóm ĐG, phân cách dấu phẩy */
  evsGroups: string;
}

const LIST_URL = '/evs/manage/api/targetInfo/list';

@Injectable({ providedIn: 'root' })
export class EvsTargetInfoListService {
  private readonly http = inject(HttpClient);

  getList(filter: EvsTargetInfoFilter): Promise<EvsTargetInfoRow[]> {
    return firstValueFrom(this.http.get<EvsTargetInfoRow[]>(LIST_URL, { params: { ...filter } }));
  }
}
