import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type { AuthorizedDeptNode } from '../../../ess/attendance-ex-for-batch/attendance-ex-for-batch.service';
import type { DataTablesResponse } from '../../../ess/manage-count-info-list/manage-count-info-list.service';

export type { AuthorizedDeptNode, DataTablesResponse };

const LIST_URL = '/hrm/approve/api/hrManageCountInfo/list';
const DEPARTMENTS_URL = '/hrm/approve/api/hrManageCountInfo/departments';
const TEMPLATES_URL = '/hrm/approve/api/hrManageCountInfo/templates';
const TEMPLATE_SAVE_URL = '/hrm/approve/api/hrManageCountInfo/templates/save';
const TEMPLATE_DELETE_URL = '/hrm/approve/api/hrManageCountInfo/templates/delete';

/** Biểu mẫu cột đã lưu - khớp HrManageCountInfoDtos.ColumnTemplate. */
export interface HmciColumnTemplate {
  templateNo: number;
  templateName: string;
  /** Key cột tùy chọn "a,b,c". */
  columnKeys: string;
  /** DD/MM/YYYY HH24:MI */
  updateDate?: string;
}

export interface HmciActionResponse {
  success: boolean;
  messageKey?: string;
  message?: string;
  template?: HmciColumnTemplate;
}

/** Một dòng nhân viên - khớp HrManageCountInfoDtos.Row (cột tùy chọn không chọn sẽ null). */
export interface HmciRow {
  personId?: string;
  empId?: string;
  localName?: string;
  positionName?: string;
  teamName?: string;
  partName?: string;
  cellName?: string;
  dateLeft?: string;
  dateStarted?: string;
  contractTypeName?: string;
  workMonths?: number | null;
  [key: string]: string | number | null | undefined;
}

export interface HmciFilter {
  keyword?: string;
  deptNos?: string;
  empOffice?: string;
  empTypeCode?: string;
  postFamily?: string;
  /** DD/MM/YYYY */
  joinDateFrom?: string;
  joinDateTo?: string;
  leftDateFrom?: string;
  leftDateTo?: string;
  /** Các key cột tùy chọn, ngăn cách bởi dấu phẩy. */
  columns?: string;
}

export type HmciColumnGroup = 'job' | 'personal' | 'education' | 'address' | 'emergency' | 'family';

export interface HmciColumnDef {
  key: string;
  labelKey: string;
  /** Fallback tiếng Việt. */
  fallback: string;
  center?: boolean;
  /** Độ rộng cột trong file Excel (ký tự). */
  excelWidth?: number;
}

export interface HmciColumnGroupDef {
  group: HmciColumnGroup;
  labelKey: string;
  fallback: string;
  columns: HmciColumnDef[];
}

/** Cột mặc định luôn hiển thị (sau cột STT). */
export const HMCI_DEFAULT_COLUMNS: HmciColumnDef[] = [
  { key: 'localName', labelKey: 'common.empName', fallback: 'Họ và tên', excelWidth: 26 },
  { key: 'empId', labelKey: 'hmci.col.empId', fallback: 'ID', center: true, excelWidth: 12 },
  { key: 'positionName', labelKey: 'common.position', fallback: 'Chức vụ', center: true, excelWidth: 16 },
  { key: 'teamName', labelKey: 'hmci.col.team', fallback: 'Team', excelWidth: 22 },
  { key: 'partName', labelKey: 'hmci.col.part', fallback: 'Part', excelWidth: 22 },
  { key: 'cellName', labelKey: 'hmci.col.cell', fallback: 'Cell', excelWidth: 22 },
  { key: 'dateLeft', labelKey: 'hmci.col.dateLeft', fallback: 'Ngày nghỉ việc', center: true, excelWidth: 14 },
  { key: 'dateStarted', labelKey: 'hmci.col.dateStarted', fallback: 'Ngày vào công ty', center: true, excelWidth: 14 },
  { key: 'contractTypeName', labelKey: 'hmci.col.contractType', fallback: 'Loại hợp đồng hiện tại', excelWidth: 24 },
];

/**
 * Cột tùy chọn ("Chọn thêm cột hiển thị") - key phải khớp whitelist OPTIONAL_COLUMNS trong
 * HrManageCountInfoServiceImpl và các <if colSet.contains> trong HrManageCountInfoMapper.xml.
 */
