package com.ait.ar.attendanceSettings.dto;

import com.ait.sy.sys.dto.SyLanguageNameDto;
import lombok.Data;

import javax.validation.Valid;
import javax.validation.constraints.Max;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Pattern;
import javax.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

/** Thêm/sửa ca làm việc (addShiftInfo / updateShiftInfo bản cũ). */
@Data
public class ArShiftSettingSaveRequest {
    /** Rỗng = thêm mới. */
    private String shiftNo;
    @NotBlank
    @Size(max = 50)
    private String shiftId;
    /** Chỉ dùng khi thêm mới (bản cũ: sửa không đổi tính chất ca / thời gian trừ). */
    private String datatype;
    private BigDecimal deductTime;
    /** HH:mm hoặc rỗng. */
    @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$")
    private String otTimeStart;
    /** HH:mm hoặc rỗng - giờ bắt đầu hình thái làm việc. */
    @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$")
    private String workFrom;
    /** HH:mm hoặc rỗng - giờ kết thúc hình thái làm việc. */
    @Pattern(regexp = "^$|^([01]\\d|2[0-3]):[0-5]\\d$")
    private String workTo;
    private List<SyLanguageNameDto> names;
    /** Tham số ca - chỉ dùng khi thêm mới. */
    @Valid
    private List<ParamItem> params;

    @Data
    public static class ParamItem {
        @NotBlank
        private String itemNo;
        @NotBlank
        @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$")
        private String fromTime;
        @NotBlank
        @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$")
        private String toTime;
        @NotNull
        @Min(-1)
        @Max(1)
        private Integer beginDayOffset;
        @NotNull
        @Min(-1)
        @Max(1)
        private Integer endDayOffset;
    }
}
