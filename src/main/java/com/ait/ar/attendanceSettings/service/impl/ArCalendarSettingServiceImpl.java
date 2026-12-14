package com.ait.ar.attendanceSettings.service.impl;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.ait.ar.attendanceSettings.dto.ArCalendarFileDto;
import com.ait.ar.attendanceSettings.dto.ArCompanyCalendarBatchRequest;
import com.ait.ar.attendanceSettings.dto.ArCompanyCalendarDayDto;
import com.ait.ar.attendanceSettings.dto.ArCompanyCalendarUpdateRequest;
import com.ait.ar.attendanceSettings.dto.ArShiftSettingDto;
import com.ait.ar.attendanceSettings.dto.ArStatutoryHolidayDto;
import com.ait.ar.attendanceSettings.dto.ArStatutoryHolidaySaveRequest;
import com.ait.ar.attendanceSettings.mapper.ArCalendarSettingMapper;
import com.ait.ar.attendanceSettings.service.ArCalendarSettingService;
import com.ait.ess.empinfo.dto.EssFileDto;
import com.ait.ess.empinfo.mapper.EssFileMapper;
import com.ait.exception.ValidationException;

/**
 * Port từ CycleSerImp#getStatutoryHolidaysList và CompanyCalendarSerImp (dự án cũ):
 * - Ngày lễ: thêm/sửa = UPDATE AR_CALENDER (STATUTORY_FLAG = 1), xóa = trả ngày về loại mặc định.
 * - Lịch công ty: xem theo tháng, thêm theo khoảng ngày (AR_ADD_CALENDER_DATE_P), sửa các ngày được chọn
 *   (ngày quá khứ ghi AR_SHIFT_CHANGE; ngày lễ cập nhật luôn lịch nhóm ca + lịch cá nhân).
 */
@Service
public class ArCalendarSettingServiceImpl implements ArCalendarSettingService {

    private static final Logger log = LoggerFactory.getLogger(ArCalendarSettingServiceImpl.class);

    /** APPLY_TYPE/APPLY_NO file đính kèm Lịch công ty - giữ nguyên giá trị bản cũ. */
    private static final String CALENDAR_FILE_TYPE = "COMPANY_CALENDAR";
    private static final String CALENDAR_FILE_NO = "11111112";
    private static final long MAX_FILE_SIZE = 20L * 1024 * 1024;
    private static final String HOLIDAY_TYPE = "1442";
    private static final String WORKDAY_TYPE = "1440";

    @Value("${app.file.upload.path:D:/source/VHR/HAE_HR/resources/fileUpload}")
    private String fileUploadPath;

    @Autowired
    private ArCalendarSettingMapper mapper;

    @Autowired
    private EssFileMapper essFileMapper;

    // ===================== Ngày lễ pháp định =====================

