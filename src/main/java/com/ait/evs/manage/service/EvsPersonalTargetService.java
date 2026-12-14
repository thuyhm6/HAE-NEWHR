package com.ait.evs.manage.service;

import com.ait.evs.manage.dto.EvsItemSstDto;
import com.ait.evs.manage.dto.EvsPersonalTargetDto;
import com.ait.evs.manage.dto.EvsPersonalTargetSaveRequest;

import java.util.List;

public interface EvsPersonalTargetService {

    EvsPersonalTargetDto getObjectInfo(EvsPersonalTargetDto params);

    List<EvsItemSstDto> getItemList(EvsItemSstDto params);

    void saveItem(EvsItemSstDto dto);

    void deleteItem(EvsItemSstDto dto);

    /** Lưu toàn bộ mục tiêu (xóa hết rồi thêm lại như addSSTEvsItem bản cũ); flag=1 thì gọi thực hiện. */
    void saveAll(EvsPersonalTargetSaveRequest request);
}
