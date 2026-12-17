package com.ait.hrm.empinfo.service.impl;

import com.ait.ess.empinfo.dto.EssFileDto;
import com.ait.ess.empinfo.mapper.EssFileMapper;
import com.ait.exception.BusinessException;
import com.ait.exception.ValidationException;
import com.ait.hrm.empinfo.dto.EmpInfoRecordDto;
import com.ait.hrm.empinfo.mapper.HrEmpInfoSearchMapper;
import com.ait.hrm.empinfo.mapper.HrExpInsideMapper;
import com.ait.hrm.empinfo.service.HrEmpInfoRecordService;
import com.ait.hrm.home.service.HrmHomeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.BeanWrapper;
import org.springframework.beans.BeanWrapperImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.beans.PropertyDescriptor;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Thêm / Sửa / Xóa bản ghi cho nhóm trang tra cứu /hrm/empinfo/*Search (xem {@link HrEmpInfoRecordService}).
 *
 * <ul>
 *   <li>Chức vụ, Thôi việc, Cam kết tuân thủ chỉ tra cứu - không hỗ trợ ghi.</li>
 *   <li>Các bảng có cờ ACTIVITY xóa mềm (ACTIVITY = 0) như mapper cũ.</li>
 *   <li>Mọi câu ghi giới hạn nhân viên thuộc công ty đăng nhập -> số dòng ảnh hưởng phải = 1.</li>
 * </ul>
 */
@Service
public class HrEmpInfoRecordServiceImpl implements HrEmpInfoRecordService {

    private static final Logger log = LoggerFactory.getLogger(HrEmpInfoRecordServiceImpl.class);

    private static final Set<String> KINDS = new LinkedHashSet<>(Arrays.asList(
            "emergencyAddress", "family", "experience", "education", "bid", "address",
            "recognition", "punishment", "language"));

    /** Chỉ sửa, chỉ HR - trang hồ sơ /hrm/empinfo/viewPersonalInfo. */
    private static final Set<String> PROFILE_KINDS = new LinkedHashSet<>(Arrays.asList(
            "basicInfo", "personalInfo", "startPoint", "contract", "training", "specialMatter", "passport"));

    private static final String LANGUAGE_FILE_TYPE = "hrLanguageLevel";
    private static final long MAX_FILE_SIZE = 20L * 1024 * 1024;
    private static final Set<String> ALLOWED_FILE_EXT = new LinkedHashSet<>(Arrays.asList(
            ".pdf", ".jpg", ".jpeg", ".png", ".gif", ".bmp", ".doc", ".docx", ".xls", ".xlsx", ".zip"));

    @Autowired
    private HrEmpInfoSearchMapper mapper;

    @Autowired
    private EssFileMapper essFileMapper;

    @Autowired
    private HrExpInsideMapper expInsideMapper;

    @Autowired
    private HrmHomeService hrmHomeService;

    @Value("${app.file.upload.path:D:/source/VHR/HAE_HR/resources/fileUpload}")
    private String fileUploadPath;

    // ======================================================================
    // Chi tiết
    // ======================================================================

    @Override
    @Transactional(readOnly = true)
    public EmpInfoRecordDto getRecord(String kind, String recordNo) throws BusinessException {
        log.info("Lay chi tiet ban ghi kind={} recordNo={}", kind, recordNo);
        try {
            checkReadWriteKind(kind);
            if (!StringUtils.hasText(recordNo)) {
                throw new BusinessException("eis.msg.notFound", "Không tìm thấy bản ghi.");
            }
            EmpInfoRecordDto dto = mapper.selectRecord(kind, recordNo.trim());
            if (dto == null) {
                throw new BusinessException("eis.msg.notFound", "Không tìm thấy bản ghi.");
            }
            dto.setKind(kind);
            return dto;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Loi lay chi tiet ban ghi kind={} recordNo={}", kind, recordNo, e);
            throw new BusinessException("common.loadError", "Lỗi tải dữ liệu.", e);
        }
    }

