package com.ait.evs.manage.service.impl;

import com.ait.evs.manage.dto.EvsCodeOptionDto;
import com.ait.evs.manage.mapper.EvsCommonMapper;
import com.ait.evs.manage.service.EvsCommonService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;

@Service
public class EvsCommonServiceImpl implements EvsCommonService {

    private static final Logger log = LoggerFactory.getLogger(EvsCommonServiceImpl.class);

    @Autowired
    private EvsCommonMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<EvsCodeOptionDto> getParamCodes(String resumeSeq, String paramType) {
        if (isBlank(resumeSeq) || isBlank(paramType)) {
            return Collections.emptyList();
        }
        try {
            return mapper.selectParamCodes(resumeSeq, paramType);
        } catch (Exception e) {
            log.error("Lỗi lấy mã EVS_PARAM: resumeSeq={}, paramType={}", resumeSeq, paramType, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<EvsCodeOptionDto> getAffirmDepts(String resumeSeq, String affirmLevel) {
        if (isBlank(resumeSeq) || isBlank(affirmLevel)) {
            return Collections.emptyList();
        }
        try {
            return mapper.selectAffirmDepts(resumeSeq, affirmLevel);
        } catch (Exception e) {
            log.error("Lỗi lấy phòng ban theo người đánh giá: resumeSeq={}, level={}", resumeSeq, affirmLevel, e);
            throw e;
        }
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }
}
