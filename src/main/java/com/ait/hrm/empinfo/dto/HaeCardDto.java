package com.ait.hrm.empinfo.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * Một Thẻ nhân sự HAE (HR CARD) - port từ EmpInfoSerImpl#viewCardInfoList1 dự án cũ
 * (viewBaseInfoList + 9 danh sách con). Nội dung thẻ dùng tên tiếng Anh như bản cũ.
 */
@Data
public class HaeCardDto {
    private Base base;
    private List<Education> educations = new ArrayList<>();
    private List<WorkExperience> workExperiences = new ArrayList<>();
    private List<Family> families = new ArrayList<>();
    private List<Evaluation> evaluations = new ArrayList<>();
    private List<Certification> certifications = new ArrayList<>();
    private List<Training> trainings = new ArrayList<>();
    private List<Reward> rewards = new ArrayList<>();
    private List<Discipline> disciplines = new ArrayList<>();
    private List<Appointment> appointments = new ArrayList<>();

    /** Nhân viên thỏa điều kiện tìm kiếm (viewCardInfoList1). */
    @Data
    public static class Employee {
        private String personId;
        private String empId;
        private String localName;
        private String deptName;
        private String postGradeName;
        private String statusName;
    }

    /** Thông tin cơ bản (viewBaseInfoList). */
    @Data
    public static class Base {
        private String personId;
        private String empId;
        private String localName;
        private String deptName;
        private String team;
        private String postGradeName;
        private String mainBusiness;
        private String dateStarted;
        private String dateLeft;
        private String promotionDay;
        private String photoPath;
        private String nationalityName;
        private String dob;
        private String height;
        private String weight;
        private String cellphone;
        private String maritalStatus;
        private String degreeName;
        private String currentAddress;
    }

    @Data
    public static class Education {
        private String startDate;
        private String endDate;
        private String institutionName;
        private String degreeName;
        private String subject;
    }

    @Data
    public static class WorkExperience {
        private String startDate;
        private String endDate;
        private String cpnyName;
        private String duty;
        private String position;
    }

    @Data
    public static class Family {
        private String famTypeName;
        private String famName;
        private String age;
        private String famCompanyName;
        private String occupation;
    }

    @Data
    public static class Evaluation {
        private String evsYear;
        private String firstHalf;
        private String secondHalf;
        private String ability;
    }

    @Data
    public static class Certification {
        private String qualName;
        private String qualLevel;
        private String dateObtained;
        private String validityDate;
        private String qualInstitute;
    }

    @Data
    public static class Training {
        private String startDate;
        private String endDate;
        private String courseName;
        private String evaResult;
    }

    @Data
    public static class Reward {
        private String rewardDate;
        private String rewardType;
        private String remarks;
    }

    @Data
    public static class Discipline {
        private String period;
        private String punishName;
        private String punishReason;
    }

    @Data
    public static class Appointment {
        private String startDate;
        private String transReason;
        private String deptName;
        private String postGradeName;
        private String payStepName;
    }
}