export const HMCI_OPTIONAL_GROUPS: HmciColumnGroupDef[] = [
  {
    group: 'job',
    labelKey: 'hmci.group.job',
    fallback: 'Thông tin công việc',
    columns: [
      { key: 'englishName', labelKey: 'hmci.col.englishName', fallback: 'Tên tiếng Anh', excelWidth: 24 },
      { key: 'deptName', labelKey: 'common.deptName', fallback: 'Phòng ban', excelWidth: 24 },
      { key: 'postGradeName', labelKey: 'hmci.col.postGrade', fallback: 'Chức danh', center: true, excelWidth: 16 },
      { key: 'postFamilyName', labelKey: 'common.empGroup', fallback: 'Nhóm nhân viên', center: true, excelWidth: 16 },
      { key: 'empTypeName', labelKey: 'common.empType', fallback: 'Loại nhân viên', center: true, excelWidth: 16 },
      { key: 'empOfficeName', labelKey: 'hmci.col.empOffice', fallback: 'Trạng thái làm việc', center: true, excelWidth: 16 },
      { key: 'mainBusinessName', labelKey: 'hmci.col.mainBusiness', fallback: 'Công việc chính', excelWidth: 20 },
      { key: 'costCenterName', labelKey: 'hmci.col.costCenter', fallback: 'Cost center', excelWidth: 18 },
      { key: 'payStepName', labelKey: 'hmci.col.payStep', fallback: 'Bậc lương', center: true, excelWidth: 12 },
      { key: 'endProbationDate', labelKey: 'hmci.col.endProbationDate', fallback: 'Ngày hết thử việc', center: true, excelWidth: 14 },
      { key: 'workMonths', labelKey: 'hmci.col.seniority', fallback: 'Thâm niên', center: true, excelWidth: 16 },
      { key: 'contractStartDate', labelKey: 'hmci.col.contractStartDate', fallback: 'Ngày bắt đầu HĐ hiện tại', center: true, excelWidth: 14 },
      { key: 'contractEndDate', labelKey: 'hmci.col.contractEndDate', fallback: 'Ngày kết thúc HĐ hiện tại', center: true, excelWidth: 14 },
    ],
  },
  {
    group: 'personal',
    labelKey: 'hmci.group.personal',
    fallback: 'Thông tin cá nhân',
    columns: [
      { key: 'sexName', labelKey: 'hmci.col.gender', fallback: 'Giới tính', center: true, excelWidth: 10 },
      { key: 'dob', labelKey: 'hmci.col.dob', fallback: 'Ngày sinh', center: true, excelWidth: 12 },
      { key: 'age', labelKey: 'hmci.col.age', fallback: 'Tuổi', center: true, excelWidth: 8 },
      { key: 'idcardNo', labelKey: 'hmci.col.idcardNo', fallback: 'Số CCCD/CMND', center: true, excelWidth: 16 },
      { key: 'idcardStartDate', labelKey: 'hmci.col.idcardStartDate', fallback: 'Ngày cấp', center: true, excelWidth: 12 },
      { key: 'issuingAuthority', labelKey: 'hmci.col.issuingAuthority', fallback: 'Nơi cấp', excelWidth: 22 },
      { key: 'nationalityName', labelKey: 'hmci.col.nationality', fallback: 'Quốc tịch', center: true, excelWidth: 12 },
      { key: 'nationName', labelKey: 'hmci.col.nation', fallback: 'Dân tộc', center: true, excelWidth: 12 },
      { key: 'maritalStatusName', labelKey: 'hmci.col.maritalStatus', fallback: 'Tình trạng hôn nhân', center: true, excelWidth: 14 },
      { key: 'cellphone', labelKey: 'hmci.col.cellphone', fallback: 'Số điện thoại', center: true, excelWidth: 14 },
      { key: 'email', labelKey: 'hmci.col.email', fallback: 'Email công ty', excelWidth: 26 },
      { key: 'emailSecond', labelKey: 'hmci.col.emailSecond', fallback: 'Email cá nhân', excelWidth: 26 },
      { key: 'regPlace', labelKey: 'hmci.col.regPlace', fallback: 'Hộ khẩu thường trú', excelWidth: 36 },
      { key: 'origin', labelKey: 'hmci.col.origin', fallback: 'Quê quán', excelWidth: 30 },
      { key: 'height', labelKey: 'hmci.col.height', fallback: 'Chiều cao', center: true, excelWidth: 10 },
      { key: 'weight', labelKey: 'hmci.col.weight', fallback: 'Cân nặng', center: true, excelWidth: 10 },
    ],
  },
  {
    group: 'education',
    labelKey: 'hmci.group.education',
    fallback: 'Học vấn (bằng cấp cao nhất)',
    columns: [
      { key: 'degreeName', labelKey: 'hmci.col.degree', fallback: 'Trình độ', center: true, excelWidth: 14 },
      { key: 'institutionName', labelKey: 'hmci.col.institution', fallback: 'Trường', excelWidth: 30 },
      { key: 'subject', labelKey: 'hmci.col.subject', fallback: 'Chuyên ngành', excelWidth: 24 },
      { key: 'graduationDate', labelKey: 'hmci.col.graduationDate', fallback: 'Ngày tốt nghiệp', center: true, excelWidth: 14 },
    ],
  },
  {
    group: 'address',
    labelKey: 'hmci.group.address',
    fallback: 'Địa chỉ',
    columns: [
      { key: 'currentAddress', labelKey: 'hmci.col.currentAddress', fallback: 'Địa chỉ hiện tại', excelWidth: 40 },
      { key: 'addressList', labelKey: 'hmci.col.addressList', fallback: 'Tất cả địa chỉ', excelWidth: 60 },
    ],
  },
  {
    group: 'emergency',
    labelKey: 'hmci.group.emergency',
    fallback: 'Liên hệ khẩn cấp',
    columns: [
      { key: 'emerName', labelKey: 'hmci.col.emerName', fallback: 'Người liên hệ khẩn cấp', excelWidth: 24 },
      { key: 'emerRelation', labelKey: 'hmci.col.emerRelation', fallback: 'Quan hệ (khẩn cấp)', center: true, excelWidth: 14 },
      { key: 'emerPhone', labelKey: 'hmci.col.emerPhone', fallback: 'SĐT khẩn cấp', center: true, excelWidth: 14 },
      { key: 'emerAddress', labelKey: 'hmci.col.emerAddress', fallback: 'Địa chỉ liên hệ khẩn cấp', excelWidth: 36 },
    ],
  },
  {
    group: 'family',
    labelKey: 'hmci.group.family',
    fallback: 'Gia đình',
    columns: [
      { key: 'spouseName', labelKey: 'hmci.col.spouseName', fallback: 'Vợ/Chồng', excelWidth: 22 },
      { key: 'childrenCount', labelKey: 'hmci.col.childrenCount', fallback: 'Số con', center: true, excelWidth: 8 },
      { key: 'familyCount', labelKey: 'hmci.col.familyCount', fallback: 'Số thành viên gia đình', center: true, excelWidth: 10 },
      { key: 'familyList', labelKey: 'hmci.col.familyList', fallback: 'Thành viên gia đình', excelWidth: 60 },
    ],
  },
];

