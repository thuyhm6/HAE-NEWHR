package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

import java.math.BigDecimal;

/**
 * Tham số hạng mục chấm công theo công ty (AR_ITEM_PARAM) - dùng cho
 * viewItemParamList và viewItemParameter.
 */
@Data
public class ArItemParamDto {
    private String arParamNo;
    private String itemNo;
    private String itemId;
    private String itemName;
    /** 'constant' = nhóm mặc định. */
    private String groupNo;
    private String groupName;
    private String cpnyId;
    private String cpnyName;
    /** MINUTE / HOUR / DAY / TIME */
    private String unit;
    private BigDecimal unitValue;
    private BigDecimal minValue;
    private BigDecimal maxValue;
    private Integer cardFlag;
    private Integer cardFromFlag;
    private BigDecimal cardFromOffset;
    /** Ký tự toàn độ "＞" "＜" "＝" như bản cũ. */
    private String cardFromRelation;
    private Integer cardToFlag;
    private BigDecimal cardToOffset;
    private String cardToRelation;
    private Integer applyFlag;
    private String applyType;
    private BigDecimal applyFulldayValue;
    /** 0 = chấm thẻ, 1 = đơn, 2 = giao nhau. */
    private Integer applyCardPriority;
    /** Danh sách mã loại ngày, phân tách bằng dấu phẩy (1440,90000425,1441,1442). */
    private String dateType;
    private String detailContent;
    private Integer activity;
}
