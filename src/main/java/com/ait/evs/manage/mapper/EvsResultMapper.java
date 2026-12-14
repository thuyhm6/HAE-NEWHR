package com.ait.evs.manage.mapper;

import com.ait.evs.manage.dto.EvsResultDto;
import com.ait.evs.manage.dto.EvsResultPrintDto;
import com.ait.evs.manage.dto.EvsResultPrintItemDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

@Mapper
public interface EvsResultMapper {

    /** Danh sách kết quả đánh giá theo resumeSeq */
    List<EvsResultDto> selectList(EvsResultDto dto);

    /** Thống kê tiến độ đánh giá (tổng, bản thân, lần 1, lần 2, hoàn thành, kết thúc) */
    Map<String, Object> selectProgressSummary(EvsResultDto dto);

    /** Phân bổ cấp đánh giá của lần 1 (l1) */
    Map<String, Object> selectGradeDistL1(EvsResultDto dto);

    /** Phân bổ cấp đánh giá của lần 2 (l2) */
    Map<String, Object> selectGradeDistL2(EvsResultDto dto);

    /** Phân bổ cấp đánh giá cuối (HR - FINAL_GRADE) */
    Map<String, Object> selectGradeDistHr(EvsResultDto dto);

    /** Tỷ lệ tiêu chuẩn từ EVS_SCORE */
    Map<String, Object> selectStandardRate(EvsResultDto dto);

    /** Gọi PR_EVS_END để kết thúc đánh giá */
    void callEvaluateEnd(EvsResultDto dto);

    /** Cập nhật trạng thái ACTIVITY cho danh sách SEQ */
    void updateActivityBatch(EvsResultDto dto);

    /** Gọi PR_COPY_GRADE để sao chép cấp đánh giá */
    void callCopyGrade(EvsResultDto dto);

    /** Cập nhật FINAL_GRADE và FINAL_AFFIRM_CONTENT cho một bản ghi EVS_OBJECT */
    void updateFinalResult(EvsResultDto dto);

    // ── Import Excel điểm đánh giá (EVS_AFFIRM_TEMP) ──
    void deleteAffirmTemp(@Param("resumeSeq") String resumeSeq);

    void insertAffirmTemp(@Param("resumeSeq") String resumeSeq,
                          @Param("employeeId") String employeeId,
                          @Param("employeeName") String employeeName,
                          @Param("affirmorId") String affirmorId,
                          @Param("score") String score,
                          @Param("content") String content);

    void updateAffirmTempGrade(@Param("resumeSeq") String resumeSeq);

    int modifyAffirmFromTemp(@Param("resumeSeq") String resumeSeq);

    // ── Tra cứu và in phiếu đánh giá (viewConfirmTargetInfoPrint) ──
    List<EvsResultPrintDto> selectPrintObjects(@Param("resumeSeq") String resumeSeq,
                                               @Param("seqList") List<String> seqList);

    List<EvsResultPrintItemDto> selectPrintSstItems(@Param("evsObjectSeq") String evsObjectSeq,
                                                    @Param("itemType") String itemType);

    List<EvsResultPrintItemDto> selectPrintAbilityItems(@Param("evsObjectSeq") String evsObjectSeq);
}
