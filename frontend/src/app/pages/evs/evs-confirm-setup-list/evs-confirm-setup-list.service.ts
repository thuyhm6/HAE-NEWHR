import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Dòng người xác nhận (EVS_OBJECT_CONFIRM) - xem EvsAffirmorSetupDto. */
export interface EvsConfirmSetupRow {
  seq?: string;
  resumeSeq?: string;
  empid?: string;
  localName?: string;
  deptname?: string;
  postGradeName?: string;
  dateStarted?: string;
  localName1?: string;
  postGradeName1?: string;
  personId1?: string;
  localName2?: string;
  postGradeName2?: string;
  personId2?: string;
  localName3?: string;
  postGradeName3?: string;
  personId3?: string;
  updatedBy?: string;
  updateDate?: string;
}

export interface EvsConfirmSetupSaveItem {
  seq: string;
  resumeSeq: string;
  personId1: string;
  personId2: string;
  personId3: string;
}

export interface EvsActionResponse {
  success?: boolean;
  message?: string;
  messageKey?: string;
}

const LIST_URL = '/evs/manage/api/confirmSetup/list';
const SAVE_URL = '/evs/manage/api/confirmSetup/save';

@Injectable({ providedIn: 'root' })
export class EvsConfirmSetupListService {
  private readonly http = inject(HttpClient);

  getList(resumeSeq: string, searchDeptNo: string, sonFlag: string): Promise<EvsConfirmSetupRow[]> {
    return firstValueFrom(this.http.get<EvsConfirmSetupRow[]>(LIST_URL, { params: { resumeSeq, searchDeptNo, sonFlag } }));
  }

  save(list: EvsConfirmSetupSaveItem[]): Promise<EvsActionResponse> {
    return firstValueFrom(this.http.post<EvsActionResponse>(SAVE_URL, list));
  }
}
