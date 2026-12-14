package com.ait.pa.workManagement.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PaPayStubDto {

    // PA_SUMMARY_HAE fields
    private String payScheduleNo;
    private String payDate;
    private String hrStartDate;
    private String hrEndDate;
    private String arStartDate;
    private String arEndDate;
    private String personId;
    private String empId;
    private String localName;
    private String deptNo;
    private String deptName;
    private String postFamilyNo;
    private String postFamily;
    private String positionNo;
    private String positionName;
    private String postGradeNo;
    private String postGrade;
    private String empTypeCode;
    private String empTypeName;
    private String empOffice;
    private String empOfficeName;
    private String accountNo;
    private Integer dependentCount;

    // Từ PA_EMP_ACCOUNT
    private String bankName;
    private String bankAccountNo;
    private String socialInsuranceNo;

    // Thông tin cá nhân trên phiếu lương - port từ select "getPersonalInfoForEmpSalaryInfo" (sqlViewPaParam.xml) dự án cũ
    private String payDateText;          // PAY_DATE dạng DD-MM-YYYY (tiêu đề phiếu)
    private String postFamilyName;
    private String postGradeName;
    private String nationalityCode;
    private Double realWages;
    private Double probationDays;
    private Double regularDays;
    private Double workScheduleHours;
    private Double probationHours;
    private Double regularHours;
    private Double basicSalary;
    private Double wormenHours;
    private Double longAttendanceMonths;

    // Search params
    private String empSearch;
    private String deptNos;
    private List<String> deptNoList;
    private String empOfficeCond;

    // Dữ liệu phiếu lương (được populate bởi service)
    private List<PaPayStubItemDto> attendanceItems;  // ITEM_TYPE=1
    private List<PaPayStubItemDto> salaryItems;      // ITEM_TYPE=2
    private List<PaPayStubItemDto> deductionItems;   // ITEM_TYPE=3
    private List<PaPayStubItemDto> standardItems;    // ITEM_TYPE=4
    private List<PaPayStubOtherDto> otherItems;

    // Dữ liệu đầy đủ để dựng phiếu lương giống JSP cũ (payStub.jsp / viewPaMonthPersonInfoEssList.jsp)
    private List<PaPayStubItemDto> payStubItems;       // toàn bộ PA_EMP_SALARY_PAGE_DATA theo ORDERNO
    private List<PaPayStubAccountDto> accounts;        // paEmpAccount
    private List<PaPayStubVacDto> vacInfos;            // paEmpVacInfo
    private List<PaPayStubRateDto> insuranceRates;     // getEmpInsuranceRate
    private List<PaPayStubOtherDto> inputItems;        // getPaInputItemListByItemNo (Phúc lợi khác)
}
