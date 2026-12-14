package com.ait.sy.sys.mapper;

import com.ait.sy.sys.dto.SyLanguageNameDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * Đọc tên đa ngôn ngữ theo các ngôn ngữ đang hoạt động (SY_LANGUAGE.ACTIVITY = 1).
 */
@Mapper
public interface SyLanguageNameMapper {

    /** Danh sách ngôn ngữ đang hoạt động kèm tên của mã {@code no} (nếu có). */
    List<SyLanguageNameDto> selectLanguageNames(@Param("no") String no);
}
