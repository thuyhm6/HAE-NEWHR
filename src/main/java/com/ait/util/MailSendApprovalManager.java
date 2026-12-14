package com.ait.util;

import hanwha.neo.branch.ss.approval.axisws.ApprovalServiceProxy;
import hanwha.neo.branch.ss.approval.vo.ApprovalDocument;
import hanwha.neo.branch.ss.approval.vo.CancelApprovalDocument;
import hanwha.neo.branch.ss.approval.vo.ReceiverInfo;
import hanwha.neo.branch.ss.approval.vo.SignerInfo;
import hanwha.neo.branch.ss.approval.vo.WsApAttachFile;

import java.io.File;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import javax.activation.FileDataSource;
import javax.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.ait.sy.sys.mapper.SendEmailMapper;
import com.ait.sy.sys.service.SendEmailService;

/**
 * 审批信息邮箱发送
 * @author lipeng
 *
 */
@Service
public class MailSendApprovalManager {
	
	private static final Logger log = LoggerFactory.getLogger(MailSendApprovalManager.class);
			
	private String PASS = "通过";
	
	private String REJECT = "否决";

	@Autowired
	private MailManager mailManger;
    @Autowired
    private SendEmailMapper sendEmailMapper;
	@Autowired
    private SendEmailService sendEmailService;

	/** Thời gian tối đa request web chờ khóa gửi (giây); quá thời gian thì để job gửi lại xử lý. */
	private static final long SEND_LOCK_WAIT_SECONDS = 30;

	/**
	 * Khóa gửi đơn sang Cleverse: request lưu đơn và job gửi lại (ApprovalResendScheduler) cùng đọc
	 * các đơn SEND_EMAIL_FLAG = 0 → nếu chạy song song sẽ gửi trùng một đơn hai lần.
	 * Đọc danh sách + gửi + cập nhật cờ phải nằm trong cùng một lần giữ khóa.
	 */
	private final ReentrantLock sendLock = new ReentrantLock();

	/**
	 *  获取需要发送待审批信息的审批者，发送到eagleoffice
	 *  Gửi đơn vừa lưu (applyNo) hoặc mọi đơn chờ gửi (applyNo = null) của công ty trong session sang Cleverse.
	 * @param request
	 * @param applyNo
	 * @return boolean
	 */
	public boolean sendAffirmInfoEmailApproval(HttpServletRequest request, String applyNo){
		if (!mailManger.isApprovalSendEnabled()) {
			log.debug("[Clever] Bỏ qua gửi phê duyệt APPLY_NO={} (cleverse.approval.send-flag != 1)", applyNo);
			return false;
		}
		boolean locked = false;
		try {
			locked = sendLock.tryLock(SEND_LOCK_WAIT_SECONDS, TimeUnit.SECONDS);
			if (!locked) {
				// Không chặn người dùng lâu: đơn vẫn SEND_EMAIL_FLAG = 0, job gửi lại sẽ gửi sau
				log.warn("[Clever] Đang có tiến trình gửi khác, tạm bỏ qua APPLY_NO={} (job gửi lại sẽ xử lý)", applyNo);
				return false;
			}
			// cpnyId = null → LanguageParameterInterceptor lấy công ty từ session
			sendList(sendEmailService.getAffirmInfoEmailApproval(applyNo, null, null));
			return true;
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
			log.warn("[Clever] Bị ngắt khi chờ khóa gửi APPLY_NO={}", applyNo);
			return false;
		} catch (Exception e) {
			log.error("[Clever] Lỗi gửi phê duyệt APPLY_NO={}", applyNo, e);
			return false;
		} finally {
			if (locked) {
				sendLock.unlock();
			}
		}
	}

