import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface DataTablesResponse<T> {
  draw?: number;
  recordsTotal?: number;
  recordsFiltered?: number;
  data?: T[];
}

/** Hạng mục bên trái (PA_PARAM_ITEM_PARAM) - port từ proList của viewPaInputItemData.jsp. */
export interface PaParamItemOption {
  paramNo?: string;
  paramName?: string;
  defaultVal?: string;
  distinctField?: string;
  distinctField2nd?: string;
  distinctFieldName?: string;
  distinctField2ndName?: string;
  /** Cách gộp giá trị trong kỳ lương: SUM | PRORATE | LAST. */
  calMode?: string;
}

export interface PaInputItemDataRow {
  paramDataNo?: number;
  paramNo?: string;
  personId?: string;
  returnValue?: string;
  empId?: string;
  localName?: string;
  deptName?: string;
  postGradeName?: string;
  empOffice?: string;
  empTypeName?: string;
  field1Value?: string;
  field2Value?: string;
  field1Name?: string;
  field2Name?: string;
  startMonth?: string;
  endMonth?: string;
  /** Ngày hiệu lực dd/MM/yyyy (START_DATE / END_DATE). */
  startDate?: string;
  endDate?: string;
  remark?: string;
}

/** Dòng đang sửa inline trên bảng (thay các input START_MONTH_/END_MONTH_/RETURN_VALUE_/REMARK_ ở JSP cũ). */
export interface PaInputItemDataEditRow extends PaInputItemDataRow {
  editStartDate: Date | null;
  editEndDate: Date | null;
  editReturnValue: string;
  editRemark: string;
}

export interface PaInputItemDataFilter {
  paramNo: string;
  /** yyyyMM, rỗng = không lọc tháng. */
  payMonth: string;
  empSearch: string;
  remarkSearch: string;
  deptNo: string;
  codeNo: string;
  start: number;
  length: number;
}

export interface PaInputItemDataSaveItem {
  paramDataNo: number;
  /** dd/MM/yyyy */
  startDate: string;
  endDate: string;
  returnValue: string;
  remark: string;
}

export interface PaInputItemDataInsertItem {
  paramNo: string;
  personId?: string;
  field1Value?: string;
  field2Value?: string;
  returnValue: string;
  /** dd/MM/yyyy */
  startDate: string;
  endDate: string;
  remark: string;
}

export interface DistinctOption {
  fieldValue: string;
  fieldName?: string;
}

export interface DistinctOptionsResponse {
  field1?: DistinctOption[];
  field2?: DistinctOption[];
}

export interface SyCodeOption {
  codeNo: string;
  codeName?: string;
}

export interface AuthorizedDeptNode {
  id: string;
  text: string;
  parent: string;
}

export interface ActionResponse {
  success?: boolean;
  messageKey?: string;
  message?: string;
  error?: string;
  errors?: string[];
}

const BASE_URL = '/pa/salary/inputItemData/api';
const ITEM_LIST_URL = `${BASE_URL}/itemList`;
const LIST_URL = `${BASE_URL}/list`;
const DISTINCT_OPTIONS_URL = `${BASE_URL}/distinctOptions`;
const INSERT_URL = `${BASE_URL}/insert`;
const BATCH_UPDATE_URL = `${BASE_URL}/batchUpdate`;
const BATCH_DELETE_URL = `${BASE_URL}/batchDelete`;
const IMPORT_URL = `${BASE_URL}/importExcel`;
const CODE_LIST_URL = '/sys/api/getCode/list';
const AUTHORIZED_DEPTS_URL = '/pa/wagebase/api/supervisor/authorized-departments';
export const DOWNLOAD_TEMPLATE_URL = '/sy/excel/api/downloadTemplate?templateName=Payroll_Input_Template';

/**
 * Nhập dữ liệu hạng mục (viewPaInputItemData) - port từ viewPaInputItemData.jsp +
 * viewPaInputItemDataList.jsp + addPaInputItemDataView.jsp dự án cũ.
 * Backend: PaInputItemDataController (/pa/salary/inputItemData/api/...).
 * Cây phòng ban dùng quyền lương (limit="pa") qua /pa/wagebase/api/supervisor/authorized-departments.
 */
@Injectable({ providedIn: 'root' })
export class PaInputItemDataService {
  private readonly http = inject(HttpClient);

  getItemList(itemType: string): Promise<PaParamItemOption[]> {
    return firstValueFrom(this.http.get<PaParamItemOption[]>(ITEM_LIST_URL, { params: { itemType } }));
  }

  getList(f: PaInputItemDataFilter): Promise<DataTablesResponse<PaInputItemDataRow>> {
    return firstValueFrom(
      this.http.get<DataTablesResponse<PaInputItemDataRow>>(LIST_URL, {
        params: {
          paramNo: f.paramNo,
          payMonth: f.payMonth,
          empSearch: f.empSearch,
          remarkSearch: f.remarkSearch,
          deptNo: f.deptNo,
          codeNo: f.codeNo,
          draw: 1,
          start: f.start,
          length: f.length,
        },
      }),
    );
  }

  getDistinctOptions(paramNo: string): Promise<DistinctOptionsResponse> {
    return firstValueFrom(this.http.get<DistinctOptionsResponse>(DISTINCT_OPTIONS_URL, { params: { paramNo } }));
  }

  insert(item: PaInputItemDataInsertItem): Promise<ActionResponse> {
    return firstValueFrom(this.http.post<ActionResponse>(INSERT_URL, item));
  }

  batchUpdate(paramNo: string, items: PaInputItemDataSaveItem[]): Promise<ActionResponse> {
    return firstValueFrom(this.http.post<ActionResponse>(BATCH_UPDATE_URL, { paramNo, items }));
  }

  batchDelete(paramNo: string, paramDataNos: number[]): Promise<ActionResponse> {
    return firstValueFrom(this.http.post<ActionResponse>(BATCH_DELETE_URL, { paramNo, paramDataNos }));
  }

  importExcel(file: File, paramNo: string): Promise<ActionResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('paramNo', paramNo);
    return firstValueFrom(this.http.post<ActionResponse>(IMPORT_URL, formData));
  }

  getCodeList(parentCodeNo: string): Promise<SyCodeOption[]> {
    return firstValueFrom(this.http.get<SyCodeOption[]>(CODE_LIST_URL, { params: { parentCodeNo } }));
  }

  getAuthorizedDepartments(): Promise<AuthorizedDeptNode[]> {
    return firstValueFrom(this.http.get<AuthorizedDeptNode[]>(AUTHORIZED_DEPTS_URL));
  }
}
