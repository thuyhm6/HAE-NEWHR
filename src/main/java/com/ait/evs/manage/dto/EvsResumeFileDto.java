package com.ait.evs.manage.dto;

import lombok.Data;

/** File đính kèm của đợt đánh giá (ESS_FILE, APPLY_TYPE = 'EVS_RESUME', APPLY_NO = EVS_RESUME_INFO.SEQ). */
@Data
public class EvsResumeFileDto {

    private String fileNo;
    private String fileName;
}
