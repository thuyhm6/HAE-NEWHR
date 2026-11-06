package com.ait.pa.salary.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Request lưu / xóa hàng loạt dữ liệu hạng mục nhập tay (viewPaInputItemData).
 * Port từ form paInputItemDataForm (checkbox c1 + START_MONTH_/END_MONTH_/RETURN_VALUE_/REMARK_) dự án cũ.
 */
@Data
@NoArgsConstructor
public class PaInputItemDataBatchRequest {

    private String paramNo;

    /** Dùng cho lưu hàng loạt: các dòng đã tick. */
    private List<PaInputItemDataDto> items;

    /** Dùng cho xóa hàng loạt: danh sách PARAM_DATA_NO đã tick. */
    private List<Long> paramDataNos;
}
