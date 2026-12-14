package com.ait.ess.infoApply.mapper;

import com.ait.ess.infoApply.dto.EssCoordApplyOtInfoDto;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface EssCoordApplyOtInfoMapper {

    int countList(EssCoordApplyOtInfoDto params);

    List<EssCoordApplyOtInfoDto> selectListPage(EssCoordApplyOtInfoDto params);

    List<EssCoordApplyOtInfoDto> selectOtItemList(EssCoordApplyOtInfoDto params);

    /** Toàn bộ danh sách tra cứu tăng ca (port getCoordOtInfoList - trang viewCoordApplyOtInfoList). */
    List<EssCoordApplyOtInfoDto> selectFullList(EssCoordApplyOtInfoDto params);

    /** Danh sách tên ca cho bộ lọc "Ca" (port shiftSer.getShiftList1 dự án cũ). */
    List<String> selectShiftNameList(EssCoordApplyOtInfoDto params);
}
