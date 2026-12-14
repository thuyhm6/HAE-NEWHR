package com.ait.ess.infoApplyAttendance.service;

import com.ait.ess.infoApplyAttendance.dto.EssApplyAttBatchDto;
import com.ait.ess.infoApplyAttendance.dto.EssApplyAttBatchSaveDto;
import com.ait.sy.syAffirm.dto.SyAffirmEmailDto;

import java.util.List;
import java.util.Map;

/**
 * Xin nghỉ phép hàng loạt (chọn người duyệt tùy ý) -
 * /ess/infoApplyAttendance/viewApplyAttBatchByAnyApproverList.
 */
public interface EssApplyAttBatchService {

    List<EssApplyAttBatchDto> getList(EssApplyAttBatchDto params);

    /** Dây chuyền duyệt đã lưu, nhóm theo APPLY_NO */
    Map<String, List<SyAffirmEmailDto>> getAffirmorsByApplyNos(List<String> applyNos);

    /** Dây chuyền duyệt mặc định theo nhân viên + loại nghỉ + thời lượng (GET_AFFIRMOR_LIST_IMPROVE) */
    List<SyAffirmEmailDto> getDefaultAffirmors(String personId, String leaveTypeCode, String applyLength);

    EssApplyAttBatchDto getEmpAttendanceInfo(String personId, String applyDate);

    EssApplyAttBatchDto calcLeaveLength(String personId, String fromTime, String toTime, String leaveTypeCode);

    /** Kiểm tra giới tính theo loại nghỉ (getLeaveDateSST). Trả về message key nếu không hợp lệ, null nếu hợp lệ */
    String checkLeaveSex(String personId, String leaveTypeCode);

    /**
     * getLeaveDateSST đầy đủ: giới tính + quyền dùng phép Nghỉ bổ sung đặc biệt (code 29) tại ngày leaveDate
     * (YYYY-MM-DD hoặc DD/MM/YYYY, rỗng = hôm nay). Trả về message key nếu không hợp lệ.
     */
    String checkLeaveType(String personId, String leaveTypeCode, String leaveDate);

    /**
     * Lưu (thêm mới/cập nhật) nhiều đơn trong 1 transaction.
     * Kết quả: applyNos (List) - các đơn đã lưu, misDocIds (List) - đơn cũ cần hủy trên EagleOffice.
     */
    Map<String, Object> saveBatch(List<EssApplyAttBatchSaveDto> items);

    /**
     * Xóa (ACTIVITY = 0) nhiều đơn trong 1 transaction.
     * Kết quả: misDocIds (List) - đơn cần hủy trên EagleOffice.
     */
    Map<String, Object> deleteBatch(List<String> applyNos);

    /** Lỗi nghiệp vụ mang message key để frontend dịch đa ngôn ngữ */
    class BusinessException extends RuntimeException {
        private final String messageKey;
        private final String suffix;

        /** Tham số {0},{1}... của message (null nếu không có) - controller format sẵn bằng I18nUtil. */
        private final Object[] args;

        public BusinessException(String messageKey, String suffix) {
            this(messageKey, suffix, null);
        }

        public BusinessException(String messageKey, String suffix, Object[] args) {
            super(messageKey + (suffix == null ? "" : " " + suffix));
            this.messageKey = messageKey;
            this.suffix = suffix;
            this.args = args;
        }

        public Object[] getArgs() {
            return args;
        }

        public String getMessageKey() {
            return messageKey;
        }

        /** Phần text đi kèm sau message (vd: tên nhân viên) */
        public String getSuffix() {
            return suffix;
        }
    }
}