    @Override
    @Transactional(readOnly = true)
    public List<ArStatutoryHolidayDto> getStatutoryHolidays(String year) {
        String y = (year == null || year.trim().isEmpty()) ? String.valueOf(LocalDate.now().getYear()) : year.trim();
        log.info("Lấy danh sách ngày lễ pháp định year={}", y);
        try {
            return mapper.selectStatutoryHolidays(y);
        } catch (Exception e) {
            log.error("Lỗi lấy danh sách ngày lễ pháp định year={}", y, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ArStatutoryHolidayDto getStatutoryHoliday(String ddate) {
        log.info("Lấy chi tiết ngày lễ ddate={}", ddate);
        try {
            return mapper.selectStatutoryHoliday(ddate);
        } catch (Exception e) {
            log.error("Lỗi lấy chi tiết ngày lễ ddate={}", ddate, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArShiftSettingDto> getRestShifts() {
        try {
            return mapper.selectRestShifts();
        } catch (Exception e) {
            log.error("Lỗi lấy danh sách ca nghỉ cho ngày lễ", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean saveStatutoryHoliday(ArStatutoryHolidaySaveRequest request) {
        log.info("Lưu ngày lễ ddate={} typeId={} shiftNo={}", request.getDdate(), request.getTypeId(), request.getShiftNo());
        try {
            int rows = mapper.updateStatutoryHoliday(request.getDdate(), request.getTypeId(), request.getShiftNo(),
                    request.getRemark());
            return rows > 0;
        } catch (Exception e) {
            log.error("Lỗi lưu ngày lễ ddate={}", request.getDdate(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean deleteStatutoryHoliday(String ddate) {
        log.info("Xóa thiết lập ngày lễ ddate={}", ddate);
        try {
            return mapper.resetStatutoryHoliday(ddate) > 0;
        } catch (Exception e) {
            log.error("Lỗi xóa thiết lập ngày lễ ddate={}", ddate, e);
            throw e;
        }
    }

    // ===================== Lịch công ty =====================

    @Override
    @Transactional(readOnly = true)
    public List<ArCompanyCalendarDayDto> getCompanyCalendarMonth(int year, int month) {
        LocalDate now = LocalDate.now();
        int y = year > 0 ? year : now.getYear();
        int m = (month >= 1 && month <= 12) ? month : now.getMonthValue();
        String arMonth = String.format("%04d%02d", y, m);
        log.info("Lấy lịch công ty arMonth={}", arMonth);
        try {
            return mapper.selectCompanyCalendarMonth(arMonth);
        } catch (Exception e) {
            log.error("Lỗi lấy lịch công ty arMonth={}", arMonth, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ArShiftSettingDto> getShiftOptions() {
        try {
            return mapper.selectShiftOptions();
        } catch (Exception e) {
            log.error("Lỗi lấy danh sách ca cho lịch công ty", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void addCompanyCalendar(ArCompanyCalendarBatchRequest request) throws ValidationException {
        log.info("Thêm lịch công ty from={} to={} work={} rest={}", request.getFromDate(), request.getToDate(),
                request.getWorkShift(), request.getRestShift());
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy");
        LocalDate from;
        LocalDate to;
        try {
            from = LocalDate.parse(request.getFromDate(), fmt);
            to = LocalDate.parse(request.getToDate(), fmt);
        } catch (Exception e) {
            throw new ValidationException("ar.alert.message.viewCompanyCalendar.datenull", "Ngày không hợp lệ");
        }
        if (from.isAfter(to)) {
            throw new ValidationException("ar.alert.message.viewCompanyCalendar.endafterstart",
                    "Thời gian kết thúc nên lớn hơn thời gian bắt đầu");
        }
        try {
            mapper.callAddCalendarDate(request.getFromDate(), request.getToDate(), request.getWorkShift(),
                    request.getRestShift());
        } catch (Exception e) {
            log.error("Lỗi gọi AR_ADD_CALENDER_DATE_P from={} to={}", request.getFromDate(), request.getToDate(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int updateCompanyCalendar(ArCompanyCalendarUpdateRequest request) {
        String typeId = request.getTypeId();
        Integer workdayflag = WORKDAY_TYPE.equals(typeId) ? 1 : 0;
        LocalDate today = LocalDate.now();
        log.info("Sửa lịch công ty dates={} typeId={} shiftNo={}", request.getDates(), typeId, request.getShiftNo());
        int count = 0;
        try {
            for (String dateKey : request.getDates()) {
                // Bản cũ: ngày trước hiện tại thì ghi nhận đổi ca cho nhân viên (để tính lại công).
                if (LocalDate.parse(dateKey).isBefore(today)) {
                    mapper.insertShiftChangeByCompany(dateKey);
                }
                // Ngày lễ thì cập nhật luôn lịch nhóm ca + lịch cá nhân.
                if (HOLIDAY_TYPE.equals(typeId)) {
                    mapper.updateClassCalendarDay(dateKey, workdayflag, typeId, request.getShiftNo());
                    mapper.updatePersonalScheduleDay(dateKey, request.getShiftNo());
                }
                count += mapper.updateCompanyCalendarDay(dateKey, workdayflag, typeId, request.getShiftNo());
            }
            return count;
        } catch (Exception e) {
            log.error("Lỗi sửa lịch công ty dates={}", request.getDates(), e);
            throw e;
        }
    }

    // ===================== File đính kèm =====================

    @Override
    @Transactional(readOnly = true)
    public List<ArCalendarFileDto> getCalendarFiles() {
        try {
            return mapper.selectCalendarFiles(CALENDAR_FILE_TYPE, CALENDAR_FILE_NO);
        } catch (Exception e) {
            log.error("Lỗi lấy file đính kèm lịch công ty", e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void uploadCalendarFile(MultipartFile file) throws ValidationException {
        if (file == null || file.isEmpty()) {
            throw new ValidationException("js.upload.msg.selectFile", "Vui lòng chọn file");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ValidationException("common.fileTooLarge", "File vượt quá dung lượng cho phép (20MB)");
        }
        String rawName = file.getOriginalFilename();
        String originalName = StringUtils.cleanPath(rawName != null ? rawName : "file");
        int dotIdx = originalName.lastIndexOf('.');
        String ext = dotIdx >= 0 ? originalName.substring(dotIdx) : "";
        String storedName = UUID.randomUUID().toString() + ext;
        log.info("Upload file lịch công ty {} -> {}", originalName, storedName);
        try {
            Path uploadDir = Paths.get(fileUploadPath);
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, uploadDir.resolve(storedName), StandardCopyOption.REPLACE_EXISTING);
            }
            EssFileDto dto = new EssFileDto();
            dto.setApplyNo(CALENDAR_FILE_NO);
            dto.setApplyType(CALENDAR_FILE_TYPE);
            dto.setFileUrl(storedName);
            dto.setFileName(originalName);
            essFileMapper.insertEssFile(dto);
        } catch (IOException e) {
            log.error("Lỗi lưu file lịch công ty {}", originalName, e);
            throw new IllegalStateException("Không lưu được file", e);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteCalendarFiles(List<String> fileNos) {
        log.info("Xóa file lịch công ty fileNos={}", fileNos);
        try {
            for (String fileNo : fileNos) {
                mapper.deactivateCalendarFile(fileNo, CALENDAR_FILE_TYPE);
            }
        } catch (Exception e) {
            log.error("Lỗi xóa file lịch công ty fileNos={}", fileNos, e);
            throw e;
        }
    }
}