    // ======================================================================
    // Lưu
    // ======================================================================

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String save(EmpInfoRecordDto dto, MultipartFile file) throws ValidationException, BusinessException {
        if (dto == null) {
            throw new ValidationException("eis.msg.invalid", "Thiếu dữ liệu.");
        }
        String kind = dto.getKind();
        boolean isNew = !StringUtils.hasText(dto.getRecordNo());
        log.info("Luu ban ghi kind={} recordNo={} personId={}", kind, dto.getRecordNo(), dto.getPersonId());
        try {
            checkReadWriteKind(kind);
            normalize(dto);
            if (PROFILE_KINDS.contains(kind)) {
                if (isNew) {
                    throw new BusinessException("eis.msg.notFound", "Không tìm thấy bản ghi.");
                }
                validateProfile(dto);
            } else {
                validate(dto, isNew, file);
            }
            int count;
            switch (kind) {
                case "basicInfo":
                    count = mapper.updateBasicInfoRecord(dto);
                    break;
                case "personalInfo":
                    count = mapper.updateTaxCode(dto);
                    if (count == 1) {
                        count = mapper.mergePersonalInfoRecord(dto);
                    }
                    break;
                case "startPoint":
                    count = mapper.updateStartPointRecord(dto);
                    if (count == 1) {
                        // Áp dụng quyết định vào hồ sơ như màn hình Quyết định nhân sự (viewStartPoint).
                        expInsideMapper.callExperienceExecuteSingle();
                    }
                    break;
                case "contract":
                    count = mapper.updateContractRecord(dto);
                    break;
                case "training":
                    count = mapper.updateTrainingRecord(dto);
                    break;
                case "specialMatter":
                    count = mapper.updateSpecialMatterRecord(dto);
                    break;
                case "passport":
                    count = mapper.updatePassportRecord(dto);
                    break;
                case "emergencyAddress":
                    count = isNew ? mapper.insertEmergencyAddressRecord(dto) : mapper.updateEmergencyAddressRecord(dto);
                    break;
                case "family":
                    count = isNew ? mapper.insertFamilyRecord(dto) : mapper.updateFamilyRecord(dto);
                    break;
                case "experience":
                    count = isNew ? mapper.insertExperienceRecord(dto) : mapper.updateExperienceRecord(dto);
                    break;
                case "education":
                    count = isNew ? mapper.insertEducationRecord(dto) : mapper.updateEducationRecord(dto);
                    break;
                case "bid":
                    count = isNew ? mapper.insertBidRecord(dto) : mapper.updateBidRecord(dto);
                    break;
                case "address":
                    count = isNew ? mapper.insertAddressRecord(dto) : mapper.updateAddressRecord(dto);
                    break;
                case "recognition":
                    count = isNew ? mapper.insertRecognitionRecord(dto) : mapper.updateRecognitionRecord(dto);
                    break;
                case "punishment":
                    count = isNew ? mapper.insertPunishmentRecord(dto) : mapper.updatePunishmentRecord(dto);
                    break;
                default:
                    if (isNew) {
                        dto.setRecordNo(mapper.selectNextLanguageNo());
                        count = mapper.insertLanguageRecord(dto);
                    } else {
                        count = mapper.updateLanguageRecord(dto);
                    }
                    break;
            }
            if (count != 1) {
                throw new BusinessException("eis.msg.notFound", "Không tìm thấy bản ghi hoặc nhân viên không thuộc công ty.");
            }
            if ("language".equals(kind) && file != null && !file.isEmpty()) {
                saveLanguageFile(dto.getRecordNo(), file);
            }
            return dto.getRecordNo();
        } catch (ValidationException | BusinessException e) {
            log.warn("Luu ban ghi kind={} khong hop le: {}", kind, e.getUserMessage());
            throw e;
        } catch (Exception e) {
            log.error("Loi luu ban ghi kind={} recordNo={}", kind, dto.getRecordNo(), e);
            throw new BusinessException("common.saveFailed", "Lưu thất bại.", e);
        }
    }

