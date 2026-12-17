package com.ait.hrm.home.service.impl;

import com.ait.hrm.home.dto.HrmHomeAnalyticsDto;
import com.ait.hrm.home.dto.HrmHomeEmpStatDto;
import com.ait.hrm.home.dto.HrmHomeKpiDto;
import com.ait.hrm.home.dto.HrmHomePersonDto;
import com.ait.hrm.home.dto.HrmHomeSummaryDto;
import com.ait.hrm.home.mapper.HrmHomeMapper;
import com.ait.hrm.home.service.HrmHomeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Port từ LoginCtroller#loginHome + AuthorityUtil#isXxxUser dự án cũ. Mã role group lấy từ
 * authority.properties cũ (có thể ghi đè trong application.properties, nhiều mã cách nhau dấu phẩy).
 */
@Service
public class HrmHomeServiceImpl implements HrmHomeService {

    private static final Logger log = LoggerFactory.getLogger(HrmHomeServiceImpl.class);

    private static final List<String> STAT_TYPES = Arrays.asList("TOTAL", "INCUMBENCY", "QUIT", "NEW");
    private static final Set<String> STAT_FLAGS = new HashSet<>(Arrays.asList("lastYear", "lastMonth", "currMonth"));

    @Autowired
    private HrmHomeMapper mapper;

    @Value("${authority.super.user:00001}")
    private String superUserRoles;
    @Value("${authority.super.hr.user:14014354}")
    private String superHrUserRoles;
    @Value("${authority.profile.user:90000420}")
    private String hrUserRoles;
    @Value("${authority.organization.user:00030}")
    private String orgUserRoles;
    @Value("${authority.ar.user:14014425}")
    private String arUserRoles;
    @Value("${authority.wage.user:00032}")
    private String wageUserRoles;
    @Value("${authority.baoxian.user:00037}")
    private String baoXianUserRoles;
    @Value("${authority.recruit.user:00031}")
    private String recruitUserRoles;
    @Value("${authority.evs.user:90000424}")
    private String evsUserRoles;
    @Value("${authority.training.user:90000423}")
    private String traUserRoles;
    @Value("${authority.information.user:90000437}")
    private String informationUserRoles;
    @Value("${authority.ga.view.user:90000446}")
    private String gaViewUserRoles;

    @Override
    @Transactional(readOnly = true)
    public HrmHomeSummaryDto getSummary() {
        log.debug("Lấy dữ liệu trang chủ HRM");
        try {
            HrmHomeSummaryDto dto = new HrmHomeSummaryDto();

            List<String> roleIds = mapper.selectRoleGroupIds();
            Set<String> roles = roleIds == null ? new HashSet<>() : new HashSet<>(roleIds);
            dto.setSuperUser(hasAnyRole(roles, superUserRoles));
            dto.setSuperHrUser(hasAnyRole(roles, superHrUserRoles));
            dto.setHrUser(hasAnyRole(roles, hrUserRoles));
            dto.setOrgUser(hasAnyRole(roles, orgUserRoles));
            dto.setArUser(hasAnyRole(roles, arUserRoles));
            dto.setWageUser(hasAnyRole(roles, wageUserRoles));
            dto.setBaoXianUser(hasAnyRole(roles, baoXianUserRoles));
            dto.setRecruitUser(hasAnyRole(roles, recruitUserRoles));
            dto.setEvsUser(hasAnyRole(roles, evsUserRoles));
            dto.setTraUser(hasAnyRole(roles, traUserRoles));
            dto.setInformationUser(hasAnyRole(roles, informationUserRoles));
            dto.setGaViewUser(hasAnyRole(roles, gaViewUserRoles));

            for (String type : STAT_TYPES) {
                dto.getEmpStats().add(new HrmHomeEmpStatDto(type,
                        mapper.countEmp(type, "lastYear"),
                        mapper.countEmp(type, "lastMonth"),
                        mapper.countEmp(type, "currMonth")));
            }

            // Giống main_hub.jsp: khối cảnh báo chỉ hiển thị cho super / super HR / HR user.
            if (dto.isSuperUser() || dto.isSuperHrUser() || dto.isHrUser()) {
                dto.setNotExistsContractCnt(mapper.countNotExistsContract());
                dto.setExpiringContractCnt(mapper.countExpiringContract());
                dto.setPhotoMissingCnt(mapper.countPhotoMissing());
                dto.setBecomeRegularCnt(mapper.countBecomeRegular());
                dto.setFamilyCnt(mapper.countFamily());
            }
            return dto;
        } catch (Exception e) {
            log.error("Lỗi khi lấy dữ liệu trang chủ HRM", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isCurrentUserHr() {
        try {
            List<String> roleIds = mapper.selectRoleGroupIds();
            Set<String> roles = roleIds == null ? new HashSet<>() : new HashSet<>(roleIds);
            return hasAnyRole(roles, superUserRoles) || hasAnyRole(roles, superHrUserRoles) || hasAnyRole(roles, hrUserRoles);
        } catch (Exception e) {
            log.error("Lỗi khi kiểm tra quyền HR của người đăng nhập", e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<HrmHomePersonDto> getPersonList(String type, String flag) {
        log.debug("Lấy danh sách nhân viên trang chủ HRM: type={}, flag={}", type, flag);
        if (!STAT_TYPES.contains(type) || !STAT_FLAGS.contains(flag)) {
            throw new IllegalArgumentException("Tham số type/flag không hợp lệ: " + type + "/" + flag);
        }
        try {
            return mapper.selectPersonList(type, flag);
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách nhân viên trang chủ HRM: type={}, flag={}", type, flag, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public HrmHomeAnalyticsDto getAnalytics() {
        log.debug("Lấy dữ liệu phân tích dashboard HRM");
        try {
            HrmHomeAnalyticsDto dto = new HrmHomeAnalyticsDto();
            HrmHomeKpiDto kpi = mapper.selectKpi();
            if (kpi != null) {
                dto.setKpi(kpi);
            }
            dto.setDeptHeadcount(nullSafe(mapper.selectDeptHeadcount()));
            dto.setGender(nullSafe(mapper.selectGender()));
            dto.setAgeGroups(nullSafe(mapper.selectAgeGroups()));
            dto.setSeniorityGroups(nullSafe(mapper.selectSeniorityGroups()));
            dto.setEmpTypes(nullSafe(mapper.selectEmpTypes()));
            dto.setOtMonthly(nullSafe(mapper.selectOtMonthly()));
            return dto;
        } catch (Exception e) {
            log.error("Lỗi khi lấy dữ liệu phân tích dashboard HRM", e);
            throw e;
        }
    }

    private static <T> List<T> nullSafe(List<T> list) {
        return list == null ? new java.util.ArrayList<>() : list;
    }

    /** Tương đương AuthorityUtil#isAuthority cũ: cấu hình có thể chứa nhiều mã, cách nhau dấu phẩy. */
    private boolean hasAnyRole(Set<String> roles, String configured) {
        if (configured == null || configured.trim().isEmpty()) {
            return false;
        }
        for (String roleId : configured.split(",")) {
            if (roles.contains(roleId.trim())) {
                return true;
            }
        }
        return false;
    }
}
