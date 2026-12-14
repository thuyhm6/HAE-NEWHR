import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

/** Một dòng dữ liệu - xem HrContractInfoRowDto (backend). Ngày dạng dd/MM/yyyy. */
export interface ContractInfoRow {
  contractNo?: string;
  personId?: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  postGrade?: string;
  positionNoName?: string;
  rank?: string;
  dob?: string;
  dateStarted?: string;
  endProbationDate?: string;
  seniorityYears?: number;
  seniorityMonths?: number;
  totalPeriod?: string;
  contractTypeCode?: string;
  contractTypeCodeName?: string;
  currentContactName?: string;
  contractPeriod?: string;
  startContractDate?: string;
  endContractDate?: string;
  contractId?: string;
  signDate?: string;
  salary?: string;
  workContent?: string;
  remark?: string;
  signerName?: string;
  signedDate?: string;
}

/** Bộ lọc - xem HrContractInfoSearchDto (backend). */
export interface ContractInfoFilter {
  keyword?: string;
  deptNos?: string;
  contractTypeCode?: string;
  endDateFrom?: string;
  endDateTo?: string;
  startDateFrom?: string;
  startDateTo?: string;
  statusCode?: string;
  eqOrMore?: string;
  conCount?: string;
  showAllFlag?: string;
}

/** Một dòng gửi lên khi "Ký kết" - xem HrContractSignRequest.Item (backend). */
export interface ContractSignItem {
  personId?: string;
  contractNo?: string;
  totalPeriod?: string;
  contractTypeCode?: string;
  startContractDate?: string;
  endContractDate?: string;
  contractId?: string;
  signDate?: string;
  salary?: string;
  remark?: string;
}

export interface ContractSignResponse {
  success: boolean;
  count?: number;
  messageKey?: string;
  message?: string;
  errors?: string[];
}

/** SY_CODE: loại hợp đồng / trạng thái làm việc. */
export const CONTRACT_TYPE_PARENT_CODE = '123199';
export const EMP_OFFICE_PARENT_CODE = '15118';

const BASE_URL = '/hrm/contractInfo/api/contractInfo';
const NO_CONTRACT_LIST_URL = `${BASE_URL}/noContract/list`;
const NO_CONTRACT_SIGN_URL = `${BASE_URL}/noContract/sign`;
const RENEW_LIST_URL = `${BASE_URL}/renew/list`;
const RENEW_SIGN_URL = `${BASE_URL}/renew/sign`;
const CHANGE_LIST_URL = `${BASE_URL}/change/list`;
const CHANGE_SIGN_URL = `${BASE_URL}/change/sign`;
const SEARCH_LIST_URL = `${BASE_URL}/search/list`;

/**
 * Service dùng chung cho 4 màn hình hợp đồng port từ ContractInfoCtroller dự án cũ:
 * viewNOContractInfo (ký kết), viewExpiredContract (gia hạn),
 * viewContractChangeList (thay đổi), viewContractInfoForSearch (tra cứu).
 * Backend: HrContractInfoController.
 */
@Injectable({ providedIn: 'root' })
export class ContractInfoService {
  private readonly http = inject(HttpClient);

  getNoContractList(filter: ContractInfoFilter): Promise<ContractInfoRow[]> {
    return this.getList(NO_CONTRACT_LIST_URL, filter);
  }

  getRenewList(filter: ContractInfoFilter): Promise<ContractInfoRow[]> {
    return this.getList(RENEW_LIST_URL, filter);
  }

  getChangeList(filter: ContractInfoFilter): Promise<ContractInfoRow[]> {
    return this.getList(CHANGE_LIST_URL, filter);
  }

  getSearchList(filter: ContractInfoFilter): Promise<ContractInfoRow[]> {
    return this.getList(SEARCH_LIST_URL, filter);
  }

  signNew(items: ContractSignItem[]): Promise<ContractSignResponse> {
    return firstValueFrom(this.http.post<ContractSignResponse>(NO_CONTRACT_SIGN_URL, { items }));
  }

  renew(items: ContractSignItem[]): Promise<ContractSignResponse> {
    return firstValueFrom(this.http.post<ContractSignResponse>(RENEW_SIGN_URL, { items }));
  }

  change(items: ContractSignItem[]): Promise<ContractSignResponse> {
    return firstValueFrom(this.http.post<ContractSignResponse>(CHANGE_SIGN_URL, { items }));
  }

  private getList(url: string, filter: ContractInfoFilter): Promise<ContractInfoRow[]> {
    let params = new HttpParams();
    Object.entries(filter).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return firstValueFrom(this.http.get<ContractInfoRow[]>(url, { params }));
  }
}
