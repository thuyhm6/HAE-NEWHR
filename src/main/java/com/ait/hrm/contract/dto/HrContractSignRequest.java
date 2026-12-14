package com.ait.hrm.contract.dto;

import lombok.Data;

import javax.validation.Valid;
import javax.validation.constraints.NotEmpty;
import javax.validation.constraints.Pattern;
import javax.validation.constraints.Size;
import java.util.List;

/**
 * Request "Ký kết" cho 3 màn hình (port từ jsonData của dự án cũ):
 * - viewNOContractInfo  -> /hrm/contractInfo/insertContract (ký HĐ lần đầu)
 * - viewExpiredContract -> /hrm/contractInfo/updateRenewContractByInsertInfo (gia hạn)
 * - viewContractChangeList -> /hrm/contractInfo/updateContractInfo (thay đổi HĐ)
 * Khác bản cũ: gửi MÃ loại hợp đồng thay vì tên (bản cũ gửi tên rồi GET_CODE_NO đổi lại).
 */
@Data
public class HrContractSignRequest {

    private static final String DATE_PATTERN = "^$|^\\d{2}/\\d{2}/\\d{4}$";

    @NotEmpty
    @Valid
    private List<Item> items;

    @Data
    public static class Item {
        /** Bắt buộc với ký mới / gia hạn. */
        @Size(max = 20)
        private String personId;
        /** Bắt buộc với thay đổi hợp đồng. */
        @Size(max = 20)
        private String contractNo;
        @Size(max = 10)
        private String totalPeriod;
        @Size(max = 20)
        private String contractTypeCode;
        @Pattern(regexp = DATE_PATTERN)
        private String startContractDate;
        @Pattern(regexp = DATE_PATTERN)
        private String endContractDate;
        @Size(max = 100)
        private String contractId;
        @Pattern(regexp = DATE_PATTERN)
        private String signDate;
        @Pattern(regexp = "^$|^\\d+(\\.\\d+)?$")
        private String salary;
        @Size(max = 1000)
        private String remark;
    }
}
