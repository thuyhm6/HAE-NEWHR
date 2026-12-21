package com.ait.ess.viewDept.service.impl;

import com.ait.ess.viewDept.dto.DeptPersonInfoDto;
import com.ait.ess.viewDept.dto.DeptPersonalInfoManageDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionEmpInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInfoDto;
import com.ait.ess.viewDept.dto.ManageEmpPositionInsideDto;
import com.ait.ess.viewDept.mapper.ManageEmpPositionInfoMapper;
import com.ait.ess.viewDept.service.ManageEmpPositionInfoService;
import com.ait.util.excel.ExcelTemplateEngine;
import org.apache.poi.ss.usermodel.ClientAnchor;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.util.Units;
import org.apache.poi.xssf.usermodel.XSSFClientAnchor;
import org.apache.poi.xssf.usermodel.XSSFDrawing;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Danh sách nhân viên theo phòng ban (quyền trưởng bộ phận) - port từ ViewDeptPerSerImpl
 * (ManageEmpPositionInfoList / getPersonManageList / ManageEmpPositionSinglList / getEmpInfoById) dự án cũ.
 * Excel: bản cũ (RetrieveMasterListCtroller, SQL_SEQMEAN=143/357/362) lấy dữ liệu từ chính select danh sách
 * ManageEmpPositionInfoList rồi điền vào file mẫu, không dùng kết quả của SYS_SQL_MASTER, nên xuất tại đây.
 */
@Service
public class ManageEmpPositionInfoServiceImpl implements ManageEmpPositionInfoService {

    private static final Logger log = LoggerFactory.getLogger(ManageEmpPositionInfoServiceImpl.class);

    @Autowired
    private ManageEmpPositionInfoMapper mapper;

    @Autowired
    private ExcelTemplateEngine templateEngine;

    /** Thư mục ảnh nhân viên (phục vụ tại /assets/images/users/ - xem FrontendConfig). */
    @Value("${app.photo.upload.path:./assets/images/users}")
    private String photoUploadPath;

    /** File mẫu 141/321: mỗi nhân viên chiếm 6 dòng, ảnh nằm ở cột A trên 5 dòng đầu của khối. */
    private static final List<String> CARD_TEMPLATES = Collections.unmodifiableList(Arrays.asList("141", "321"));
    private static final int CARD_FIRST_ROW = 1;
    private static final int CARD_ROW_COUNT = 6;
    private static final int CARD_PHOTO_ROWS = 5;
    /** Kích thước ảnh trong file (px) - thu nhỏ để file nhiều nhân viên không quá nặng. */
    private static final int PHOTO_MAX_HEIGHT = 260;
    private static final int PHOTO_DISPLAY_HEIGHT = 126;
    private static final int PHOTO_DISPLAY_MAX_WIDTH = 138;

    /** Các file mẫu được phép xuất ở trang này. */
    private static final List<String> EXPORT_TEMPLATES =
            Collections.unmodifiableList(Arrays.asList("143", "357", "362"));

