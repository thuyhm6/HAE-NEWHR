package com.ait.sy.sys.dto;

import lombok.Data;

/**
 * Một dòng tên đa ngôn ngữ (SY_LANGUAGE x SY_GLOBAL_NAME) - thay cho taglib
 * &lt;ait:SyLanguage/&gt; của dự án cũ (mỗi ngôn ngữ đang hoạt động = 1 ô nhập tên).
 */
@Data
public class SyLanguageNameDto {
    /** Mã ngôn ngữ (SY_LANGUAGE.LANGUAGE). */
    private String language;
    /** Mô tả ngôn ngữ (SY_LANGUAGE.DESCRIPTION) - hiển thị "{DESCRIPTION} Name". */
    private String description;
    /** Nội dung tên (SY_GLOBAL_NAME.CONTENT). */
    private String content;
}
