package com.ait.pa.salaryCanShu.service.impl;

import com.ait.exception.BusinessException;
import com.ait.pa.salaryCanShu.dto.PaHaoFengAddRequest;
import com.ait.pa.salaryCanShu.dto.PaHaoFengDto;
import com.ait.pa.salaryCanShu.dto.PaHaoFengPayStepDto;
import com.ait.pa.salaryCanShu.dto.PaHaoFengSaveRequest;
import com.ait.pa.salaryCanShu.mapper.PaHaoFengMapper;
import com.ait.pa.salaryCanShu.service.PaHaoFengService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Bậc lương - port từ SalaryCanShuSerImp (viewHaoFengSetListfenye, addHaoFengGuanLiInfo,
 * updateHaoFengSheZhiInfo, deleteHaoFengSheZhiInfo, viewHaoFeng) dự án cũ.
 */
@Service
public class PaHaoFengServiceImpl implements PaHaoFengService {

    private static final Logger log = LoggerFactory.getLogger(PaHaoFengServiceImpl.class);

    /** Key thông báo trùng (bản cũ dùng pa.salary.canShu.riyueshenjiao / GuangMingLeiLuo - nội dung vi_VN còn tiếng Trung). */
    public static final String MSG_DUPLICATE = "hfs.msg.duplicate";

    @Autowired
    private PaHaoFengMapper mapper;

    @Override
    @Transactional(readOnly = true)
    public List<PaHaoFengDto> getList(PaHaoFengDto params) {
        try {
            List<PaHaoFengDto> list = mapper.selectHaoFengList(params);
            log.info("Lấy danh sách bậc lương: postGradeNo={}, payStep={}, activity={}, size={}",
                    params.getSearchPostGradeNo(), params.getSearchPayStep(), params.getSearchActivity(), list.size());
            return list;
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách bậc lương: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaHaoFengPayStepDto> getPayStepList(String postGradeNo) {
        try {
            return mapper.selectPayStepList(postGradeNo);
        } catch (Exception e) {
            log.error("Lỗi khi lấy danh sách bậc lương của chức vụ {}: {}", postGradeNo, e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void add(PaHaoFengAddRequest request) throws BusinessException {
        try {
            if (mapper.countDuplicate(request) > 0) {
                throw new BusinessException(MSG_DUPLICATE, "Bậc lương của chức vụ trong tháng bắt đầu này đã tồn tại.");
            }
            mapper.insertHaoFeng(request);
            log.info("Thêm bậc lương: postGradeNo={}, payStep={}, startMonth={}",
                    request.getPostGradeNo(), request.getPayStep(), request.getStartMonth());
        } catch (BusinessException e) {
            log.warn("Thêm bậc lương bị từ chối: {}", e.getMessage());
            throw e;
        } catch (DuplicateKeyException e) {
            log.warn("Thêm bậc lương trùng khóa: {}", e.getMessage());
            throw new BusinessException(MSG_DUPLICATE, "Bậc lương của chức vụ trong tháng bắt đầu này đã tồn tại.", e);
        } catch (Exception e) {
            log.error("Lỗi khi thêm bậc lương: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int save(PaHaoFengSaveRequest request) throws BusinessException {
        try {
            int count = 0;
            for (PaHaoFengSaveRequest.Item item : request.getItems()) {
                if (item.getEndMonth() != null && !item.getEndMonth().isEmpty()
                        && toYyyyMm(item.getEndMonth()).compareTo(toYyyyMm(item.getStartMonth())) < 0) {
                    throw new BusinessException("alert.message.pa.insurance.endMonthIsBeforeStartDate",
                            "Tháng kết thúc không được sớm hơn tháng bắt đầu.");
                }
                count += mapper.updateHaoFeng(item);
            }
            log.info("Lưu bậc lương: {} dòng", count);
            return count;
        } catch (BusinessException e) {
            log.warn("Lưu bậc lương bị từ chối: {}", e.getMessage());
            throw e;
        } catch (DuplicateKeyException e) {
            log.warn("Lưu bậc lương trùng khóa: {}", e.getMessage());
            throw new BusinessException(MSG_DUPLICATE, "Bậc lương của chức vụ trong tháng bắt đầu này đã tồn tại.", e);
        } catch (Exception e) {
            log.error("Lỗi khi lưu bậc lương: {}", e.getMessage(), e);
            throw e;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int disable(List<Long> seqs) {
        try {
            int count = mapper.disableHaoFeng(seqs);
            log.info("Ngừng sử dụng bậc lương: seqs={}, updated={}", seqs, count);
            return count;
        } catch (Exception e) {
            log.error("Lỗi khi ngừng sử dụng bậc lương seqs={}: {}", seqs, e.getMessage(), e);
            throw e;
        }
    }

    /** MMYYYY -> YYYYMM để so sánh (giống startMonth.substr(2,4)+startMonth.substr(0,2) bản cũ). */
    private static String toYyyyMm(String mmYyyy) {
        return mmYyyy.substring(2) + mmYyyy.substring(0, 2);
    }
}
