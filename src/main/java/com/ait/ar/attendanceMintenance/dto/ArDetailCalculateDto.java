package com.ait.ar.attendanceMintenance.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Tham số tính công chi tiết (AR_DETAIL_CAL_P) - port từ viewArDetailCalculate.jsp dự án cũ.
 * caltype: dept | emp | supervisor (giữ nguyên giá trị chữ thường như dự án cũ gửi lên thủ tục).
 * personId: tham số INOUT, sau khi gọi thủ tục chứa chuỗi kết quả trả về để hiển thị.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ArDetailCalculateDto {
    private String caltype;
    private String fromDate;
    private String toDate;
    private String deptId;
    private String sonDeptFlag;
    private String supervisorId;
    private String personId;
}
