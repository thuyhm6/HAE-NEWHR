package com.ait.ar.attendanceSettings.dto;

import com.ait.sy.sys.dto.SyLanguageNameDto;
import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import java.util.List;

/** Thêm/sửa hạng mục chấm công (addItemInfo / updateItemInfo bản cũ). */
@Data
public class ArItemSaveRequest {
    /** Rỗng = thêm mới. */
    private String itemNo;
    @NotBlank
    @Size(max = 50)
    private String itemId;
    @Size(max = 200)
    private String shortName;
    private String itemGroupCode;
    @NotNull
    private Integer activity;
    @Size(max = 4000)
    private String hrPolicy;
    @Size(max = 4000)
    private String description;
    private List<SyLanguageNameDto> names;
}
