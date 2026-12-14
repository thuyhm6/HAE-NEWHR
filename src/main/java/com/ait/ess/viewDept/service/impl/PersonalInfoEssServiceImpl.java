package com.ait.ess.viewDept.service.impl;

import com.ait.ess.viewDept.dto.PersonalInfoEssDtos;
import com.ait.ess.viewDept.mapper.PersonalInfoEssMapper;
import com.ait.ess.viewDept.service.PersonalInfoEssService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;

/**
 * Hồ sơ tổng hợp - port từ viewDeptPerCtroller#getPersonalInfo dự án cũ: controller cũ nạp tất cả các mục
 * (thông tin cơ bản, liên hệ khẩn cấp, địa chỉ, gia đình, Quyết định, hợp đồng, kinh nghiệm, học vấn, bằng cấp,
 * ngoại ngữ, đào tạo, khen thưởng, kỷ luật, đánh giá, sự việc đặc biệt, giấy tờ) + danh sách tab trong 1 request.
 */
@Service
public class PersonalInfoEssServiceImpl implements PersonalInfoEssService {

    private static final Logger log = LoggerFactory.getLogger(PersonalInfoEssServiceImpl.class);

    @Autowired
    private PersonalInfoEssMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public PersonalInfoEssDtos.Detail getDetail(String personId) {
        log.info("Lay ho so tong hop (viewPersonalInfoEss), personId={}", personId);
        try {
            PersonalInfoEssDtos.Detail detail = new PersonalInfoEssDtos.Detail();
            detail.setMenuList(mapper.selectMenuTabs(new HashMap<>()));
            detail.setPersonInfo(mapper.selectBasicInfo(personId));
            if (detail.getPersonInfo() == null) {
                // Giống bản cũ: NV không active / không thuộc công ty thì không có dữ liệu.
                log.warn("Khong tim thay ho so, personId={}", personId);
                return detail;
            }
            detail.setEmergencyList(mapper.selectEmergencyList(personId));
            detail.setAddressList(mapper.selectAddressList(personId));
            detail.setFamilyList(mapper.selectFamilyList(personId));
            detail.setStartPointList(mapper.selectStartPointList(personId));
            detail.setContractList(mapper.selectContractList(personId));
            detail.setExperienceList(mapper.selectExperienceList(personId));
            detail.setEducationList(mapper.selectEducationList(personId));
            detail.setQualificationList(mapper.selectQualificationList(personId));
            detail.setLanguageList(mapper.selectLanguageList(personId));
            detail.setTrainList(mapper.selectTrainList(personId));
            detail.setRewardList(mapper.selectRewardList(personId));
            detail.setPunishmentList(mapper.selectPunishmentList(personId));
            detail.setEvsList(mapper.selectEvsResultList(personId));
            detail.setSpecialMatterList(mapper.selectSpecialMatterList(personId));
            detail.setPassportList(mapper.selectPassportList(personId));
            return detail;
        } catch (Exception e) {
            log.error("Loi lay ho so tong hop, personId={}", personId, e);
            throw e;
        }
    }
}
