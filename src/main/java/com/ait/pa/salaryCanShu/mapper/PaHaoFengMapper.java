package com.ait.pa.salaryCanShu.mapper;

import com.ait.pa.salaryCanShu.dto.PaHaoFengAddRequest;
import com.ait.pa.salaryCanShu.dto.PaHaoFengDto;
import com.ait.pa.salaryCanShu.dto.PaHaoFengPayStepDto;
import com.ait.pa.salaryCanShu.dto.PaHaoFengSaveRequest;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * Bậc lương (PA_GRADE_HAOFENG) - port từ các câu SQL pa.salaryCanShu.*HaoFeng* (sqlSalaryCs.xml) dự án cũ.
 * cpnyId / lang / adminID / adminIP do LanguageParameterInterceptor inject.
 */
@Mapper
public interface PaHaoFengMapper {

    List<PaHaoFengDto> selectHaoFengList(PaHaoFengDto params);

    List<PaHaoFengPayStepDto> selectPayStepList(@Param("postGradeNo") String postGradeNo);

    int countDuplicate(PaHaoFengAddRequest request);

    int insertHaoFeng(PaHaoFengAddRequest request);

    int updateHaoFeng(PaHaoFengSaveRequest.Item item);

    int disableHaoFeng(@Param("seqs") List<Long> seqs);
}