    // ======================================================================
    // Xóa
    // ======================================================================

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int delete(String kind, List<String> recordNos) throws ValidationException, BusinessException {
        log.info("Xoa ban ghi kind={} recordNos={}", kind, recordNos);
        try {
            checkKind(kind);
            Set<String> ids = new LinkedHashSet<>();
            if (recordNos != null) {
                for (String no : recordNos) {
                    if (StringUtils.hasText(no)) {
                        ids.add(no.trim());
                    }
                }
            }
            if (ids.isEmpty()) {
                throw new ValidationException("common.selectRowFirst", "Vui lòng chọn ít nhất một dòng.");
            }
            int total = 0;
            for (String no : ids) {
                total += deleteOne(kind, no);
            }
            if (total == 0) {
                throw new BusinessException("eis.msg.notFound", "Không tìm thấy bản ghi hoặc nhân viên không thuộc công ty.");
            }
            return total;
        } catch (ValidationException | BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Loi xoa ban ghi kind={} recordNos={}", kind, recordNos, e);
            throw new BusinessException("common.deleteFailed", "Xóa thất bại.", e);
        }
    }

    private int deleteOne(String kind, String no) {
        switch (kind) {
            case "emergencyAddress":
                return mapper.deleteEmergencyAddressRecord(no);
            case "family":
                return mapper.deleteFamilyRecord(no);
            case "experience":
                return mapper.deleteExperienceRecord(no);
            case "education":
                return mapper.deleteEducationRecord(no);
            case "bid":
                return mapper.deleteBidRecord(no);
            case "address":
                return mapper.deleteAddressRecord(no);
            case "recognition":
                return mapper.deleteRecognitionRecord(no);
            case "punishment":
                return mapper.deletePunishmentRecord(no);
            default:
                return mapper.deleteLanguageRecord(no);
        }
    }

    // ======================================================================
    // Kiểm tra dữ liệu
    // ======================================================================

    private void checkKind(String kind) throws BusinessException {
        if (kind == null || !KINDS.contains(kind)) {
            throw new BusinessException("eis.msg.invalidKind", "Loại dữ liệu không hợp lệ: " + kind);
        }
    }

    /** Đọc / lưu: gồm cả các loại của trang hồ sơ - các loại này bắt buộc quyền HR. */
    private void checkReadWriteKind(String kind) throws BusinessException {
        if (kind == null || !PROFILE_KINDS.contains(kind)) {
            checkKind(kind);
        } else if (!hrmHomeService.isCurrentUserHr()) {
            throw new BusinessException("eis.msg.noPermission", "Bạn không có quyền sửa hồ sơ nhân viên.");
        }
    }

    private void validateProfile(EmpInfoRecordDto d) throws ValidationException {
        switch (d.getKind()) {
            case "basicInfo":
                required(d.getLocalName(), "Họ tên");
                required(d.getDeptNo(), "Phòng ban");
                required(d.getDateStarted(), "Ngày vào công ty");
                date(d.getDateStarted(), "Ngày vào công ty");
                date(d.getPromotionDay(), "Ngày thăng chức tiêu chuẩn");
                break;
            case "personalInfo":
                date(d.getIdcardStartDate(), "Ngày cấp");
                date(d.getDob(), "Ngày sinh");
                date(d.getWeddingDate(), "Ngày kết hôn");
                break;
            case "startPoint":
                required(d.getStartDate(), "Ngày quyết định");
                required(d.getTransCode(), "Loại quyết định");
                date(d.getStartDate(), "Ngày quyết định");
                break;
            case "contract":
                required(d.getContractTypeCode(), "Loại hợp đồng");
                required(d.getStartDate(), "Ngày bắt đầu");
                number(d.getTotalPeriod(), "Lần ký");
                range(date(d.getStartDate(), "Ngày bắt đầu"), date(d.getEndDate(), "Ngày kết thúc"));
                break;
            case "specialMatter":
                required(d.getInforDisCode(), "Phân loại");
                date(d.getRegistrationDate(), "Ngày đăng ký");
                range(date(d.getStartDate(), "Ngày bắt đầu"), date(d.getEndDate(), "Ngày kết thúc"));
                break;
            case "passport":
                date(d.getCertificateDate(), "Ngày hết hạn");
                break;
            default:
                break;
        }
    }

