package com.ait.ar.attendanceSettings.service.impl;

import com.ait.ar.attendanceSettings.dto.ArItemDto;
import com.ait.ar.attendanceSettings.dto.ArItemSaveRequest;
import com.ait.ar.attendanceSettings.mapper.ArItemMapper;
import com.ait.ar.attendanceSettings.service.ArItemService;
import com.ait.exception.ValidationException;
import com.ait.sy.sys.service.SyLanguageNameService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ArItemServiceImpl implements ArItemService {

    private static final Logger log = LoggerFactory.getLogger(ArItemServiceImpl.class);

    @Autowired
    private ArItemMapper mapper;

    @Autowired
    private SyLanguageNameService languageNameService;

    @Override
    @Transactional(readOnly = true)
    public List<ArItemDto> getItemList(String itemName) {
        try {
            return mapper.selectItemList(itemName == null ? null : itemName.trim());
        } catch (Exception e) {
            log.error("Failed to load item list itemName={}", itemName, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ArItemDto getItem(String itemNo) {
        try {
            ArItemDto dto = mapper.selectItemByNo(itemNo);
            if (dto != null) {
                dto.setNames(languageNameService.getLanguageNames(itemNo));
            }
            return dto;
        } catch (Exception e) {
            log.error("Failed to load item itemNo={}", itemNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean saveItem(ArItemSaveRequest request) throws ValidationException {
        if (!languageNameService.isComplete(request.getNames())) {
            throw new ValidationException("names", "Tên đa ngôn ngữ là bắt buộc");
        }
        request.setItemId(request.getItemId().trim());
        String itemNo = request.getItemNo() == null || request.getItemNo().trim().isEmpty()
                ? null : request.getItemNo().trim();
        try {
            if (mapper.countItemId(request.getItemId(), itemNo) > 0) {
                return false;
            }
            if (itemNo == null) {
                itemNo = languageNameService.nextNo();
                languageNameService.saveLanguageNames(itemNo, request.getNames());
                mapper.insertItem(itemNo, request);
            } else {
                languageNameService.saveLanguageNames(itemNo, request.getNames());
                mapper.updateItem(itemNo, request);
            }
            return true;
        } catch (Exception e) {
            log.error("Failed to save item itemNo={}", itemNo, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean deleteItem(String itemNo) {
        try {
            if (mapper.countParamByItemNo(itemNo) > 0) {
                return false;
            }
            languageNameService.deleteLanguageNames(itemNo);
            mapper.deleteItem(itemNo);
            return true;
        } catch (Exception e) {
            log.error("Failed to delete item itemNo={}", itemNo, e);
            throw e;
        }
    }
}
