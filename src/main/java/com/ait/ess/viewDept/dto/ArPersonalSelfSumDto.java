package com.ait.ess.viewDept.dto;

import lombok.Data;

/** Một dòng tổng hợp tình hình chấm công cá nhân (cột cố định như viewArPersonalSelfList.jsp dự án cũ). */
@Data
public class ArPersonalSelfSumDto {
    private String personId;
    private String empId;
    private String localName;
    private String deptName;
    /** Tổng các loại nghỉ (quy về ngày) */
    private String heji;
    /** 141456 - ngày */
    private String nianjia;
    /** 141454 - ngày */
    private String shijia;
    /** 141464 - ngày */
    private String yibanbingjia;
    /** 90000286 - ngày */
    private String haizibingjia;
    /** 90000287 - ngày */
    private String changqibingjia;
    /** 90000289 - ngày */
    private String gerenhunjia;
    /** 90000290 - ngày */
    private String haizihunjia;
    /** 90000288 - ngày */
    private String gongshangjia;
    /** 90000291 - ngày */
    private String youxinsangjia;
    /** 141461 - ngày */
    private String chanjia;
    /** 90000292 - ngày */
    private String peichanjia;
    /** 90000293 - ngày */
    private String burujia;
    /** 141460 - ngày */
    private String chanqianjianchajia;
    /** 90000294 - ngày */
    private String chuchai;
    /** 141441 - giờ */
    private String chidao;
    /** 141442 - giờ */
    private String zaotui;
    /** 141443 - ngày */
    private String kuanggong;

    /** Điều kiện lọc DD/MM/YYYY */
    private String startDate;
    private String endDate;
}
