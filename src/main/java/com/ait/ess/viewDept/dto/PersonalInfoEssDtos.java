package com.ait.ess.viewDept.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * Các DTO của trang Hồ sơ tổng hợp (viewPersonalInfoEss) - port từ viewDeptPerCtroller#getPersonalInfo
 * + viewPersonalInfoEss.jsp dự án cũ. Gom vào 1 file (static nested class) vì chỉ dùng cho đúng 1 màn hình;
 * resultMap trong PersonalInfoEssMapper.xml tham chiếu bằng tên dạng {@code PersonalInfoEssDtos$Xxx}.
 */
public final class PersonalInfoEssDtos {

    private PersonalInfoEssDtos() {
    }

    /** Toàn bộ dữ liệu trang (giống model mà controller cũ đẩy ra JSP). */
    @Data
    public static class Detail {
        /** true = người đăng nhập là HR nên được sửa (chỉ trang HRM gán, trang ESS luôn false). */
        private boolean canEdit;
        private BasicInfo personInfo;
        private List<MenuTab> menuList = new ArrayList<>();
        private List<Emergency> emergencyList = new ArrayList<>();
        private List<Address> addressList = new ArrayList<>();
        private List<Family> familyList = new ArrayList<>();
        private List<StartPoint> startPointList = new ArrayList<>();
        private List<Contract> contractList = new ArrayList<>();
        private List<Experience> experienceList = new ArrayList<>();
        private List<Education> educationList = new ArrayList<>();
        private List<Qualification> qualificationList = new ArrayList<>();
        private List<Language> languageList = new ArrayList<>();
        private List<Train> trainList = new ArrayList<>();
        private List<Reward> rewardList = new ArrayList<>();
        private List<Punishment> punishmentList = new ArrayList<>();
        private List<EvsResult> evsList = new ArrayList<>();
        private List<SpecialMatter> specialMatterList = new ArrayList<>();
        private List<Passport> passportList = new ArrayList<>();
    }

    /** Thông tin cơ bản + thông tin cá nhân (getPersonalInfoByPidNew + getfinaEdu). */
    @Data
    public static class BasicInfo {
        private String personId;
        private String empId;
        private String localName;
        private String englishName;
        private String deptName;
        private String postGradeName;
        private String mainBusinessName;
        private String positionName;
        private String costCenterName;
        private String payStepName;
        private String empTypeName;
        private String headDepartment;
        private String dateStarted;
        private String empOfficeName;
        private String experience;
        private String workTime;
        private String workTimeMonth;
        private String photoPath;
        private String idcardNo;
        private String idcardStartDate;
        private String issuingAuthority;
        private String regPlace;
        private String dob;
        private String age;
        private String ageMonth;
        private String origin;
        private String sexName;
        private String institutionName;
        private String degreeName;
        private String nationalityName;
        private String nationName;
        private String cellphone;
        private String emailSecond;
        private String maritalStatusName;
        private String weddingDate;
        private String existSingleName;
        private String singId;
        private String officePhone;
        private String email;
        private String homePhone;
        private String height;
        private String weight;
        private String residentialDistinctionName;
        // 3 cột chỉ trang HRM /hrm/empinfo/viewPersonalInfo hiển thị (getPersonalInfoByPidNew - hrm/sqlEmpInfo.xml).
        private String taxCode;
        private String workShiftName;
        private String workAsName;
        /** Ngày thăng chức tiêu chuẩn (HR_EMPLOYEE.PROMOTION_DAY - VARCHAR2 DD/MM/YYYY). */
        private String promotionDay;
        /** Ngân hàng (tên mã PA_EMP_ACCOUNT.ACCOUNT_TYPE). */
        private String bankName;
        /** Tài khoản ngân hàng (PA_EMP_ACCOUNT.ACCOUNT_NO). */
        private String bankAccountNo;
        /** Chi nhánh ngân hàng (PA_EMP_ACCOUNT.ACCOUNT_NAME). */
        private String bankBranch;
    }

