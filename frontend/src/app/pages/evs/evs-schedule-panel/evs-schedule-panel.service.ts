import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface SyCodeOption {
  codeNo: string;
  codeName?: string;
}

export type ScheduleType = 'CPNY' | 'DEPT' | 'EMP';

export interface EvsScheduleRow {
  seq?: string;
  resumeSeq?: string;
  scheduleType?: ScheduleType;
  /** CPNY: mã công ty; DEPT: mã phòng ban; EMP: mã nhân viên. */
  no?: string;
  /** CPNY: mã công ty; DEPT: tên phòng ban; EMP: họ tên. */
  name?: string;
  personId?: string;
  deptNo?: string;
  deptName?: string;
  postGradeNo?: string;
  postGradeName?: string;
  evsStep?: string;
  evsStepName?: string;
  activity?: string;
  orderNo?: string;
  /** DD/MM/YYYY */
  startDate?: string;
  /** DD/MM/YYYY */
  endDate?: string;
  updatedBy?: string;
  updateDate?: string;
}

export interface ScheduleActionResponse {
  success?: boolean;
  messageKey?: string;
  message?: string;
}

/** SY_CODE cha của "Giai đoạn thực hiện" (evsStep trong EvsManageCtroller#viewEvsScheduleInfoList). */
const EVS_STEP_PARENT = '14015065';
const CODE_LIST_URL = '/sys/api/getCode/list';
const LIST_URL = '/evs/manage/api/schedule/list';
const SAVE_URL = '/evs/manage/api/schedule/save';
const DELETE_URL = '/evs/manage/api/schedule/delete';

/**
 * Lịch đánh giá (viewEvsSchedulePanel + viewEvsScheduleInfoList.jsp) - 3 tab CPNY/DEPT/EMP dùng chung API,
 * phân biệt bằng scheduleType.
 */
@Injectable({ providedIn: 'root' })
export class EvsSchedulePanelService {
  private readonly http = inject(HttpClient);

  getEvsStepOptions(): Promise<SyCodeOption[]> {
    return firstValueFrom(this.http.get<SyCodeOption[]>(CODE_LIST_URL, { params: { parentCodeNo: EVS_STEP_PARENT } }));
  }

  getList(resumeSeq: string, scheduleType: ScheduleType): Promise<EvsScheduleRow[]> {
    return firstValueFrom(this.http.get<EvsScheduleRow[]>(LIST_URL, { params: { resumeSeq, scheduleType } }));
  }

  /** Thêm (seq rỗng) / sửa nhiều dòng - addScheduleInfo bản cũ. */
  saveBatch(rows: EvsScheduleRow[]): Promise<ScheduleActionResponse> {
    return firstValueFrom(this.http.post<ScheduleActionResponse>(SAVE_URL, rows));
  }

  /** Xóa mềm (ACTIVITY = 2) - deleteScheduleInfo bản cũ. */
  deleteBatch(seqs: string[]): Promise<ScheduleActionResponse> {
    return firstValueFrom(this.http.post<ScheduleActionResponse>(DELETE_URL, { seqs }));
  }
}
