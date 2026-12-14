package com.ait.ar.attendanceSettings.dto;

import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import java.math.BigDecimal;

/** Thêm/sửa tham số hạng mục (addItemParameterInfo / updateItemParameterInfo bản cũ). */
@Data
public class ArItemParamSaveRequest {
    /** Rỗng = thêm mới. */
    private String arParamNo;
    @NotBlank
    private String itemNo;
    @NotBlank
    private String unit;
    private BigDecimal unitValue;
    private BigDecimal minValue;
    private BigDecimal maxValue;
    @NotNull
    private Integer cardFlag;
    @NotNull
    private Integer cardFromFlag;
    private BigDecimal cardFromOffset;
    private String cardFromRelation;
    @NotNull
    private Integer cardToFlag;
    private BigDecimal cardToOffset;
    private String cardToRelation;
    @NotNull
    private Integer applyFlag;
    private String applyType;
    private BigDecimal applyFulldayValue;
    @NotNull
    private Integer applyCardPriority;
    private String dateType;
    @Size(max = 4000)
    private String detailContent;
    @NotNull
    private Integer activity;
}
