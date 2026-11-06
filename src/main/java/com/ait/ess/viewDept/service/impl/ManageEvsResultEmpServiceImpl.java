package com.ait.ess.viewDept.service.impl;

import com.ait.ess.viewDept.dto.ManageEvsResultEmpDto;
import com.ait.ess.viewDept.mapper.ManageEvsResultEmpMapper;
import com.ait.ess.viewDept.service.ManageEvsResultEmpService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ManageEvsResultEmpServiceImpl implements ManageEvsResultEmpService {

    private static final Logger log = LoggerFactory.getLogger(ManageEvsResultEmpServiceImpl.class);

    @Autowired
    private ManageEvsResultEmpMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<ManageEvsResultEmpDto> getList(ManageEvsResultEmpDto params) {
        log.debug("Tra cứu kết quả đánh giá NV phòng ban: params={}", params);
        try {
            List<ManageEvsResultEmpDto> list = mapper.selectManageEvsResultEmpList(params);
            log.debug("Tra cứu kết quả đánh giá NV phòng ban: {} dòng", list.size());
            return list;
        } catch (Exception e) {
            log.error("Lỗi tra cứu kết quả đánh giá NV phòng ban, params={}", params, e);
            throw e;
        }
    }
}
