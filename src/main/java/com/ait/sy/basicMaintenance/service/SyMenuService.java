package com.ait.sy.basicMaintenance.service;

import java.util.List;

import com.ait.sy.basicMaintenance.dto.SyMenuDto;

public interface SyMenuService {
    /** Tìm menu theo từ khóa (Mã/Tên/URL - LIKE) và Menu cha (gồm mọi cấp con). */
    List<SyMenuDto> findAll(String keyword, String parentNo);

    void save(SyMenuDto dto);

    void delete(String menuNo);

    byte[] exportExcel();
}