    /** Trim; chuỗi rỗng -> null; cờ Y/N. */
    private void normalize(EmpInfoRecordDto d) {
        trimAll(d);
        d.setPayYear(numText(d.getPayYear()));
        d.setScore(numText(d.getScore()));
        d.setMainLiaisonOffice(yn(d.getMainLiaisonOffice()));
        d.setFinalDegree(yn(d.getFinalDegree()));
        d.setPersonnelCardInquiry(yn(d.getPersonnelCardInquiry()));
    }

    private void validate(EmpInfoRecordDto d, boolean isNew, MultipartFile file) throws ValidationException {
        String kind = d.getKind();
        if (isNew && d.getPersonId() == null) {
            throw new ValidationException("eis.msg.empRequired", "Vui lòng chọn nhân viên.");
        }
        switch (kind) {
            case "emergencyAddress":
                required(d.getEmerName(), "Người liên hệ");
                break;
            case "family":
                required(d.getFamTypeCode(), "Quan hệ");
                required(d.getFamName(), "Tên người thân");
                date(d.getFamBorndate(), "Ngày sinh");
                break;
            case "experience":
                required(d.getCpnyName(), "Tên công ty");
                range(date(d.getStartDate(), "Ngày bắt đầu"), date(d.getEndDate(), "Ngày kết thúc"));
                number(d.getPayYear(), "Lương tháng");
                break;
            case "education":
                required(d.getDegreeCode(), "Trình độ học vấn");
                required(d.getInstitutionName(), "Trường tốt nghiệp");
                range(month(d.getStartDate(), "Ngày nhập học"), month(d.getEndDate(), "Ngày tốt nghiệp"));
                break;
            case "bid":
                required(d.getQualName(), "Chứng chỉ");
                range(date(d.getDateObtained(), "Ngày cấp"), date(d.getValidityDate(), "Ngày hết hạn"));
                break;
            case "address":
                required(d.getAddressType(), "Loại địa chỉ");
                required(d.getAddressContent(), "Địa chỉ");
                date(d.getEffectiveStartDate(), "Ngày hiệu lực");
                break;
            case "recognition":
                required(d.getRewardType(), "Khen thưởng");
                required(d.getRewardDate(), "Ngày khen thưởng");
                date(d.getRewardDate(), "Ngày khen thưởng");
                number(d.getScore(), "Điểm số");
                break;
            case "punishment":
                required(d.getPunishCode(), "Mã kỷ luật");
                required(d.getPunishDate(), "Ngày kỷ luật");
                date(d.getPunishDate(), "Ngày kỷ luật");
                date(d.getReleaseDate(), "Ngày xóa bỏ");
                range(date(d.getPaycutStartDate(), "Ngày giảm lương"), date(d.getPaycutEndDate(), "Ngày kết thúc"));
                number(d.getScore(), "Điểm số");
                break;
            default:
                required(d.getLanguageType(), "Ngôn ngữ");
                range(date(d.getIssuedDate(), "Ngày bắt đầu"), date(d.getExpiryDate(), "Ngày hết hạn"));
                // Trang tra cứu chỉ hiện bản ghi có file (như bản cũ) -> thêm mới bắt buộc đính kèm.
                if (isNew && (file == null || file.isEmpty())) {
                    throw new ValidationException("eis.msg.fileRequired", "Vui lòng đính kèm file chứng chỉ.");
                }
                checkFile(file);
                break;
        }
    }

    private void checkFile(MultipartFile file) throws ValidationException {
        if (file == null || file.isEmpty()) {
            return;
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ValidationException("eis.msg.fileTooLarge", "File vượt quá dung lượng cho phép (20MB).");
        }
        String ext = extension(file.getOriginalFilename());
        if (!ALLOWED_FILE_EXT.contains(ext)) {
            throw new ValidationException("eis.msg.fileType", "Định dạng file không được hỗ trợ: " + ext);
        }
    }

