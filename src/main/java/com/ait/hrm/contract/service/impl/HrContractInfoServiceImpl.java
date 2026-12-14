package com.ait.hrm.contract.service.impl;

import com.ait.exception.ValidationException;
import com.ait.hrm.contract.dto.HrContractInfoRowDto;
import com.ait.hrm.contract.dto.HrContractInfoSearchDto;
import com.ait.hrm.contract.dto.HrContractSignRequest;
import com.ait.hrm.contract.mapper.HrContractInfoMapper;
import com.ait.hrm.contract.service.HrContractInfoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Port từ ContractInfoSerImpl (dự án cũ): getNOContractInfoList, getRenewContractForGrid,
 * getContractChangeList, getContractInfoListForSearch, insertContract, updateContractInfo.
 */
@Service
public class HrContractInfoServiceImpl implements HrContractInfoService {

    private static final Logger log = LoggerFactory.getLogger(HrContractInfoServiceImpl.class);

    /**
     * Loại HĐ bắt buộc có ngày kết thúc (bản cũ so sánh theo tên: HĐ thử việc, HĐ đào tạo,
     * HĐ 1 năm, HĐ 2 năm, HĐ 3 năm).
     */
    private static final Set<String> FIXED_TERM_CONTRACT_TYPES = new HashSet<>(
            Arrays.asList("14014302", "123204", "14014303", "123203", "14015544"));

    private static final String KEY_TYPE_REQUIRED = "hrm.alert.empinfo.contract_type_notnull";
    private static final String KEY_START_REQUIRED = "hrm.alert.empinfo.contract_starttime_notnull";
    private static final String KEY_END_REQUIRED = "hrm.alert.empinfo.contract_endtime_notnull";
    private static final String KEY_NO_SELECTION = "hr.alert.message.viewPersonalInfo.checkBoxForChecked.qianding";
    private static final String KEY_SAVE_FAIL = "alert.message.add_fail";

