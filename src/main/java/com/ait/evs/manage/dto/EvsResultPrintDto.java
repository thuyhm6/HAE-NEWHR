package com.ait.evs.manage.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/** Phiếu in kết quả đánh giá của 1 đối tượng - port viewEvsObjectInfo + viewConfirmTargetInfoPrint.jsp. */
@Data
public class EvsResultPrintDto {

    private String seq;
    private String evsYear;
    private String localName;
    private String postGradeName;
    private String mainBusinessName;
    private String deptname;
    private String dateStarted;
    private String activity;
    private String evsStartDate;
    private String evsEndDate;
    private String localName1;
    private String localName2;
    private String localName3;
    private String evsPoint0;
    private String evsPoint1;
    private String evsGrade1;
    private String evsGrade2;
    /** Phân tích thành tích (AFFIRM_CONTENT2 cấp 0). */
    private String affirmContent0;
    private String affirmContent1;
    private String affirmContent2;

    /** Mục tiêu chiến lược (ITEM_TYPE = 1). */
    private List<EvsResultPrintItemDto> strategicItems = new ArrayList<>();
    /** Mục tiêu vận hành (ITEM_TYPE IS NULL) hoặc hạng mục năng lực khi không có mục tiêu. */
    private List<EvsResultPrintItemDto> operationItems = new ArrayList<>();
}
