package com.ait.ess.viewDept.service;

import com.ait.ess.viewDept.dto.PersonalInfoEssDtos;

/** Hồ sơ tổng hợp (viewPersonalInfoEss). */
public interface PersonalInfoEssService {

    /** Lấy toàn bộ dữ liệu trang cho 1 nhân viên (giống model controller cũ đẩy ra JSP). */
    PersonalInfoEssDtos.Detail getDetail(String personId);
}
