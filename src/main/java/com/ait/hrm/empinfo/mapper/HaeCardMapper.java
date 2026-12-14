package com.ait.hrm.empinfo.mapper;

import com.ait.hrm.empinfo.dto.HaeCardDto;
import com.ait.hrm.empinfo.dto.HaeCardSearchDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

/**
 * Thẻ nhân sự HAE - port từ các select viewCardInfoList1, viewBaseInfoList, viewJiaoyuInfoList,
 * viewJingliInfoList, viewJiatingInfoList, viewPingjiaInfoList, viewZigeInfoList, viewPeixunInfoList,
 * viewJiangliInfoList, viewChengfaInfoList, viewFalingInfoList (sqlEmpInfo.xml) dự án cũ.
 * Các select chi tiết nhận HaeCardSearchDto chỉ để dùng personId (kèm tham số inject tự động).
 */
@Mapper
public interface HaeCardMapper {

    List<HaeCardDto.Employee> selectEmployees(HaeCardSearchDto params);

    HaeCardDto.Base selectBase(HaeCardSearchDto params);

    List<HaeCardDto.Education> selectEducations(HaeCardSearchDto params);

    List<HaeCardDto.WorkExperience> selectWorkExperiences(HaeCardSearchDto params);

    List<HaeCardDto.Family> selectFamilies(HaeCardSearchDto params);

    List<HaeCardDto.Evaluation> selectEvaluations(HaeCardSearchDto params);

    List<HaeCardDto.Certification> selectCertifications(HaeCardSearchDto params);

    List<HaeCardDto.Training> selectTrainings(HaeCardSearchDto params);

    List<HaeCardDto.Reward> selectRewards(HaeCardSearchDto params);

    List<HaeCardDto.Discipline> selectDisciplines(HaeCardSearchDto params);

    List<HaeCardDto.Appointment> selectAppointments(HaeCardSearchDto params);
}
