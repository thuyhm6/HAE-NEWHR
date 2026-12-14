package com.ait.ess.viewDept.mapper;

import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Address;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.BasicInfo;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Contract;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Education;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Emergency;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.EvsResult;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Experience;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Family;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Language;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.MenuTab;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Passport;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Punishment;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Qualification;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Reward;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.SpecialMatter;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.StartPoint;
import com.ait.ess.viewDept.dto.PersonalInfoEssDtos.Train;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

/** Hồ sơ tổng hợp (viewPersonalInfoEss) - SQL trong PersonalInfoEssMapper.xml. */
@Mapper
public interface PersonalInfoEssMapper {

    BasicInfo selectBasicInfo(@Param("personId") String personId);

    /** Tham số rỗng: chỉ cần #{cpnyId}/#{lang} do interceptor inject. */
    List<MenuTab> selectMenuTabs(Map<String, Object> params);

    List<Emergency> selectEmergencyList(@Param("personId") String personId);

    List<Address> selectAddressList(@Param("personId") String personId);

    List<Family> selectFamilyList(@Param("personId") String personId);

    List<StartPoint> selectStartPointList(@Param("personId") String personId);

    List<Contract> selectContractList(@Param("personId") String personId);

    List<Experience> selectExperienceList(@Param("personId") String personId);

    List<Education> selectEducationList(@Param("personId") String personId);

    List<Qualification> selectQualificationList(@Param("personId") String personId);

    List<Language> selectLanguageList(@Param("personId") String personId);

    List<Train> selectTrainList(@Param("personId") String personId);

    List<Reward> selectRewardList(@Param("personId") String personId);

    List<Punishment> selectPunishmentList(@Param("personId") String personId);

    List<EvsResult> selectEvsResultList(@Param("personId") String personId);

    List<SpecialMatter> selectSpecialMatterList(@Param("personId") String personId);

    List<Passport> selectPassportList(@Param("personId") String personId);
}
