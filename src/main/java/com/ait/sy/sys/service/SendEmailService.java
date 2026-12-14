package com.ait.sy.sys.service;

import java.util.List;

import javax.servlet.http.HttpServletRequest;

public interface SendEmailService {
	
	
	public List<Object> getAffirmInfoEmailApproval(HttpServletRequest request, String applyNo);

	/**
	 * Dựng nội dung các đơn chờ gửi Cleverse (SEND_EMAIL_FLAG = 0).
	 * @param applyNo    null = mọi đơn chờ gửi
	 * @param cpnyId     null = lấy theo session (LanguageParameterInterceptor); job không có session phải truyền
	 * @param resendDays null = không giới hạn; N = chỉ đơn tạo trong N ngày gần đây
	 */
	public List<Object> getAffirmInfoEmailApproval(String applyNo, String cpnyId, Integer resendDays);

	/** APPLY_NO các đơn chờ gửi Cleverse trong N ngày gần đây (dùng cho job gửi lại). */
	public List<String> getWaitSendApplyNoList(String cpnyId, Integer resendDays);
	
	/**
	 * 获取需要在eagleoffice里面取消申请的信息
	 */
	public List<Object> getNeedCancelApprovalInfo(HttpServletRequest request,String type);

	/** Như trên nhưng nhận trực tiếp danh sách APPLY_NO (dùng cho API JSON). */
	public List<Object> getNeedCancelApprovalInfo(List<String> applyNos);
	
	public void synchronizationApprovalStatus();
	
	public List<Object> getNeedCancelApprovaledInfo(List<String> applyNos);
	//<!-- 2018/07 End EagleOffice 连接HR System -->
}

