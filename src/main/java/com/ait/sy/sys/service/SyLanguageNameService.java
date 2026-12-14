package com.ait.sy.sys.service;

import com.ait.sy.sys.dto.SyLanguageNameDto;

import java.util.List;

/**
 * Đọc/ghi tên đa ngôn ngữ (SY_GLOBAL_NAME) cho các danh mục dùng khối
 * &lt;ait:SyLanguage/&gt; ở dự án cũ (khoảng thời gian, hạng mục chấm công...).
 */
public interface SyLanguageNameService {

    /** Ngôn ngữ đang hoạt động + tên hiện có của mã {@code no} (no rỗng = form thêm mới). */
    List<SyLanguageNameDto> getLanguageNames(String no);

    /** Lưu (thêm/sửa) tên đa ngôn ngữ cho mã {@code no}. */
    void saveLanguageNames(String no, List<SyLanguageNameDto> names);

    /** Kiểm tra đủ tên cho mọi ngôn ngữ đang hoạt động (bản cũ: class='required'). */
    boolean isComplete(List<SyLanguageNameDto> names);

    /** Xóa toàn bộ tên của mã {@code no}. */
    void deleteLanguageNames(String no);

    /** Sinh mã NO mới (SY_GLOBAL_NO_SEQ). */
    String nextNo();
}