    /** Lưu thêm file ngoại ngữ (giữ file cũ như editForeignLanguage bản cũ) - cùng cách lưu với HrTempEmpInfoServiceImpl#uploadFile. */
    private void saveLanguageFile(String languageNo, MultipartFile file) throws BusinessException {
        String rawName = file.getOriginalFilename();
        String originalName = StringUtils.getFilename(StringUtils.cleanPath(rawName != null ? rawName : "file"));
        String storedName = UUID.randomUUID().toString() + extension(originalName);
        log.info("Luu file ngoai ngu languageNo={}: {} -> {}", languageNo, originalName, storedName);
        try {
            Path uploadDir = Paths.get(fileUploadPath);
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, uploadDir.resolve(storedName), StandardCopyOption.REPLACE_EXISTING);
            }
            EssFileDto fileDto = new EssFileDto();
            fileDto.setApplyNo(languageNo);
            fileDto.setApplyType(LANGUAGE_FILE_TYPE);
            fileDto.setFileUrl(storedName);
            fileDto.setFileName(originalName);
            essFileMapper.insertEssFile(fileDto);
        } catch (IOException e) {
            log.error("Loi luu file ngoai ngu languageNo={} file={}", languageNo, originalName, e);
            throw new BusinessException("eis.msg.fileSaveError", "Không lưu được file đính kèm.", e);
        }
    }

    private static String extension(String name) {
        if (name == null) {
            return "";
        }
        int idx = name.lastIndexOf('.');
        return idx >= 0 ? name.substring(idx).toLowerCase(Locale.ROOT) : "";
    }

    private static void required(String value, String label) throws ValidationException {
        if (value == null) {
            throw new ValidationException("eis.msg.required", "Vui lòng nhập " + label + ".");
        }
    }

    private static Date date(String value, String label) throws ValidationException {
        return parse(value, "dd/MM/yyyy", label);
    }

    private static Date month(String value, String label) throws ValidationException {
        return parse(value, "MM/yyyy", label);
    }

    private static Date parse(String value, String pattern, String label) throws ValidationException {
        if (value == null) {
            return null;
        }
        SimpleDateFormat f = new SimpleDateFormat(pattern, Locale.ROOT);
        f.setLenient(false);
        try {
            return f.parse(value);
        } catch (ParseException e) {
            throw new ValidationException("eis.msg.dateFormat", label + " không đúng định dạng " + pattern.toUpperCase(Locale.ROOT) + ".");
        }
    }

    private static void range(Date from, Date to) throws ValidationException {
        if (from != null && to != null && from.after(to)) {
            throw new ValidationException("hr.alert.message.viewPersonalInfo.checkStartEndDate",
                    "Thời gian bắt đầu không được muộn hơn thời gian kết thúc.");
        }
    }

    private static void number(String value, String label) throws ValidationException {
        if (value != null && !value.matches("-?\\d+(\\.\\d+)?")) {
            throw new ValidationException("eis.msg.number", label + " phải là số.");
        }
    }

    /** Bỏ dấu phân cách hàng nghìn trước khi ghi vào cột số. */
    private static String numText(String s) {
        String t = trim(s);
        return t == null ? null : trim(t.replace(",", ""));
    }

    private static String trim(String s) {
        if (s == null) {
            return null;
        }
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    /** Trim mọi trường chuỗi của DTO. */
    private static void trimAll(EmpInfoRecordDto d) {
        BeanWrapper bean = new BeanWrapperImpl(d);
        for (PropertyDescriptor pd : bean.getPropertyDescriptors()) {
            if (pd.getPropertyType() == String.class && pd.getWriteMethod() != null) {
                bean.setPropertyValue(pd.getName(), trim((String) bean.getPropertyValue(pd.getName())));
            }
        }
    }

    private static String yn(String s) {
        return "Y".equalsIgnoreCase(trim(s)) ? "Y" : "N";
    }
}
