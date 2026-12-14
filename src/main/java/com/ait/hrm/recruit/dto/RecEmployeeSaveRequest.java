package com.ait.hrm.recruit.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

import lombok.Data;

/**
 * Lưu hồ sơ ứng viên - form addSingleRecPageHub.jsp (nhánh HAE) bản cũ.
 * recEmployeeNo rỗng = thêm mới, ngược lại = cập nhật.
 * Ngày nhận dạng dd/MM/yyyy (finalGradDate dạng MM/yyyy).
 */
@Data
public class RecEmployeeSaveRequest {
    private String recEmployeeNo;

    @NotBlank
    @Size(max = 200)
    private String empName;

    @NotBlank
    @Size(max = 50)
    private String empTelphone;

    @Size(max = 50)
    private String certNumber;
    private String idcardStartDate;
    @Size(max = 200)
    private String idcardAddress;
    private String empBirthday;
    @Size(max = 500)
    private String empAddress;
    private String sexCode;
    private String nationalityCode;
    private String maritalStatusCode;
    @Size(max = 200)
    private String finalSchool;
    private String finalEduCode;
    @Size(max = 200)
    private String subject;
    private String finalGradDate;
    private String graduationAchievement;
    @Size(max = 50)
    private String averageScore;
    private String languageAbility;
    @Size(max = 200)
    private String workDuty;
    private String interviewPeriod;
    @Size(max = 2000)
    private String oldCompany;
    /** Kinh nghiệm (năm) - chỉ có khi import Excel (form HAE không có ô này, khi sửa không ghi đè). */
    @Size(max = 20)
    private String workExperience;

    /** File CV đã upload (FILE_PATH / FILE_NAME) - rỗng = không có file. */
    private String filePath;
    private String fileName;

    // Dùng nội bộ: ngày đã đổi sang yyyy/MM/dd + người tạo/sửa (personId).
    private String empBirthdayDb;
    private String idcardStartDateDb;
    private String interviewPeriodDb;
}
