package com.ait.ar.attendanceMintenance.dto;

import lombok.Data;

import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;
import java.util.List;

/** Lưu lịch cá nhân cho 1 hoặc nhiều nhân viên (port EmpCalendarCtroller#updateEmpCalendarInfo dự án cũ). */
@Data
public class ArEmpCalendarSaveRequest {

    @NotEmpty
    private List<String> personIds;

    @NotEmpty
    @Valid
    private List<Item> items;

    @Data
    public static class Item {
        /** YYYY/MM/DD */
        @NotBlank
        private String ddateStr;
        private String shiftNo;
        private String dateType;
    }
}
