package com.ait.org.orgManage.dto;

import java.util.List;

import javax.validation.constraints.NotEmpty;

import lombok.Data;

/** Danh sách SEQ (xóa nhiều dòng). */
@Data
public class OrgSeqListRequest {
    /** Phiên bản đang xem - dùng để chặn xóa khi phiên bản đã xác nhận. */
    private String resumeNo;
    @NotEmpty
    private List<String> seqs;
}
