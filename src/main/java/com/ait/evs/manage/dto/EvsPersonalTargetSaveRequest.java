package com.ait.evs.manage.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * Request lưu toàn bộ mục tiêu cá nhân (viewRegPersonalTarget) - tương đương form
 * addRegPersonalTarget bản cũ: ITEM_* (chiến lược, ITEM_TYPE=1) + OP_ITEM_* (vận hành).
 */
@Data
public class EvsPersonalTargetSaveRequest {

    private String resumeSeq;
    private String evsObjectSeq;
    /** 0 = Lưu tạm thời, 1 = Thực hiện (gọi PR_MODIFY_OBJECT_ACTIVITY). */
    private String flag;
    private List<EvsItemSstDto> items = new ArrayList<>();
}