	/**
	 * Gửi lại các đơn còn SEND_EMAIL_FLAG = 0 (lúc lưu bị lỗi kết nối Cleverse) - gọi từ ApprovalResendScheduler.
	 * Mỗi đơn giữ khóa riêng và đọc lại theo APPLY_NO để không gửi trùng với request web,
	 * đồng thời không giữ khóa suốt cả lô (Cleverse chậm sẽ chặn người dùng lưu đơn).
	 * @param cpnyId     công ty (job không có session)
	 * @param resendDays chỉ lấy đơn tạo trong N ngày gần đây
	 * @return số đơn gửi thành công
	 */
	public int resendPendingApprovals(String cpnyId, Integer resendDays) {
		if (!mailManger.isApprovalSendEnabled()) {
			log.info("[ApprovalResend] Bỏ qua (cleverse.approval.send-flag != 1)");
			return 0;
		}
		List<String> applyNos = sendEmailService.getWaitSendApplyNoList(cpnyId, resendDays);
		if (applyNos == null || applyNos.isEmpty()) {
			log.info("[ApprovalResend] Không có đơn nào chờ gửi lại.");
			return 0;
		}
		log.info("[ApprovalResend] {} đơn chờ gửi lại: {}", applyNos.size(), applyNos);
		int sent = 0;
		for (String applyNo : applyNos) {
			sendLock.lock();
			try {
				sent += sendList(sendEmailService.getAffirmInfoEmailApproval(applyNo, cpnyId, resendDays));
			} catch (Exception e) {
				log.error("[ApprovalResend] Lỗi gửi lại APPLY_NO={}", applyNo, e);
			} finally {
				sendLock.unlock();
			}
		}
		log.info("[ApprovalResend] Đã gửi lại {}/{} đơn.", sent, applyNos.size());
		return sent;
	}

	/**
	 * Gửi danh sách đơn đã dựng nội dung sang Cleverse, gửi thành công thì đánh dấu SEND_EMAIL_FLAG = 1.
	 * @return số đơn gửi thành công
	 */
	@SuppressWarnings("unchecked")
	private int sendList(List<Object> sendList) {
		int sent = 0;
		if (sendList == null) {
			return sent;
		}
		for (Object item : sendList) {
			Map<String, Object> approvalMap = (Map<String, Object>) item;
			String sentApplyNo = String.valueOf(approvalMap.get("APPLY_NO"));
			List<Object> approverList = (List<Object>) approvalMap.get("affirmList");
			List<Object> receiverList = (List<Object>) approvalMap.get("receiverList");
			List<Object> fileList = (List<Object>) approvalMap.get("fileList");
			String title = (String) approvalMap.get("TITLE");
			String content = (String) approvalMap.get("content");
			String misDocId = (String) approvalMap.get("MISDOCID");
			if (this.sendApproval(title, content, misDocId, approverList, receiverList, fileList)) {
				this.sendEmailMapper.updateApplySendFlag(sentApplyNo);
				log.info("[Clever] Đã gửi phê duyệt APPLY_NO={}, MISDOCID={}", sentApplyNo, misDocId);
				sent++;
			} else {
				log.warn("[Clever] Gửi phê duyệt thất bại APPLY_NO={}, MISDOCID={} (sẽ gửi lại sau)", sentApplyNo, misDocId);
			}
		}
		return sent;
	}


	
	/** Hủy trên EagleOffice các đơn chờ duyệt theo danh sách APPLY_NO (bản dùng cho API JSON). */
	@SuppressWarnings("unchecked")
	public boolean cancelMailApprovalInfo(List<String> applyNos){
		boolean resultBool = false;
		if(mailManger.isApprovalSendEnabled()){
			List<Object> cacelList = sendEmailService.getNeedCancelApprovalInfo(applyNos);
			if(cacelList != null){
				for(int i=0;i<cacelList.size();i++){
					Map<String, Object> cancelMap = (Map<String, Object>) cacelList.get(i);
					this.cancelApproval((String) cancelMap.get("MISDOCID"), " ");
				}
				resultBool = true;
			}
		}
		return resultBool;
	}

