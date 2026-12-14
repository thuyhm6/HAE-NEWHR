package com.ait.ar.attendanceSettings.service.impl;

import com.ait.ar.attendanceSettings.dto.ArShiftSettingDto;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingParamDto;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingSaveRequest;
import com.ait.ar.attendanceSettings.mapper.ArShiftSettingMapper;
import com.ait.ar.attendanceSettings.service.ArShiftSettingService;
import com.ait.exception.ValidationException;
import com.ait.sy.sys.service.SyLanguageNameService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ArShiftSettingServiceImpl implements ArShiftSettingService {

    private static final Logger log = LoggerFactory.getLogger(ArShiftSettingServiceImpl.class);
    /** Tính chất ca "ngày thường" - hình thái làm việc không có hậu tố 休. */
    private static final String DATATYPE_WEEKDAY = "1440";

    @Autowired
    private ArShiftSettingMapper mapper;

    @Autowired
    private SyLanguageNameService languageNameService;

    @Override
    @Transactional(readOnly = true)
    public List<ArShiftSettingDto> getShiftList() {
        try {
            return mapper.selectShiftList();
        } catch (Exception e) {
            log.error("Failed to load shift list", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ArShiftSettingDto getShift(String shiftNo) {
        try {
            ArShiftSettingDto dto = mapper.selectShiftByNo(shiftNo);
            if (dto != null) {
                dto.setNames(languageNameService.getLanguageNames(shiftNo));
                dto.setParams(mapper.selectShiftParams(shiftNo));
            }
            return dto;
        } catch (Exception e) {
            log.error("Failed to load shift shiftNo={}", shiftNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArShiftSettingParamDto> getShiftParams(String shiftNo) {
        try {
            return mapper.selectShiftParams(shiftNo);
        } catch (Exception e) {
            log.error("Failed to load shift params shiftNo={}", shiftNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean saveShift(ArShiftSettingSaveRequest request) throws ValidationException {
        if (!languageNameService.isComplete(request.getNames())) {
            throw new ValidationException("names", "Tên đa ngôn ngữ là bắt buộc");
        }
        String shiftNo = request.getShiftNo() == null || request.getShiftNo().trim().isEmpty()
                ? null : request.getShiftNo().trim();
        boolean isNew = shiftNo == null;
        if (isNew && (request.getParams() == null || request.getParams().isEmpty())) {
            // ar.alert.message.viewshift.bancicanshuxinxin: "Vui lòng thêm thông tin thời gian của ca"
            throw new ValidationException("ar.alert.message.viewshift.bancicanshuxinxin", "Chưa có tham số ca");
        }
        request.setShiftId(request.getShiftId().trim());
        request.setOtTimeStart(emptyToNull(request.getOtTimeStart()));
        try {
            if (mapper.countShiftId(request.getShiftId(), shiftNo) > 0) {
                return false;
            }
            if (isNew) {
                shiftNo = languageNameService.nextNo();
                languageNameService.saveLanguageNames(shiftNo, request.getNames());
                mapper.insertShift(shiftNo, request, buildShortName(request, request.getDatatype()));
                for (ArShiftSettingSaveRequest.ParamItem p : request.getParams()) {
                    mapper.insertShiftParam(shiftNo, p);
                }
            } else {
                ArShiftSettingDto current = mapper.selectShiftByNo(shiftNo);
                String datatype = current == null ? null : current.getDatatype();
                languageNameService.saveLanguageNames(shiftNo, request.getNames());
                mapper.updateShift(shiftNo, request, buildShortName(request, datatype));
            }
            return true;
        } catch (Exception e) {
            log.error("Failed to save shift shiftNo={}", shiftNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteShift(String shiftNo) {
        try {
            mapper.deactivateShift(shiftNo);
            mapper.deactivateShiftParams(shiftNo);
        } catch (Exception e) {
            log.error("Failed to delete shift shiftNo={}", shiftNo, e);
            throw e;
        }
    }

    /**
     * SHIFT_SHORTNAME như ShiftSerImp bản cũ: "HHMM-HHMM" (ngày thường) hoặc
     * "HHMM-HHMM休" (tính chất khác); không có tính chất ca thì "0800-1700".
     */
    private static String buildShortName(ArShiftSettingSaveRequest req, String datatype) {
        String from = emptyToNull(req.getWorkFrom());
        String to = emptyToNull(req.getWorkTo());
        String f = from == null || to == null ? "" : from.replace(":", "");
        String t = from == null || to == null ? "" : to.replace(":", "");
        if (datatype == null || datatype.trim().isEmpty()) {
            return "0800-1700";
        }
        return DATATYPE_WEEKDAY.equals(datatype) ? f + "-" + t : f + "-" + t + "休";
    }

    private static String emptyToNull(String value) {
        return value == null || value.trim().isEmpty() ? null : value.trim();
    }
}
