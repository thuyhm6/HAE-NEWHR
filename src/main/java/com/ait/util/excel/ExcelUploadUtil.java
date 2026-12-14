package com.ait.util.excel;

import org.apache.poi.poifs.filesystem.FileMagic;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;

/**
 * Tiện ích dùng chung cho chức năng upload/import Excel: hệ thống chỉ chấp nhận file <b>.xlsx</b>
 * (Office Open XML). File .xls (định dạng cũ) bị từ chối cả theo đuôi file lẫn theo nội dung thực tế.
 */
public final class ExcelUploadUtil {

    /** Giới hạn dung lượng mặc định cho file import (5MB). */
    public static final long DEFAULT_MAX_SIZE_BYTES = 5L * 1024L * 1024L;

    /** Thông báo lỗi khi file không phải .xlsx. */
    public static final String MSG_ONLY_XLSX = "Chỉ hỗ trợ file Excel định dạng .xlsx.";

    private ExcelUploadUtil() {
    }

    /** Kiểm tra tên file có đuôi .xlsx. */
    public static boolean isXlsxFileName(String fileName) {
        return fileName != null && fileName.trim().toLowerCase(Locale.ROOT).endsWith(".xlsx");
    }

    /**
     * Kiểm tra file upload: bắt buộc chọn file, đúng đuôi .xlsx, không vượt quá dung lượng.
     *
     * @return null nếu hợp lệ, ngược lại là thông báo lỗi (tiếng Việt)
     */
    public static String validate(MultipartFile file, long maxSizeBytes) {
        if (file == null || file.isEmpty()) {
            return "Vui lòng chọn file để import.";
        }
        if (!isXlsxFileName(file.getOriginalFilename())) {
            return MSG_ONLY_XLSX;
        }
        if (maxSizeBytes > 0 && file.getSize() > maxSizeBytes) {
            return "File vượt quá dung lượng tối đa " + (maxSizeBytes / (1024 * 1024)) + "MB.";
        }
        return null;
    }

    /** Kiểm tra file upload với giới hạn dung lượng mặc định 5MB. */
    public static String validate(MultipartFile file) {
        return validate(file, DEFAULT_MAX_SIZE_BYTES);
    }

    /** Mở file upload thành workbook .xlsx (kiểm tra đuôi file và nội dung). */
    public static XSSFWorkbook open(MultipartFile file) throws IOException {
        if (file == null || !isXlsxFileName(file.getOriginalFilename())) {
            throw new IllegalArgumentException(MSG_ONLY_XLSX);
        }
        return open(file.getInputStream());
    }

    /**
     * Mở stream thành workbook .xlsx; nội dung không phải OOXML (VD file .xls đổi tên) → IllegalArgumentException.
     */
    public static XSSFWorkbook open(InputStream in) throws IOException {
        InputStream is = FileMagic.prepareToCheckMagic(in instanceof BufferedInputStream ? in : new BufferedInputStream(in));
        if (FileMagic.valueOf(is) != FileMagic.OOXML) {
            throw new IllegalArgumentException(MSG_ONLY_XLSX);
        }
        return new XSSFWorkbook(is);
    }
}
