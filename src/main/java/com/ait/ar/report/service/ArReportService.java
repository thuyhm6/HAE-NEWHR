package com.ait.ar.report.service;

import com.ait.edu.trainEducation.model.EduTrainReportMenu;

import com.ait.exception.ValidationException;
import org.apache.poi.ss.usermodel.Workbook;

import java.util.List;

/**
 * Trung tâm báo cáo (/report/ar/viewArReportsList) - port từ ArReportCtroller.viewArReportsList
 * (Hanwha_HAE): cây loại báo cáo theo menu (lương / nhân sự / chấm công / đào tạo).
 */
public interface ArReportService {

    /**
     * Cây loại báo cáo (SY_CODE con của mã cha tương ứng menuNo + REPORT_CENTER).
     * menuNo không thuộc 4 menu báo cáo của bản gốc -> trả về danh sách rỗng.
     */
    List<EduTrainReportMenu> findMenu(String menuNo);

    /**
     * Bảng chấm công (Excel) theo phòng ban (/report/ar/viewArDeptShiftList) - port từ
     * ArReportCtroller.getArDeptShiftListTranserExcel: mỗi nhân viên 1 dòng, mỗi ngày trong tháng 1 cột
     * tên ca; ngày nhân viên chưa xếp ca lấy ca theo lịch công ty.
     *
     * @param arMonth tháng dạng yyyyMM
     * @param deptNos danh sách phòng ban "a,b,c"
     */
    Workbook buildDeptShiftWorkbook(String arMonth, String deptNos) throws ValidationException;
}
