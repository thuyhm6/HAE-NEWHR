package com.ait.ar.attendanceSettings.service.impl;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ait.ar.attendanceSettings.dto.ArStaItemDto;
import com.ait.ar.attendanceSettings.dto.ArStaItemSaveRequest;
import com.ait.ar.attendanceSettings.mapper.ArStaItemMapper;
import com.ait.ar.attendanceSettings.service.ArStaItemService;
import com.ait.exception.ValidationException;
import com.ait.sy.sys.service.SyLanguageNameService;

/** Port từ SummaryItemSerImp (getSummaryItemList/add/update/deleteSummaryItemInfo) dự án cũ. */
@Service
public class ArStaItemServiceImpl implements ArStaItemService {

    private static final Logger log = LoggerFactory.getLogger(ArStaItemServiceImpl.class);

    @Autowired
    private ArStaItemMapper mapper;

    @Autowired
    private SyLanguageNameService languageNameService;

    @Override
    @Transactional(readOnly = true)
    public List<ArStaItemDto> getItemList(String itemName) {
        try {
            return mapper.selectItemList(itemName == null ? null : itemName.trim());
        } catch (Exception e) {
            log.error("Failed to load summary item list itemName={}", itemName, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ArStaItemDto getItem(String itemNo) {
        try {
            ArStaItemDto dto = mapper.selectItemByNo(itemNo);
            if (dto != null) {
                dto.setNames(languageNameService.getLanguageNames(itemNo));
            }
            return dto;
        } catch (Exception e) {
            log.error("Failed to load summary item itemNo={}", itemNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean saveItem(ArStaItemSaveRequest request) throws ValidationException {
        if (!languageNameService.isComplete(request.getNames())) {
            throw new ValidationException("names", "Tên đa ngôn ngữ là bắt buộc");
        }
        String staItemId = request.getStaItemId().trim();
        String itemNo = request.getItemNo() == null || request.getItemNo().trim().isEmpty()
                ? null : request.getItemNo().trim();
        log.info("Save summary item itemNo={} staItemId={}", itemNo, staItemId);
        try {
            if (mapper.countStaItemId(staItemId, itemNo) > 0) {
                return false;
            }
            if (itemNo == null) {
                itemNo = languageNameService.nextNo();
                languageNameService.saveLanguageNames(itemNo, request.getNames());
                mapper.insertItem(itemNo, staItemId);
            } else {
                languageNameService.saveLanguageNames(itemNo, request.getNames());
                mapper.updateItem(itemNo, staItemId);
            }
            return true;
        } catch (Exception e) {
            log.error("Failed to save summary item itemNo={}", itemNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean deleteItem(String itemNo) {
        log.info("Delete summary item itemNo={}", itemNo);
        try {
            if (mapper.countParamByItemNo(itemNo) > 0) {
                return false;
            }
            mapper.deactivateItem(itemNo);
            return true;
        } catch (Exception e) {
            log.error("Failed to delete summary item itemNo={}", itemNo, e);
            throw e;
        }
    }
}
