package com.ait.ar.attendanceMintenance.dto;

import lombok.Data;

/** Mục chọn (mã + tên) cho màn hình xếp ca / lịch cá nhân: ca làm, nhóm động, loại ngày. */
@Data
public class ArEmpShiftOptionDto {
    private String code;
    private String name;
}
