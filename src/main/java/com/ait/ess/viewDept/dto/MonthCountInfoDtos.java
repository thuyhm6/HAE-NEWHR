package com.ait.ess.viewDept.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * Các DTO của trang Thống kê vào làm / nghỉ việc theo tháng (/ess/viewDept/monthCountInfoList).
 * Gộp 2 trang cũ monthCountInfoList.jsp (tuyển mới theo tháng) + monthResignCountInfoList.jsp
 * (nghỉ việc theo tháng). Gom vào 1 file (static nested class) vì chỉ dùng cho đúng 1 màn hình;
 * resultMap trong MonthCountInfoMapper.xml tham chiếu bằng tên dạng {@code MonthCountInfoDtos$Xxx}.
 */
public final class MonthCountInfoDtos {

    private MonthCountInfoDtos() {
    }

    /** Loại số liệu khi xem chi tiết danh sách nhân viên. */
    public static final String TYPE_JOIN = "JOIN";
    public static final String TYPE_LEAVE = "LEAVE";
    public static final String TYPE_HEAD = "HEAD";

    /** Tham số lọc (bind từ query string). */
    @Data
    public static class Filter {
        /** Năm thống kê dạng yyyy (bắt buộc). */
        private String year;
        /** Danh sách mã phòng ban, phân tách bằng dấu phẩy. */
        private String deptNos;
        /** Danh sách loại nhân viên (SY_CODE 13864), phân tách bằng dấu phẩy. */
        private String empTypeCodes;

        // Chỉ dùng cho API danh sách chi tiết
        /** JOIN | LEAVE | HEAD (nhân sự cuối tháng). */
        private String type;
        /** Tháng 1..12; null = cả năm (không áp dụng cho HEAD). */
        private Integer month;
        /** Lọc đúng 1 phòng ban (khi bấm ô trong bảng phòng ban × tháng). */
        private String deptNo;

        /**
         * true = HR xem toàn công ty (/hrm/approve/hrCountInfoList), bỏ điều kiện phân quyền phòng ban.
         * Luôn do controller set (ESS = false, HR = true), không tin giá trị client gửi lên.
         */
        private boolean allCompany;
    }

    /** Năm hợp lệ dạng yyyy. */
    public static boolean isValidYear(String year) {
        return year != null && year.matches("(19|20)\\d{2}");
    }

    /** Kiểm tra type/month của API danh sách chi tiết. */
    public static boolean isValidEmpQuery(Filter filter) {
        String type = filter.getType();
        Integer month = filter.getMonth();
        if (TYPE_JOIN.equals(type) || TYPE_LEAVE.equals(type)) {
            return month == null || (month >= 1 && month <= 12);
        }
        if (TYPE_HEAD.equals(type)) {
            // 0 = đầu năm (31/12 năm trước), 1..12 = cuối tháng.
            return month != null && month >= 0 && month <= 12;
        }
        return false;
    }

    /** Số liệu 1 tháng. */
    @Data
    public static class MonthRow {
        private int month;
        private int joinCount;
        private int leaveCount;
        /** Nhân sự đang làm việc tại cuối tháng; null nếu tháng chưa tới. */
        private Integer headcount;
    }

    /** Dòng phẳng SQL: số vào/nghỉ theo phòng ban + tháng. */
    @Data
    public static class DeptMonthRow {
        private String deptNo;
        private String deptName;
        private int month;
        private int joinCount;
        private int leaveCount;
    }

    /** Dòng phòng ban đã pivot 12 tháng (index 0 = tháng 1). */
    @Data
    public static class DeptRow {
        private String deptNo;
        private String deptName;
        private int[] joinCounts = new int[12];
        private int[] leaveCounts = new int[12];
        private int totalJoin;
        private int totalLeave;
    }

    /** Toàn bộ số liệu tổng hợp của 1 năm. */
    @Data
    public static class Summary {
        private String year;
        /** Nhân sự đang làm việc tại 31/12 năm trước. */
        private long openingHeadcount;
        private int totalJoin;
        private int totalLeave;
        private List<MonthRow> months = new ArrayList<>();
        private List<DeptRow> depts = new ArrayList<>();
    }

    /** Nhân viên trong danh sách chi tiết. */
    @Data
    public static class EmpRow {
        private String empId;
        private String localName;
        private String deptName;
        private String postFamilyName;
        private String postGradeName;
        private String empTypeName;
        private String sexName;
        private String dateStarted;
        private String dateLeft;
        private String empOfficeName;
    }
}
