package com.ait.ess.viewDept.service.impl;

import com.ait.ess.viewDept.dto.DeptPersonInfoDto;
import com.ait.ess.viewDept.dto.DeptPersonalInfoManageDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionEmpInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInsideDto;
import com.ait.ess.viewDept.mapper.ManageEmpPositionInfoMapper;
import com.ait.ess.viewDept.service.ManageEmpPositionInfoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Danh sách nhân viên theo phòng ban (quyền trưởng bộ phận) - port từ ViewDeptPerSerImpl
 * (ManageEmpPositionInfoList / getPersonManageList / ManageEmpPositionSinglList / getEmpInfoById) dự án cũ.
 * Excel xuất qua SQL Master (/disc/api/sqlMaster/export) giống bản cũ nên không còn export POI ở đây.
 */
@Service
public class ManageEmpPositionInfoServiceImpl implements ManageEmpPositionInfoService {

    private static final Logger log = LoggerFactory.getLogger(ManageEmpPositionInfoServiceImpl.class);

    @Autowired
    private ManageEmpPositionInfoMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<ManageEmpPositionInfoDto> getList(ManageEmpPositionInfoDto params) {
        log.info("Lay danh sach nhan vien phong ban (ManageEmpPositionInfoList), params={}", params);
        try {
            return mapper.selectManageEmpPositionInfoList(params);
        } catch (Exception e) {
            log.error("Loi lay danh sach ManageEmpPositionInfoList, params={}", params, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<DeptPersonalInfoManageDto> getDeptPersonalInfoList(ManageEmpPositionInfoDto params) {
        log.info("Lay danh sach thong tin nhan su phong ban (viewDeptPersonalInfoManageList), params={}", params);
        try {
            return mapper.selectDeptPersonalInfoManageList(params);
        } catch (Exception e) {
            log.error("Loi lay danh sach viewDeptPersonalInfoManageList, params={}", params, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ManageEmpPositionInsideDto> getInsideExperienceList(String personId) {
        log.info("Lay danh sach qua trinh noi bo, personId={}", personId);
        try {
            return mapper.selectInsideExperienceList(personId);
        } catch (Exception e) {
            log.error("Loi lay qua trinh noi bo, personId={}", personId, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ManageEmpPositionEmpInfoDto getEmpInfo(String personId) {
        log.info("Lay thong tin nhan vien cho popup qua trinh dieu dong, personId={}", personId);
        try {
            return mapper.selectEmpInfoById(personId);
        } catch (Exception e) {
            log.error("Loi lay thong tin nhan vien, personId={}", personId, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public DeptPersonInfoDto getDeptPersonInfo(String empId) {
        log.info("Lay thong tin nhan su theo EMPID (viewDeptPersonalInfo), empId={}", empId);
        try {
            return mapper.selectDeptPersonInfoByEmpId(empId);
        } catch (Exception e) {
            log.error("Loi lay thong tin nhan su theo EMPID, empId={}", empId, e);
            throw e;
        }
    }
}
