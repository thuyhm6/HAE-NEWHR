package com.ait.ar.attendanceSettings.dto;

import java.util.ArrayList;
import java.util.List;

import javax.validation.constraints.NotBlank;

import lombok.Data;

/**
 * Request thêm/sửa người chấm công và danh sách phòng ban được quản lý.
 */
@Data
public class ArSupervisorSaveRequest {
    @NotBlank
    private String personId;
    private List<String> deptNos = new ArrayList<>();
    /** true = sửa (updateAttendanceKeeperInfo), false = thêm mới (addAttendanceKeeperInfo). */
    private boolean edit;
}
