package com.ait.hrm.empinfo.service.impl;

import com.ait.hrm.empinfo.dto.HaeCardDto;
import com.ait.hrm.empinfo.dto.HaeCardSearchDto;
import com.ait.hrm.empinfo.mapper.HaeCardMapper;
import com.ait.hrm.empinfo.service.HaeCardService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/**
 * Port từ EmpInfoSerImpl#viewCardInfoList1 dự án cũ: tìm nhân viên rồi lấy thông tin cơ bản
 * + 9 danh sách con cho từng người.
 */
@Service
public class HaeCardServiceImpl implements HaeCardService {

    private static final Logger log = LoggerFactory.getLogger(HaeCardServiceImpl.class);

    @Autowired
    private HaeCardMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<HaeCardDto.Employee> findEmployees(HaeCardSearchDto params) {
        HaeCardSearchDto p = params == null ? new HaeCardSearchDto() : params;
        log.info("findEmployees keyword={}, deptNos={}, sonFlag={}, empOffices={}, gradeNos={}, empTypeCodes={}",
                p.getKeyword(), p.getDeptNos(), p.getSonFlag(), p.getEmpOffices(), p.getGradeNos(), p.getEmpTypeCodes());
        try {
            return mapper.selectEmployees(p);
        } catch (Exception e) {
            log.error("Failed to search HAE card employees", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<HaeCardDto> buildCards(List<HaeCardDto.Employee> employees) {
        List<HaeCardDto> cards = new ArrayList<>();
        if (employees == null || employees.isEmpty()) {
            return cards;
        }
        log.info("buildCards count={}", employees.size());
        try {
            for (HaeCardDto.Employee employee : employees) {
                HaeCardSearchDto p = new HaeCardSearchDto();
                p.setPersonId(employee.getPersonId());
                HaeCardDto card = new HaeCardDto();
                card.setBase(mapper.selectBase(p));
                if (card.getBase() == null) {
                    continue;
                }
                card.setEducations(mapper.selectEducations(p));
                card.setWorkExperiences(mapper.selectWorkExperiences(p));
                card.setFamilies(mapper.selectFamilies(p));
                card.setEvaluations(mapper.selectEvaluations(p));
                card.setCertifications(mapper.selectCertifications(p));
                card.setTrainings(mapper.selectTrainings(p));
                card.setRewards(mapper.selectRewards(p));
                card.setDisciplines(mapper.selectDisciplines(p));
                card.setAppointments(mapper.selectAppointments(p));
                cards.add(card);
            }
            return cards;
        } catch (Exception e) {
            log.error("Failed to build HAE cards", e);
            throw e;
        }
    }
}
