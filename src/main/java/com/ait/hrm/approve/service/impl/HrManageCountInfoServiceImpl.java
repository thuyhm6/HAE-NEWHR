package com.ait.hrm.approve.service.impl;

import com.ait.hrm.approve.dto.HrManageCountInfoDtos;
import com.ait.hrm.approve.mapper.HrManageCountInfoMapper;
import com.ait.hrm.approve.service.HrManageCountInfoService;
import com.ait.sy.sys.dto.DataTablesResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class HrManageCountInfoServiceImpl implements HrManageCountInfoService {

    private static final Logger log = LoggerFactory.getLogger(HrManageCountInfoServiceImpl.class);

    /**
     * Whitelist cột tùy chọn - phải khớp các &lt;if test="colSet.contains('...')"&gt; trong HrManageCountInfoMapper.xml
     * và OPTIONAL_COLUMNS ở frontend (hr-manage-count-info-list.service.ts).
     */
    private static final Set<String> OPTIONAL_COLUMNS = Collections.unmodifiableSet(new HashSet<>(Arrays.asList(
            // Công việc
            "englishName", "deptName", "postGradeName", "postFamilyName", "empTypeName", "empOfficeName",
            "mainBusinessName", "costCenterName", "payStepName", "endProbationDate", "workMonths",
            "contractStartDate", "contractEndDate",
            // Cá nhân
            "sexName", "dob", "age", "idcardNo", "idcardStartDate", "issuingAuthority", "nationalityName",
            "nationName", "maritalStatusName", "cellphone", "email", "emailSecond", "regPlace", "origin",
            "height", "weight",
            // Học vấn
            "degreeName", "institutionName", "subject", "graduationDate",
            // Địa chỉ
            "currentAddress", "addressList",
            // Liên hệ khẩn cấp
            "emerName", "emerRelation", "emerPhone", "emerAddress",
            // Gia đình
            "spouseName", "childrenCount", "familyCount", "familyList")));

    @Autowired
    private HrManageCountInfoMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public DataTablesResponse<HrManageCountInfoDtos.Row> getPageList(HrManageCountInfoDtos.Filter filter) {
        try {
            filter.setColSet(parseColumns(filter.getColumns()));
            if (filter.getStart() < 0) {
                filter.setStart(0);
            }
            int total = mapper.countList(filter);
            List<HrManageCountInfoDtos.Row> list = mapper.selectList(filter);
            log.debug("HR ManageCountInfoList: total={}, start={}, length={}, cols={}",
                    total, filter.getStart(), filter.getLength(), filter.getColSet());
            return new DataTablesResponse<>(filter.getDraw(), total, total, list);
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách thống kê nhân sự (HR): {}", e.getMessage(), e);
            throw e;
        }
    }

    /** Tách chuỗi cột và chỉ giữ các key có trong whitelist (chặn key lạ từ client). */
    private static Set<String> parseColumns(String columns) {
        if (columns == null || columns.trim().isEmpty()) {
            return Collections.emptySet();
        }
        Set<String> result = new HashSet<>();
        for (String col : columns.split(",")) {
            String key = col.trim();
            if (OPTIONAL_COLUMNS.contains(key)) {
                result.add(key);
            }
        }
        return result;
    }
}
