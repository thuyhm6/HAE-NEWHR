package com.ait.evs.manage.dto;

import lombok.Data;

/** Một dòng chỉ tiêu trên phiếu in kết quả đánh giá (viewConfirmTargetInfoPrint bản cũ). */
@Data
public class EvsResultPrintItemDto {

    private String seq;
    private String itemName;
    private String itemContent;
    /** Giải thích hạng mục năng lực (EVS_ITEM.REMARK) - chỉ có khi không có mục tiêu SST. */
    private String remark;
    private String itemComment;
    /** Tỷ trọng. */
    private String itemScore;
    /** Điểm bản thân (EVS_ITEM_SST.EVS_SCORE hoặc EVS_ITEM_SCORE cấp 0). */
    private String evsScore;
    /** Điểm cấp trên (EVS_ITEM_SST.AFFIRM_SCORE). */
    private String affirmScore;
}
