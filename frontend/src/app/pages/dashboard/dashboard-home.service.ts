import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Nhóm quyền trang chủ - tương đương tham số defaultRoleGroupName của bản cũ. */
export type DashboardRoleGroup = 'MyHome' | 'Administrator' | 'Coordinator' | 'Management';

export interface DashboardNoticeFile {
  fileNo?: string;
  fileUrl?: string;
  fileName?: string;
}

export interface DashboardNotice {
  id: string;
  title?: string;
  content?: string;
  orderNo?: string;
  fromDate?: string;
  toDate?: string;
  colorFlag?: string;
  fileList?: DashboardNoticeFile[];
}

export interface DashboardBirthday {
  empId?: string;
  personId?: string;
  localName?: string;
  email?: string;
  birth?: string;
  deptName?: string;
  postGradeName?: string;
}

export interface DashboardAffirm {
  seq?: string;
  affirmType?: string;
  applyNo?: string;
  applyType?: string;
  applyPersonId?: string;
  affirmPersonId?: string;
  title?: string;
  affirmLevel?: string;
  affirmFlag?: string;
  affirmUrl?: string;
  applyFlag?: string;
  applyTypeCode?: string;
  applyPersonInfo?: string;
  applyAffirmFlag?: string;
  updateDate?: string;
  activity?: string;
  readFlag?: string;
}

export interface DashboardMeeting {
  roomNo?: string;
  roomDate?: string;
}

export interface DashboardAttendanceEx {
  pkNo?: string;
  itemNo?: string;
  itemName?: string;
  empNum?: string;
  arDateStr?: string;
}

export interface DashboardHomeResponse {
  roleGroup: DashboardRoleGroup;
  noticeList: DashboardNotice[];
  birthdayList: DashboardBirthday[];
  notAffirmList: DashboardAffirm[];
  approvalList: DashboardAffirm[];
  noticeedList: DashboardAffirm[];
  meetingList: DashboardMeeting[];
  attendanceExList: DashboardAttendanceEx[];
  attendanceManageList: DashboardAttendanceEx[];
  otManageList: DashboardAttendanceEx[];
}

const HOME_URL = '/api/dashboard/home';
const NOTICE_URL = '/api/dashboard/home/notice';
const MARK_READ_URL = '/api/dashboard/home/markRead';

/** API trang chủ ESS - xem DashboardHomeController (port LoginCtroller#loginHomePartner dự án cũ). */
@Injectable({ providedIn: 'root' })
export class DashboardHomeService {
  private readonly http = inject(HttpClient);

  getHome(roleGroup: DashboardRoleGroup): Promise<DashboardHomeResponse> {
    return firstValueFrom(this.http.get<DashboardHomeResponse>(HOME_URL, { params: { roleGroup } }));
  }

  getNotice(id: string): Promise<DashboardNotice> {
    return firstValueFrom(this.http.get<DashboardNotice>(NOTICE_URL, { params: { id } }));
  }

  markRead(seq: string): Promise<unknown> {
    return firstValueFrom(this.http.post(MARK_READ_URL, { seq }));
  }
}