	/**
	 *  获取需要到eagleoffice取消的待审批信息
	 * @param request
	 * @param response
	 * @return boolean
	 */
	@SuppressWarnings("unchecked")
	public boolean cancelMailApprovalInfo(HttpServletRequest request,String type){
		boolean resultBool = false;
		if(mailManger.isApprovalSendEnabled()){
			List<Object> cacelList = sendEmailService.getNeedCancelApprovalInfo(request,type);
			if(cacelList != null){
				for(int i=0;i<cacelList.size();i++){
					Map<String, Object> cancelMap = (Map<String, Object>) cacelList.get(i);
					String misDocId = (String) cancelMap.get("MISDOCID");
					String comment = " ";//(String) cancelMap.get("REMARK")
					this.cancelApproval(misDocId, comment);
				}
				resultBool = true;
			}
		}
		return resultBool;
	}
	
	/**
	 *  获取需要到eagleoffice取消的已审批信息(hr system已审批结束的信息)
	 * @param request
	 * @param response
	 * @return boolean
	 */
	@SuppressWarnings("unchecked")
	public boolean cancelMailApprovaledInfo(List<String> applyNos){
		boolean resultBool = false;
		if(mailManger.isApprovalSendEnabled()){
			List<Object> cacelList = sendEmailService.getNeedCancelApprovaledInfo(applyNos);
			if(cacelList != null){
				for(int i=0;i<cacelList.size();i++){
					Map<String, Object> cancelMap = (Map<String, Object>) cacelList.get(i);
					String misDocId = (String) cancelMap.get("MISDOCID");
					String comment = "Approval in the HR system has been completed!";
					this.cancelApproval(misDocId, comment);
				}
				resultBool = true;
			}
		}
		return resultBool;
	}
    
	/**
	 * 取消发送到eagleoffice的待审批信息，true:成功;false:失败
	 * @param misDocId	eagleoffice主键标识
	 * @param content	内容
	 * @return result   true(成功)/false(失败)
	 * @throws Exception 
	 */
	public boolean cancelApproval(String misDocId,String comment) {
		boolean result = false;
		if(mailManger.isApprovalSendEnabled()){
			try{
	            String message = "";
				
				ApprovalServiceProxy approvalServiceProxy = mailManger.getApprovalServiceProxy();
				
				CancelApprovalDocument celDoc = new CancelApprovalDocument();
				
				celDoc.setSystemId("HAE_VHR");					//由9位数字、英文组成的系统的固有模式
				celDoc.setMisDocId("HAEVHR_001_" + misDocId);	//由数字、英文组成的 “裁决文件固有的key”
				celDoc.setComment(comment);
				
				message = approvalServiceProxy.cancelApproval(celDoc);
				
				result = true;
			} catch(Exception e){
				log.error("取消申请操作异常:",e);
				result = false;
			}
		}
		return result;
	}
	
