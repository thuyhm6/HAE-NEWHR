package com.ait.evs.manage.service;

import com.ait.evs.manage.dto.EvsResumeDto;
import com.ait.evs.manage.dto.EvsResumeFileDto;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface EvsResumeService {
    List<EvsResumeDto> getList(EvsResumeDto params);
    EvsResumeDto getOne(String seq);
    void save(EvsResumeDto dto);
    void delete(String seq);
    List<EvsResumeDto> getEvsResumeList(EvsResumeDto params);

    /** Danh sách file đính kèm của đợt đánh giá. */
    List<EvsResumeFileDto> getFiles(String seq);

    /** Upload 1 file đính kèm cho đợt đánh giá (đợt phải đã lưu). */
    void uploadFile(String seq, MultipartFile file);

    /** Xóa (mềm) các file đính kèm của đợt đánh giá. */
    void deleteFiles(String seq, List<String> fileNos);
}
