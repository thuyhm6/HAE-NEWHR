package com.ait.sy.systemParam.dto;

import java.util.List;

import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;
import javax.validation.constraints.Pattern;
import javax.validation.constraints.Size;

import lombok.Data;

/** Lưu các tham số đã sửa trên màn hình /sys/essParam/viewEssParamList. */
@Data
public class SystemParamSaveRequest {

    @NotEmpty
    @Valid
    private List<Item> items;

    @Data
    public static class Item {
        @NotBlank
        @Size(max = 100)
        private String paramKey;

        /** Rỗng = xóa giá trị (dùng application.properties / biến môi trường). */
        @Size(max = 1000)
        private String paramValue;

        @Pattern(regexp = "[YN]")
        private String useYn;

        /** Tham số bí mật: chỉ ghi paramValue khi true (ô mật khẩu để trống = giữ nguyên). */
        private boolean secretChanged;
    }
}
