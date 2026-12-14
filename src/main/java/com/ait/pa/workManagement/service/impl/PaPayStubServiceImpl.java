package com.ait.pa.workManagement.service.impl;

import com.ait.exception.BusinessException;
import com.ait.pa.workManagement.dto.PaPayStubDto;
import com.ait.pa.workManagement.dto.PaPayStubItemDto;
import com.ait.pa.workManagement.dto.PaPayStubScheduleDto;
import com.ait.pa.workManagement.mapper.PaPayStubMapper;
import com.ait.pa.workManagement.service.PaPayStubService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Phiếu lương - dùng chung cho màn hình quản lý (/pa/workManagement/payStub)
 * và màn hình ESS (/pa/salary/viewPaMonthPersonInfoEssList).
 * Port từ viewPaParamSerImp#getPayrollPersonList / viewPaMonthPersonInfoEssList dự án cũ.
 */
@Service
public class PaPayStubServiceImpl implements PaPayStubService {

    private static final Logger log = LoggerFactory.getLogger(PaPayStubServiceImpl.class);

    /** Mã lỗi / message key khi nhân viên xem kỳ lương chưa mở. */
    public static final String MSG_NOT_OPEN = "liang.pa.salary.title.salary_NotDispark";

    @Autowired
    private PaPayStubMapper mapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public List<PaPayStubDto> loadPayStubs(PaPayStubDto params, String lang) {
        log.info("Bắt đầu tải phiếu lương payScheduleNo={}, empSearch={}, deptNos={}, empOfficeCond={}",
                params.getPayScheduleNo(), params.getEmpSearch(), params.getDeptNos(), params.getEmpOfficeCond());
        try {
            applyDeptNoList(params);
            List<PaPayStubDto> employees = mapper.selectEmployeeList(params);
            log.info("Tìm được {} nhân viên cho payScheduleNo={}", employees.size(), params.getPayScheduleNo());
            for (PaPayStubDto emp : employees) {
                fillPayStub(emp, lang);
            }
            log.info("Hoàn tất tải phiếu lương cho {} nhân viên", employees.size());
            return employees;
        } catch (Exception e) {
            log.error("Lỗi khi tải phiếu lương payScheduleNo={}: {}", params.getPayScheduleNo(), e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaPayStubDto> getEmployeeList(PaPayStubDto params) {
        try {
            applyDeptNoList(params);
            return mapper.selectEmployeeList(params);
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách nhân viên payScheduleNo={}: {}", params.getPayScheduleNo(), e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public List<PaPayStubDto> loadSelfPayStub(PaPayStubDto params, String lang) throws BusinessException {
        log.info("Bắt đầu tải phiếu lương cá nhân payScheduleNo={}", params.getPayScheduleNo());
        try {
            // Giống getSalaryDispark() ở JSP cũ: chỉ cho xem kỳ lương đã mở - kiểm tra lại phía server.
            boolean opened = mapper.selectSelfScheduleList().stream()
                    .anyMatch(s -> params.getPayScheduleNo().equals(s.getPayScheduleNo()) && "1".equals(s.getPaOpenFlag()));
            if (!opened) {
                log.warn("Kỳ lương payScheduleNo={} chưa mở cho nhân viên đang đăng nhập", params.getPayScheduleNo());
                throw new BusinessException(MSG_NOT_OPEN, "Tiền lương chưa mở");
            }

            List<PaPayStubDto> employees = mapper.selectSelfEmployee(params);
            log.info("Tìm được {} bản ghi cho nhân viên đăng nhập payScheduleNo={}", employees.size(), params.getPayScheduleNo());
            for (PaPayStubDto emp : employees) {
                fillPayStub(emp, lang);
            }
            log.info("Hoàn tất tải phiếu lương cá nhân payScheduleNo={}", params.getPayScheduleNo());
            return employees;
        } catch (Exception e) {
            log.error("Lỗi khi tải phiếu lương cá nhân payScheduleNo={}: {}", params.getPayScheduleNo(), e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaPayStubScheduleDto> getSelfScheduleList() {
        try {
            List<PaPayStubScheduleDto> list = mapper.selectSelfScheduleList();
            log.info("Tìm được {} kỳ lương cho nhân viên đang đăng nhập", list.size());
            return list;
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách kỳ lương của nhân viên đang đăng nhập: {}", e.getMessage(), e);
            throw e;
        }
    }

    private void applyDeptNoList(PaPayStubDto params) {
        if (StringUtils.hasText(params.getDeptNos())) {
            List<String> deptNoList = Arrays.stream(params.getDeptNos().split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .collect(Collectors.toList());
            params.setDeptNoList(deptNoList);
        }
    }

    /**
     * Gọi package sinh dữ liệu phiếu lương rồi nạp toàn bộ dữ liệu cần để dựng phiếu
     * (tương ứng các key payStubList, paEmpAccount, paEmpVacInfo, insuranceRateList,
     * paInputItemList trong getPayrollPersonList dự án cũ).
     */
    private void fillPayStub(PaPayStubDto emp, String lang) {
        String personId      = emp.getPersonId();
        String payScheduleNo = emp.getPayScheduleNo();
        try {
            mapper.callSalaryPagePackage(payScheduleNo, personId);
            log.debug("Đã gọi package PA_FOR_EMP_SALARY_PAGE_P cho personId={}", personId);
        } catch (Exception e) {
            log.error("Lỗi khi gọi package PA_FOR_EMP_SALARY_PAGE_P personId={}: {}", personId, e.getMessage(), e);
            throw e;
        }

        List<PaPayStubItemDto> allItems = mapper.selectSalaryPageItems(personId, lang);
        emp.setPayStubItems(allItems);
        emp.setAttendanceItems(filterType(allItems, 1));
        emp.setSalaryItems(filterType(allItems, 2));
        emp.setDeductionItems(filterType(allItems, 3));
        emp.setStandardItems(filterType(allItems, 4));
        emp.setOtherItems(mapper.selectOtherItems(payScheduleNo, personId));

        emp.setAccounts(mapper.selectAccounts(personId));
        emp.setVacInfos(mapper.selectVacInfos(payScheduleNo, personId));
        emp.setInsuranceRates(mapper.selectInsuranceRates(payScheduleNo, personId));
        emp.setInputItems(mapper.selectInputItems(payScheduleNo, personId));

        log.debug("Đã tải phiếu lương personId={}: items={}, accounts={}, vac={}, rates={}, inputItems={}",
                personId, allItems.size(), emp.getAccounts().size(), emp.getVacInfos().size(),
                emp.getInsuranceRates().size(), emp.getInputItems().size());
    }

    private static List<PaPayStubItemDto> filterType(List<PaPayStubItemDto> items, int type) {
        return items.stream()
                .filter(i -> Integer.valueOf(type).equals(i.getItemType()))
                .collect(Collectors.toList());
    }
}