    /** Tab (menu cấp 3 dưới SY_MENU 2539). */
    @Data
    public static class MenuTab {
        private String menuNo;
        private String menuCode;
        private String menuName;
    }

    @Data
    public static class Emergency {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String emerTypeName;
        private String emerName;
        private String emerPhone;
        private String emerPhoneSecond;
        private String emerEmail;
        private String mainLiaisonOffice;
        private String emerAddress;
    }

    @Data
    public static class Address {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String addressTypeName;
        private String effectiveStartDate;
        private String addressContent;
    }

    @Data
    public static class Family {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String famTypeName;
        private String famName;
        private String famBorndate;
        private String famPhone;
        private String famEmail;
        private String famCompanyName;
        private String famEducationName;
        private String famAddress;
    }

    @Data
    public static class StartPoint {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String startDate;
        private String transCodeName;
        private String transResourceName;
        private String deptName;
        private String postGradeName;
        private String mainBusinessName;
        private String empOfficeName;
        private String empTypeName;
        private String headDepartmentName;
        private String positionName;
        private String costCenterName;
        /** Mã chi phí (ID) - chỉ trang HRM hiển thị. */
        private String costCenter;
        private String remark;
    }

    @Data
    public static class Contract {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String contractTypeName;
        private String totalPeriod;
        private String startContractDate;
        private String endContractDate;
    }

    @Data
    public static class Experience {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String cpnyName;
        private String startDate;
        private String endDate;
        private String deptName;
        private String payYear;
        private String resignReason;
        private String remark;
    }

    @Data
    public static class Education {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String institutionName;
        private String degreeName;
        private String subject;
        private String startDate;
        private String endDate;
    }

    @Data
    public static class Qualification {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String qualName;
        private String qualLevel;
        private String dateObtained;
        private String validityDate;
        private String qualCardNo;
        private String qualInstitute;
    }

    @Data
    public static class Language {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String languageType;
        private String combinedName;
        private String listenName;
        private String sayName;
        private String readName;
        private String writeName;
    }

    @Data
    public static class Train {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String trainAddress;
        private String trainDiffName;
        private String courseName;
        private String trainFormName;
        private String impleStartDate;
        private String impleEndDate;
        private String evaResult;
        /** Người/ngày cập nhật - chỉ trang HRM hiển thị. */
        private String updateById;
        private String updateByName;
        private String updateDate;
    }

    @Data
    public static class Reward {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String rewardTypeName;
        private String rewardDate;
        private String rewardCnpy;
        private String reward;
    }

    @Data
    public static class Punishment {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String punishDate;
        private String punishCodeName;
        private String releaseDate;
        private String punishDepartment;
        private String paycutStartDate;
        private String paycutEndDate;
    }

    /** Kết quả đánh giá theo năm (viewEvsResultPerson): EVS_MONTH1..12 + EVS_MONTH13 (năng lực). */
    @Data
    public static class EvsResult {
        private String evsYear;
        private String evsMonth1;
        private String evsMonth2;
        private String evsMonth3;
        private String evsMonth4;
        private String evsMonth5;
        private String evsMonth6;
        private String evsMonth7;
        private String evsMonth8;
        private String evsMonth9;
        private String evsMonth10;
        private String evsMonth11;
        private String evsMonth12;
        private String evsMonth13;
        /** Thành tích (EVS_MONTH 14015057) - chỉ trang HRM hiển thị. */
        private String evsMonth14;
    }

    @Data
    public static class SpecialMatter {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String registrationDate;
        private String inforDisName;
        private String generationTitle;
        private String updatedBy;
        private String updatedIp;
        private String updateDate;
    }

    @Data
    public static class Passport {
        /** Khóa bản ghi để mở modal Sửa (trang HRM). */
        private String recordNo;
        private String relationName;
        private String relation;
        private String certificateTypeName;
        private String certificateNum;
        private String certificateDate;
        private String officeName;
        private String remark;
    }
}
