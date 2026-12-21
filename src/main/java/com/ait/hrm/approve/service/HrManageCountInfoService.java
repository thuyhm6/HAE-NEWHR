package com.ait.hrm.approve.service;

import com.ait.hrm.approve.dto.HrManageCountInfoDtos;
import com.ait.sy.sys.dto.DataTablesResponse;

import java.util.List;

public interface HrManageCountInfoService {

    /** Danh sách nhân viên toàn công ty kèm các cột thống kê được chọn (length &lt;= 0: lấy toàn bộ). */
    DataTablesResponse<HrManageCountInfoDtos.Row> getPageList(HrManageCountInfoDtos.Filter filter);

    /** Biểu mẫu cột của người dùng hiện tại. */
    List<HrManageCountInfoDtos.ColumnTemplate> getTemplates();

    /**
     * Lưu biểu mẫu cột: tên đã có (không phân biệt hoa/thường) thì ghi đè danh sách cột, chưa có thì tạo mới.
     *
     * @return biểu mẫu sau khi lưu
     * @throws com.ait.exception.ValidationException khi không còn cột hợp lệ hoặc vượt số biểu mẫu tối đa
     */
    HrManageCountInfoDtos.ColumnTemplate saveTemplate(HrManageCountInfoDtos.TemplateSaveRequest request)
            throws com.ait.exception.ValidationException;

    /** Xóa biểu mẫu của chính người dùng; trả false nếu không tìm thấy. */
    boolean deleteTemplate(Long templateNo);
}
