package com.ait.evs.manage.service;

import com.ait.evs.manage.dto.EvsCodeOptionDto;

import java.util.List;

/** Dữ liệu dùng chung cho bộ lọc các màn hình /evs/manage/*. */
public interface EvsCommonService {

    /** paramType: GROUP (nhóm ĐG), FAMILY (nhóm nghề), LIST (loại bảng ĐG). */
    List<EvsCodeOptionDto> getParamCodes(String resumeSeq, String paramType);

    List<EvsCodeOptionDto> getAffirmDepts(String resumeSeq, String affirmLevel);
}