    @Override
    @Transactional(readOnly = true)
    public List<ManageEmpPositionInfoDto> getList(ManageEmpPositionInfoDto params) {
        log.info("Lay danh sach nhan vien phong ban (ManageEmpPositionInfoList), params={}", params);
        try {
            return mapper.selectManageEmpPositionInfoList(params);
        } catch (Exception e) {
            log.error("Loi lay danh sach ManageEmpPositionInfoList, params={}", params, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] exportExcel(String template, ManageEmpPositionInfoDto params) throws IOException {
        log.info("Xuat Excel ManageEmpPositionInfoList, template={}, params={}", template, params);
        if (!EXPORT_TEMPLATES.contains(template)) {
            throw new IllegalArgumentException("File mau khong hop le: " + template);
        }
        try {
            params.setForExport(true);
            List<Map<String, Object>> items = new ArrayList<>();
            for (ManageEmpPositionInfoDto row : mapper.selectManageEmpPositionInfoList(params)) {
                items.add(toTemplateItem(row));
            }
            byte[] bytes = templateEngine.renderToBytes(template,
                    Collections.singletonMap("ManageEmpPositionInfoList", items));
            log.info("Da xuat Excel ManageEmpPositionInfoList, template={}, so dong={}", template, items.size());
            return bytes;
        } catch (Exception e) {
            log.error("Loi xuat Excel ManageEmpPositionInfoList, template={}, params={}", template, params, e);
            throw e;
        }
    }

    /** Tên biến trong file mẫu giữ nguyên theo alias SQL của dự án cũ (${item.EMPID_ID}...). */
    private static Map<String, Object> toTemplateItem(ManageEmpPositionInfoDto row) {
        Map<String, Object> item = new HashMap<>();
        item.put("EMPID_ID", row.getEmpId());
        item.put("ENGLISH_NAME", row.getEnglishName());
        item.put("LOCAL_NAME", row.getLocalName());
        item.put("TEAM", row.getTeam());
        item.put("TEAM1", row.getTeamShort());
        item.put("PART", row.getPart());
        item.put("DEPT", row.getCell());
        item.put("WORK_SHIFT_NAME", row.getWorkShiftName());
        item.put("WORK_AS_NAME", row.getWorkAsName());
        item.put("MAIN_BUSINESS", row.getMainBusiness());
        item.put("POSITION_NAME", row.getPositionName());
        item.put("POSITION", row.getPostGradeName());
        item.put("POSITION_RANK", row.getPositionRank());
        item.put("POST_FAMILY", row.getPostFamily());
        item.put("DEGREE_NAME", row.getDegreeName());
        item.put("GENDER", row.getGender());
        item.put("DOB", row.getDob());
        item.put("DATE_STARTED", row.getDateStarted());
        item.put("PROMOTION_DAY", row.getPromotionDay());
        item.put("START_TIME_MAX", row.getStartTimeMax());
        item.put("DATE_LEFT", row.getDateLeft());
        item.put("CELLPHONE", row.getCellphone());
        item.put("EMAIL", row.getEmail());
        item.put("INSTITUTION_NAME", row.getInstitutionName());
        item.put("INSTITUTION_NAME_EN", row.getInstitutionNameEn());
        item.put("SUBJECT", row.getSubject());
        item.put("SUBJECT_EN", row.getSubjectEn());
        return item;
    }

    @Override
    @Transactional(readOnly = true)
    public List<DeptPersonalInfoManageDto> getDeptPersonalInfoList(ManageEmpPositionInfoDto params) {
        log.info("Lay danh sach thong tin nhan su phong ban (viewDeptPersonalInfoManageList), params={}", params);
        try {
            return mapper.selectDeptPersonalInfoManageList(params);
        } catch (Exception e) {
            log.error("Loi lay danh sach viewDeptPersonalInfoManageList, params={}", params, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] exportDeptPersonalInfo(String template, ManageEmpPositionInfoDto params) throws IOException {
        log.info("Xuat Excel viewDeptPersonalInfoManageList, template={}, params={}", template, params);
        if (!CARD_TEMPLATES.contains(template)) {
            throw new IllegalArgumentException("File mau khong hop le: " + template);
        }
        try {
            List<DeptPersonalInfoManageDto> rows = mapper.selectDeptPersonalInfoManageList(params);
            List<Map<String, Object>> items = new ArrayList<>();
            for (DeptPersonalInfoManageDto row : rows) {
                Map<String, Object> item = new HashMap<>();
                item.put("LOCAL_NAME", row.getLocalName());
                item.put("POSITION_NO", row.getPositionNo());
                item.put("MAIN_BUSINESS", row.getMainBusiness());
                item.put("EMP_TYPE_CODE", row.getEmpTypeName());
                item.put("COST_CENTER", row.getCostCenter());
                item.put("HEAD_DEPARTMENT", row.getHeadDepartment());
                item.put("WORK_AGE", row.getWorkAge());
                item.put("DATE_STARTED", row.getDateStarted());
                item.put("DEGREE_CODE", row.getDegreeName());
                items.add(item);
            }
            try (XSSFWorkbook wb = templateEngine.render(template, Collections.singletonMap("FamilyList", items))) {
                addPhotos(wb, rows);
                log.info("Da xuat Excel viewDeptPersonalInfoManageList, template={}, so dong={}", template, rows.size());
                return ExcelTemplateEngine.toBytes(wb);
            }
        } catch (Exception e) {
            log.error("Loi xuat Excel viewDeptPersonalInfoManageList, template={}, params={}", template, params, e);
            throw e;
        }
    }

    /** Chèn ảnh nhân viên vào cột A của từng thẻ; thiếu ảnh hoặc ảnh hỏng thì để trống như bản cũ. */
    private void addPhotos(XSSFWorkbook wb, List<DeptPersonalInfoManageDto> rows) {
        XSSFDrawing drawing = null;
        for (int i = 0; i < rows.size(); i++) {
            String photoPath = rows.get(i).getPhotoPath();
            if (photoPath == null || photoPath.trim().isEmpty()) {
                continue;
            }
            // Chỉ lấy tên file, luôn đọc trong thư mục ảnh đã cấu hình
            String fileName = photoPath.trim().replace('\\', '/');
            File file = new File(photoUploadPath, fileName.substring(fileName.lastIndexOf('/') + 1));
            if (!file.isFile()) {
                continue;
            }
            try {
                BufferedImage source = ImageIO.read(file);
                if (source == null) {
                    log.warn("Khong doc duoc anh nhan vien: {}", file);
                    continue;
                }
                if (drawing == null) {
                    drawing = wb.getSheetAt(0).createDrawingPatriarch();
                }
                int width = Math.min(PHOTO_DISPLAY_MAX_WIDTH,
                        Math.max(1, PHOTO_DISPLAY_HEIGHT * source.getWidth() / source.getHeight()));
                int firstRow = CARD_FIRST_ROW + i * CARD_ROW_COUNT;
                XSSFClientAnchor anchor = new XSSFClientAnchor(0, 0, Units.pixelToEMU(width), 0,
                        0, firstRow, 0, firstRow + CARD_PHOTO_ROWS);
                anchor.setAnchorType(ClientAnchor.AnchorType.MOVE_DONT_RESIZE);
                drawing.createPicture(anchor, wb.addPicture(toSmallJpeg(source), Workbook.PICTURE_TYPE_JPEG));
            } catch (IOException e) {
                log.warn("Loi doc anh nhan vien {}: {}", file, e.getMessage());
            }
        }
    }

    private static byte[] toSmallJpeg(BufferedImage source) throws IOException {
        int height = Math.min(PHOTO_MAX_HEIGHT, source.getHeight());
        int width = Math.max(1, source.getWidth() * height / source.getHeight());
        BufferedImage target = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = target.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.drawImage(source, 0, 0, width, height, Color.WHITE, null);
        } finally {
            g.dispose();
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(target, "jpg", out);
        return out.toByteArray();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ManageEmpPositionInsideDto> getInsideExperienceList(String personId) {
        log.info("Lay danh sach qua trinh noi bo, personId={}", personId);
        try {
            return mapper.selectInsideExperienceList(personId);
        } catch (Exception e) {
            log.error("Loi lay qua trinh noi bo, personId={}", personId, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ManageEmpPositionEmpInfoDto getEmpInfo(String personId) {
        log.info("Lay thong tin nhan vien cho popup qua trinh dieu dong, personId={}", personId);
        try {
            return mapper.selectEmpInfoById(personId);
        } catch (Exception e) {
            log.error("Loi lay thong tin nhan vien, personId={}", personId, e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public DeptPersonInfoDto getDeptPersonInfo(String empId) {
        log.info("Lay thong tin nhan su theo EMPID (viewDeptPersonalInfo), empId={}", empId);
        try {
            return mapper.selectDeptPersonInfoByEmpId(empId);
        } catch (Exception e) {
            log.error("Loi lay thong tin nhan su theo EMPID, empId={}", empId, e);
            throw e;
        }
    }
}
