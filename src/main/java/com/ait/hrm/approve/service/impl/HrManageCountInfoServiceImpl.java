package com.ait.hrm.approve.service.impl;

import com.ait.hrm.approve.dto.HrManageCountInfoDtos;
import com.ait.hrm.approve.mapper.HrManageCountInfoMapper;
import com.ait.hrm.approve.service.HrManageCountInfoService;
import com.ait.exception.ValidationException;
import com.ait.sy.sys.dto.DataTablesResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashSet;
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

    /** PAGE_CODE của màn hình trong SY_USER_COLUMN_TEMPLATE. */
    private static final String TEMPLATE_PAGE_CODE = "HMCI";
    /** Số biểu mẫu tối đa mỗi người dùng - chặn tạo rác không giới hạn. */
    private static final int MAX_TEMPLATES = 50;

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

    @Override
    @Transactional(readOnly = true)
    public List<HrManageCountInfoDtos.ColumnTemplate> getTemplates() {
        try {
            List<HrManageCountInfoDtos.ColumnTemplate> list = mapper.selectTemplates(TEMPLATE_PAGE_CODE);
            // Bỏ các key cột đã không còn trong whitelist (cột bị gỡ ở bản sau).
            list.forEach(t -> t.setColumnKeys(normalizeColumnKeys(t.getColumnKeys())));
            log.debug("HR ManageCountInfoList: {} biểu mẫu cột", list.size());
            return list;
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách biểu mẫu cột (HMCI): {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public HrManageCountInfoDtos.ColumnTemplate saveTemplate(HrManageCountInfoDtos.TemplateSaveRequest request)
            throws ValidationException {
        String name = request.getTemplateName() == null ? "" : request.getTemplateName().trim();
        String columnKeys = normalizeColumnKeys(request.getColumnKeys());
        try {
            if (name.isEmpty()) {
                throw new ValidationException("hmci.template.msg.nameRequired", "Vui lòng nhập tên biểu mẫu");
            }
            if (columnKeys.isEmpty()) {
                throw new ValidationException("hmci.template.msg.noColumns", "Chưa chọn cột nào để lưu biểu mẫu");
            }
            HrManageCountInfoDtos.ColumnTemplate existing = mapper.selectTemplateByName(TEMPLATE_PAGE_CODE, name);
            if (existing != null) {
                mapper.updateTemplateColumns(TEMPLATE_PAGE_CODE, existing.getTemplateNo(), columnKeys);
                log.info("Cập nhật biểu mẫu cột HMCI no={}, name={}, cols={}", existing.getTemplateNo(), name, columnKeys);
                return mapper.selectTemplateByNo(TEMPLATE_PAGE_CODE, existing.getTemplateNo());
            }
            if (mapper.selectTemplates(TEMPLATE_PAGE_CODE).size() >= MAX_TEMPLATES) {
                throw new ValidationException("hmci.template.msg.tooMany",
                        "Đã đạt số biểu mẫu tối đa (" + MAX_TEMPLATES + "), vui lòng xóa bớt");
            }
            mapper.insertTemplate(TEMPLATE_PAGE_CODE, name, columnKeys);
            log.info("Tạo biểu mẫu cột HMCI name={}, cols={}", name, columnKeys);
            return mapper.selectTemplateByName(TEMPLATE_PAGE_CODE, name);
        } catch (ValidationException e) {
            log.warn("Lưu biểu mẫu cột HMCI không hợp lệ: name={}, lỗi={}", name, e.getUserMessage());
            throw e;
        } catch (Exception e) {
            log.error("Lỗi khi lưu biểu mẫu cột HMCI name={}: {}", name, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean deleteTemplate(Long templateNo) {
        try {
            int count = mapper.deleteTemplate(TEMPLATE_PAGE_CODE, templateNo);
            log.info("Xóa biểu mẫu cột HMCI no={}, số dòng={}", templateNo, count);
            return count > 0;
        } catch (Exception e) {
            log.error("Lỗi khi xóa biểu mẫu cột HMCI no={}: {}", templateNo, e.getMessage(), e);
            throw e;
        }
    }

    /** Lọc whitelist, bỏ trùng, giữ thứ tự client gửi; trả "" nếu không còn key hợp lệ. */
    private static String normalizeColumnKeys(String columns) {
        if (columns == null) {
            return "";
        }
        Set<String> result = new LinkedHashSet<>();
        for (String col : columns.split(",")) {
            String key = col.trim();
            if (OPTIONAL_COLUMNS.contains(key)) {
                result.add(key);
            }
        }
        return String.join(",", result);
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