	/**
	 * 发送审批信息到eagleoffice，true:成功;false:失败
	 * @param title		标题
	 * @param content	内容
	 * @param address	收件人地址
	 * @return result   true(成功)/false(失败)
	 * @throws Exception 
	 */
	@SuppressWarnings("unchecked")
	public boolean sendApproval(String title,String content,String misDocId,List<Object> approverList,List<Object> receiverList,List<Object> fileList) {
		boolean result = false;
		try{
            String message = "";
			
			ApprovalServiceProxy approvalServiceProxy = mailManger.getApprovalServiceProxy();
			
			ApprovalDocument apprDoc =	new ApprovalDocument();
			apprDoc.setTitle(title);         //裁决题目
			apprDoc.setBodyContent(content);					 //裁决正文
			apprDoc.setBodyContentType(1);					 //正文类型( 1 : html, 2 : mht, default : 1 ）
			apprDoc.setMisDocId("HAEVHR_001_"+misDocId);     //由数字、英文组成的 “裁决文件固有的key”
			apprDoc.setSystemId("HAE_VHR");                  //由9位数字、英文组成的系统的固有模式
			apprDoc.setCompanyId("D11");					 //公司ID   COMPCD：D11   CORPCD：EB08
			apprDoc.setFlowCase("customized");               //审批流程类型  customized定制的必须传入signerInfos参数
			
			SignerInfo signerInfo;
			SignerInfo[] signerInfos = new SignerInfo[approverList == null ? 0:approverList.size()];
			ReceiverInfo receiverInfo;
			ReceiverInfo[] receiverInfos = new ReceiverInfo[receiverList == null ? 0:receiverList.size()];
			if(approverList != null){
				for(int i=0;i<approverList.size();i++){
                    Map<String, Object> approvalMap = (Map<String, Object>) approverList.get(i);
						signerInfo = new SignerInfo();
						signerInfo.setAssignType(Integer.parseInt(approvalMap.get("ASSIGN_TYPE").toString()));	//审批者审批类型 0:기안提案, 1:결재裁决, 2:협조결재裁决协助, 9:결재참조参照裁决 
						//hms 2019/10 AFFIRM_LEVEL_FORMAT
						signerInfo.setSequence(Integer.parseInt(approvalMap.get("AFFIRM_LEVEL").toString()));	//裁决顺序 （如果是并列的情况，一定要有相同的顺序，而上级的裁决必须要达到0，裁决及协助的顺序必须是第一的） 
						signerInfo.setUserkey((String)approvalMap.get("Userkey"));								//审批者userKey 如果不是..UseUserId方法   必须填写
						signerInfo.setUserId("");                        										//审批者userID	 如果是..UseUserId方法   必须填写
						signerInfo.setDelegeted(false);															//是否批准者代理
						signerInfo.setNotRemovable(true);														//不能在裁决程序上删除
						signerInfo.setNotEditable(true);														//是否不可能修正裁决程序上的“参与者”形态
						signerInfos[i] = signerInfo;
				}
			}
			if(receiverList != null){
				for(int i=0;i<receiverList.size();i++){
					Map<String, Object> receiverMap = (Map<String, Object>) receiverList.get(i);
						receiverInfo = new ReceiverInfo();
						receiverInfo.setRoleType(receiverMap.get("RECEIVER_TYPE").toString());					//通知者类型 referer:通告, receiver:接收
						receiverInfo.setReceiverKey((String)receiverMap.get("Userkey"));						//通知者userKey 如果不是..UseUserId方法   必须填写
						receiverInfo.setReceiverId("");															//通知者userID	 如果是..UseUserId方法   必须填写
						receiverInfos[i] = receiverInfo;
				}
			}
            
			apprDoc.setSignerInfos(signerInfos);
			apprDoc.setReceiverInfos(receiverInfos);
			
			/*附件添加*/
			WsApAttachFile file;
			WsApAttachFile[] attachFiles = new WsApAttachFile[fileList == null ? 0:fileList.size()];
			if(fileList != null){
				for(int i=0;i<fileList.size();i++){
					Map<String, Object> fileMap = (Map<String, Object>) fileList.get(i);
					file = new WsApAttachFile();
					file.setFileName((String)fileMap.get("FILE_NAME"));
					file.setSeqID(i);
					File uploadFile = new File((String)fileMap.get("FILE_URL"));
					FileDataSource fds = new FileDataSource(uploadFile);
					javax.activation.DataHandler dh = new javax.activation.DataHandler(fds);
					file.setFileInfo(dh);
					file.setFileSize(uploadFile.length()+"");
					attachFiles[i] = file;
				}
				
			}
			apprDoc.setAttachfiles(attachFiles);             
			/*********/
			message = approvalServiceProxy.submitApproval(apprDoc);
			result = true;
		} catch(Exception e){
			log.error("审批邮件发送异常:",e);
			result = false;
		}
		return result;
	}
	


}
