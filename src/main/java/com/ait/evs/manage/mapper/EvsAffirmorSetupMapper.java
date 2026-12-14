package com.ait.evs.manage.mapper;

import com.ait.evs.manage.dto.EvsAffirmorSetupDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

@Mapper
public interface EvsAffirmorSetupMapper {

    /** Danh sách đối tượng đánh giá kèm thông tin người đánh giá */
    List<EvsAffirmorSetupDto> selectList(EvsAffirmorSetupDto dto);

    /** Tìm kiếm nhân viên để chọn làm người đánh giá */
    List<EvsAffirmorSetupDto> searchEmployee(EvsAffirmorSetupDto dto);

    /** Tìm nhân viên theo đúng Mã NV (dùng khi import Excel) */
    EvsAffirmorSetupDto selectEmployeeByEmpId(@Param("empId") String empId);

    /** Lưu bản ghi tham chiếu vào EVS_OBJECT_TEMP khi import Excel */
    void insertObjectTemp(Map<String, Object> params);

    /** Cập nhật người đánh giá cho một đối tượng */
    void updateAffirmor(EvsAffirmorSetupDto dto);

    /** Gọi PR_ADD_EVS_OBJECT để thêm đối tượng đánh giá */
    void callAddEvsObject(EvsAffirmorSetupDto dto);

    /** Lấy SEQ của đối tượng vừa được thêm (theo resumeSeq + personId) */
    String selectNewObjSeq(EvsAffirmorSetupDto dto);

    /** Gọi PR_MODIFY_AFFIRM_INFO để lưu người đánh giá theo level */
    void callModifyAffirmInfo(EvsAffirmorSetupDto dto);

    /** Cập nhật thông tin đối tượng đánh giá vào EVS_OBJECT */
    void updateEvsObject(EvsAffirmorSetupDto dto);

    /** Gọi PR_CREATE_EVS_TARGET để tạo mục tiêu đánh giá */
    void callCreateEvsTarget(EvsAffirmorSetupDto dto);

    /** Gọi PR_EVS_START để bắt đầu đánh giá */
    void callEvsStart(EvsAffirmorSetupDto dto);

    /** Xóa các đối tượng đánh giá theo danh sách SEQ */
    void deleteObjects(@Param("seqList") List<String> seqList);

    /** Xóa người đánh giá (EVS_AFFIRM) của các đối tượng bị xóa */
    void deleteAffirmsByObjects(@Param("seqList") List<String> seqList);

    /** Đối tượng chưa đăng ký (EVS_OBJECT_BAK chưa có trong EVS_OBJECT) - searchType = 0 */
    List<EvsAffirmorSetupDto> selectListNo(EvsAffirmorSetupDto dto);

    /** Danh sách người xác nhận (EVS_OBJECT_CONFIRM) - viewEvsConfirmSetupList */
    List<EvsAffirmorSetupDto> selectConfirmList(EvsAffirmorSetupDto dto);

    /** Gọi PR_MODIFY_CONFIRM_INFO lưu người xác nhận theo cấp */
    void callModifyConfirmInfo(EvsAffirmorSetupDto dto);

    /** Tình trạng đăng ký mục tiêu (EVS_OBJECT + EVS_ITEM_SST) - viewEvsTargetInfoList */
    List<EvsAffirmorSetupDto> selectTargetInfoList(EvsAffirmorSetupDto dto);

    /** Email người đánh giá cấp 1, 2 của đợt */
    List<EvsAffirmorSetupDto> selectAffirmorEmailList(EvsAffirmorSetupDto dto);

    /** Email đối tượng được đánh giá của đợt */
    List<EvsAffirmorSetupDto> selectObjectEmailList(EvsAffirmorSetupDto dto);
}