    @Autowired
    private HrContractInfoMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<HrContractInfoRowDto> getNoContractList(HrContractInfoSearchDto params) {
        HrContractInfoSearchDto p = safe(params);
        log.info("getNoContractList keyword={}, deptNos={}", p.getKeyword(), p.getDeptNos());
        try {
            return mapper.selectNoContractList(p);
        } catch (Exception e) {
            log.error("Failed to load no-contract list", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<HrContractInfoRowDto> getRenewContractList(HrContractInfoSearchDto params) {
        HrContractInfoSearchDto p = safe(params);
        log.info("getRenewContractList keyword={}, deptNos={}, endDate={}~{}, type={}",
                p.getKeyword(), p.getDeptNos(), p.getEndDateFrom(), p.getEndDateTo(), p.getContractTypeCode());
        try {
            return mapper.selectRenewContractList(p);
        } catch (Exception e) {
            log.error("Failed to load renew contract list", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<HrContractInfoRowDto> getContractChangeList(HrContractInfoSearchDto params) {
        HrContractInfoSearchDto p = safe(params);
        log.info("getContractChangeList keyword={}, deptNos={}", p.getKeyword(), p.getDeptNos());
        try {
            return mapper.selectContractChangeList(p);
        } catch (Exception e) {
            log.error("Failed to load contract change list", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<HrContractInfoRowDto> getContractSearchList(HrContractInfoSearchDto params) {
        HrContractInfoSearchDto p = safe(params);
        log.info("getContractSearchList keyword={}, deptNos={}, status={}, type={}, count {} {}, current={}",
                p.getKeyword(), p.getDeptNos(), p.getStatusCode(), p.getContractTypeCode(),
                p.getEqOrMore(), p.getConCount(), p.getShowAllFlag());
        try {
            return mapper.selectContractSearchList(p);
        } catch (Exception e) {
            log.error("Failed to load contract search list", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int signNewContracts(HrContractSignRequest request) throws ValidationException {
        List<HrContractSignRequest.Item> items = requireItems(request);
        log.info("signNewContracts items={}", items.size());
        int count = 0;
        try {
            for (HrContractSignRequest.Item item : items) {
                validateItem(item, true);
                // Bản cũ: ký lần đầu luôn TOTAL_PERIOD = 1.
                item.setTotalPeriod("1");
                count += mapper.insertContract(item);
            }
            return count;
        } catch (ValidationException e) {
            log.warn("signNewContracts validation failed: {}", e.getErrorCode());
            throw e;
        } catch (Exception e) {
            log.error("Failed to sign new contracts", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int renewContracts(HrContractSignRequest request) throws ValidationException {
        List<HrContractSignRequest.Item> items = requireItems(request);
        log.info("renewContracts items={}", items.size());
        int count = 0;
        try {
            for (HrContractSignRequest.Item item : items) {
                validateItem(item, true);
                count += mapper.insertContract(item);
            }
            return count;
        } catch (ValidationException e) {
            log.warn("renewContracts validation failed: {}", e.getErrorCode());
            throw e;
        } catch (Exception e) {
            log.error("Failed to renew contracts", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int changeContracts(HrContractSignRequest request) throws ValidationException {
        List<HrContractSignRequest.Item> items = requireItems(request);
        log.info("changeContracts items={}", items.size());
        int count = 0;
        try {
            for (HrContractSignRequest.Item item : items) {
                validateItem(item, false);
                // Bản cũ: updateContractInfo (ACTIVITY = 0) rồi insertChangeContractInfo (copy bản cũ).
                int deactivated = mapper.deactivateContract(item);
                if (deactivated != 1) {
                    // Hợp đồng đã bị thay đổi/vô hiệu ở phiên khác -> hủy toàn bộ giao dịch.
                    throw new ValidationException(KEY_SAVE_FAIL,
                            "Hợp đồng " + item.getContractNo() + " không còn hiệu lực.");
                }
                count += mapper.insertChangedContract(item);
            }
            return count;
        } catch (ValidationException e) {
            log.warn("changeContracts validation failed: {}", e.getErrorCode());
            throw e;
        } catch (Exception e) {
            log.error("Failed to change contracts", e);
            throw e;
        }
    }

    private List<HrContractSignRequest.Item> requireItems(HrContractSignRequest request) throws ValidationException {
        if (request == null || request.getItems() == null || request.getItems().isEmpty()) {
            throw new ValidationException(KEY_NO_SELECTION, "Chưa chọn dòng nào.");
        }
        return request.getItems();
    }

    /** Port từ validateCallbackInsertContract / validateCallbackUpdateRenewContractByInsert / validateCallbackChangeContract. */
    private void validateItem(HrContractSignRequest.Item item, boolean requirePerson) throws ValidationException {
        if (requirePerson && isBlank(item.getPersonId())) {
            throw new ValidationException(KEY_SAVE_FAIL, "Thiếu PERSON_ID.");
        }
        if (!requirePerson && isBlank(item.getContractNo())) {
            throw new ValidationException(KEY_SAVE_FAIL, "Thiếu CONTRACT_NO.");
        }
        if (isBlank(item.getContractTypeCode())) {
            throw new ValidationException(KEY_TYPE_REQUIRED, "Loại hợp đồng không được trống.");
        }
        if (isBlank(item.getStartContractDate())) {
            throw new ValidationException(KEY_START_REQUIRED, "Ngày bắt đầu không được trống.");
        }
        if (FIXED_TERM_CONTRACT_TYPES.contains(item.getContractTypeCode()) && isBlank(item.getEndContractDate())) {
            throw new ValidationException(KEY_END_REQUIRED, "Ngày kết thúc không được trống.");
        }
    }

    private static HrContractInfoSearchDto safe(HrContractInfoSearchDto params) {
        return params == null ? new HrContractInfoSearchDto() : params;
    }

    private static boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
