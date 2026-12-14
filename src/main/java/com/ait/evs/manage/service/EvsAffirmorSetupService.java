package com.ait.evs.manage.service;

import com.ait.evs.manage.dto.EvsAffirmorSetupDto;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

public interface EvsAffirmorSetupService {

    /** Lấy danh sách đối tượng đánh giá kèm người đánh giá */
    List<EvsAffirmorSetupDto> getList(EvsAffirmorSetupDto params);

    /** Tìm kiếm nhân viên để chọn làm người đánh giá */
    List<EvsAffirmorSetupDto> searchEmployee(EvsAffirmorSetupDto params);

    /** Lưu hàng loạt (batch) người đánh giá */
    void saveBatch(List<EvsAffirmorSetupDto> list);

    /** Thêm mới đối tượng đánh giá và người đánh giá (gọi stored procedure) */
    void addObject(EvsAffirmorSetupDto dto);

    /** Tạo mục tiêu đánh giá (gọi PKG_EVS_PROCESS.PR_CREATE_EVS_TARGET) */
    void createTarget(EvsAffirmorSetupDto dto);

    /** Bắt đầu đánh giá (gọi PKG_EVS_PROCESS.PR_EVS_START) */
    void evsStart(EvsAffirmorSetupDto dto);

    /** Xóa các đối tượng đánh giá theo danh sách SEQ */
    void deleteObjects(List<String> seqList);

    /** Import danh sách đối tượng đánh giá từ file Excel (đọc file, lưu EVS_OBJECT_TEMP rồi thêm mới như addObject) */
    List<String> importExcel(String resumeSeq, MultipartFile file) throws IOException;

    /** viewEvsConfirmSetupList - danh sách người xác nhận */
    List<EvsAffirmorSetupDto> getConfirmList(EvsAffirmorSetupDto params);

    /** viewEvsConfirmSetupList - lưu người xác nhận cấp 1..3 */
    void saveConfirmBatch(List<EvsAffirmorSetupDto> list);

    /** viewEvsTargetInfoList - tình trạng đăng ký mục tiêu */
    List<EvsAffirmorSetupDto> getTargetInfoList(EvsAffirmorSetupDto params);

    /** Gửi email thông báo đánh giá (SendEvsEmailTask). Trả số email gửi thành công. */
    int sendActivityEmail(String resumeSeq);
}