/**
 * Service màn hình Quản lý thống kê nhân sự (/hrm/approve/ManageCountInfoList) - xem HrManageCountInfoController.
 */
@Injectable({ providedIn: 'root' })
export class HrManageCountInfoListService {
  private readonly http = inject(HttpClient);

  /** length <= 0: lấy toàn bộ (xuất Excel). */
  getPageList(filter: HmciFilter, draw: number, start: number, length: number): Promise<DataTablesResponse<HmciRow>> {
    return firstValueFrom(
      this.http.get<DataTablesResponse<HmciRow>>(LIST_URL, {
        params: this.toHttpParams({ ...filter, draw: String(draw), start: String(start), length: String(length) }),
      }),
    );
  }

  /** Toàn bộ phòng ban của công ty. */
  getDepartments(): Promise<AuthorizedDeptNode[]> {
    return firstValueFrom(this.http.get<AuthorizedDeptNode[]>(DEPARTMENTS_URL));
  }

  /** Biểu mẫu cột của người dùng đăng nhập. */
  getTemplates(): Promise<HmciColumnTemplate[]> {
    return firstValueFrom(this.http.get<HmciColumnTemplate[]>(TEMPLATES_URL));
  }

  /** Trùng tên (không phân biệt hoa/thường) thì backend ghi đè danh sách cột. */
  saveTemplate(templateName: string, columnKeys: string[]): Promise<HmciActionResponse> {
    return firstValueFrom(
      this.http.post<HmciActionResponse>(TEMPLATE_SAVE_URL, { templateName, columnKeys: columnKeys.join(',') }),
    );
  }

  deleteTemplate(templateNo: number): Promise<HmciActionResponse> {
    return firstValueFrom(this.http.post<HmciActionResponse>(TEMPLATE_DELETE_URL, { templateNo }));
  }

  private toHttpParams(filter: Record<string, string | undefined>): Record<string, string> {
    const params: Record<string, string> = {};
    Object.keys(filter).forEach((key) => {
      const value = filter[key];
      if (value !== undefined && value !== null && value !== '') {
        params[key] = value;
      }
    });
    return params;
  }
}
