import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** EVS_SCORE - xem EvsScoreMapper.xml. Các cột A..E (N, O) là tỷ lệ theo cấp đánh giá. */
export interface EvsScore {
  seq?: string;
  resumeSeq?: string;
  scoreType?: string;
  no?: string;
  name?: string;
  deptNo?: string;
  deptName?: string;
  postGradeNo?: string;
  postGradeName?: string;
  a?: string;
  b?: string;
  c?: string;
  d?: string;
  e?: string;
  n?: string;
  o?: string;
  sum?: string;
  activity?: string;
  updateDate?: string;
  updatedBy?: string;
}

/** EVS_GRADE - cấp đánh giá (viewGradeList bản cũ). */
export interface EvsGradeColumn {
  seq?: string;
  evsGrade?: string;
  /** Tên mã gốc A..E = tên cột của EVS_SCORE. */
  evsGradeOriginal?: string;
  /** EX / VG / GD / NI / UN. */
  evsGradeName?: string;
  isInclude?: string;
}

const SCORE_LIST_URL = '/evs/manage/api/evsScore/list';
const SCORE_SAVE_URL = '/evs/manage/api/evsScore/save';
const GRADE_LIST_URL = '/evs/manage/api/evsGrade/list';

/** Tỷ lệ phân bổ (viewEvsDistributionRatePanel + viewEvsDistributionRateInfoList.jsp). */
@Injectable({ providedIn: 'root' })
export class EvsDistributionRatePanelService {
  private readonly http = inject(HttpClient);

  getGradeList(resumeSeq: string): Promise<EvsGradeColumn[]> {
    return firstValueFrom(this.http.get<EvsGradeColumn[]>(GRADE_LIST_URL, { params: { resumeSeq } }));
  }

  getScoreList(resumeSeq: string): Promise<EvsScore[]> {
    return firstValueFrom(this.http.get<EvsScore[]>(SCORE_LIST_URL, { params: { resumeSeq } }));
  }

  /** updateScoreInfo bản cũ (thêm mới nếu đợt chưa có dòng EVS_SCORE). */
  save(payload: EvsScore): Promise<{ success?: boolean; message?: string }> {
    return firstValueFrom(this.http.post<{ success?: boolean; message?: string }>(SCORE_SAVE_URL, payload));
  }
}
