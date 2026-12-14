package com.ait.ess.deptEmpAtt.service.impl;

import com.ait.ess.deptEmpAtt.dto.ArShiftGroupManagementDto;
import com.ait.ess.deptEmpAtt.mapper.ArShiftGroupManagementMapper;
import com.ait.ess.deptEmpAtt.service.ArShiftGroupManagementService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class ArShiftGroupManagementServiceImpl implements ArShiftGroupManagementService {

    @Autowired
    private ArShiftGroupManagementMapper mapper;

    @Override
    public List<ArShiftGroupManagementDto> getList(ArShiftGroupManagementDto dto) {
        return mapper.selectList(dto);
    }

    @Override
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public List<ArShiftGroupManagementDto> getListByPersonId(ArShiftGroupManagementDto dto) {
        try {
            return mapper.selectByPersonId(dto);
        } catch (Exception e) {
            org.slf4j.LoggerFactory.getLogger(ArShiftGroupManagementServiceImpl.class)
                    .error("Lỗi khi tải lịch sử nhóm ca personId={}", dto.getPersonId(), e);
            throw e;
        }
    }

    @Override
    public void saveChange(Map<String, Object> params) {
        mapper.callChangeProcedure(params);
    }
}
