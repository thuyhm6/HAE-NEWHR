package com.ait.sy.sys.service.impl;

import com.ait.sy.sys.dto.SyLanguageNameDto;
import com.ait.sy.sys.mapper.SyGlobalNameMapper;
import com.ait.sy.sys.mapper.SyLanguageNameMapper;
import com.ait.sy.sys.model.SyGlobalName;
import com.ait.sy.sys.service.SyLanguageNameService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class SyLanguageNameServiceImpl implements SyLanguageNameService {

    private static final Logger log = LoggerFactory.getLogger(SyLanguageNameServiceImpl.class);

    @Autowired
    private SyLanguageNameMapper languageNameMapper;

    @Autowired
    private SyGlobalNameMapper globalNameMapper;

    @Override
    @Transactional(readOnly = true)
    public List<SyLanguageNameDto> getLanguageNames(String no) {
        try {
            String key = no == null || no.trim().isEmpty() ? null : no.trim();
            return languageNameMapper.selectLanguageNames(key);
        } catch (Exception e) {
            log.error("Failed to load language names no={}", no, e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void saveLanguageNames(String no, List<SyLanguageNameDto> names) {
        if (no == null || names == null) {
            return;
        }
        try {
            for (SyLanguageNameDto item : names) {
                if (item == null || item.getLanguage() == null || item.getLanguage().trim().isEmpty()) {
                    continue;
                }
                String content = item.getContent() == null ? "" : item.getContent().trim();
                SyGlobalName existing = globalNameMapper.findByNoAndLanguage(no, item.getLanguage());
                if (existing != null) {
                    existing.setContent(content);
                    existing.setActivity("1");
                    if (existing.getOrderNo() == null) {
                        existing.setOrderNo(0);
                    }
                    globalNameMapper.update(existing);
                } else {
                    SyGlobalName gn = new SyGlobalName();
                    gn.setNo(no);
                    gn.setLanguage(item.getLanguage());
                    gn.setContent(content);
                    gn.setActivity("1");
                    gn.setOrderNo(0);
                    globalNameMapper.insert(gn);
                }
            }
        } catch (Exception e) {
            log.error("Failed to save language names no={}", no, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isComplete(List<SyLanguageNameDto> names) {
        List<SyLanguageNameDto> active = getLanguageNames(null);
        Set<String> filled = new HashSet<>();
        for (SyLanguageNameDto item : names == null ? Collections.<SyLanguageNameDto>emptyList() : names) {
            if (item != null && item.getLanguage() != null && item.getContent() != null
                    && !item.getContent().trim().isEmpty()) {
                filled.add(item.getLanguage());
            }
        }
        for (SyLanguageNameDto lang : active) {
            if (!filled.contains(lang.getLanguage())) {
                return false;
            }
        }
        return true;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteLanguageNames(String no) {
        try {
            if (no != null && !no.trim().isEmpty()) {
                globalNameMapper.deleteByNo(no);
            }
        } catch (Exception e) {
            log.error("Failed to delete language names no={}", no, e);
            throw e;
        }
    }

    @Override
    public String nextNo() {
        return globalNameMapper.getNextNoSeq();
    }
}
