package com.ait.sy.sys.scheduler;

import com.ait.util.MailSendApprovalManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Job gửi lại sang Cleverse các đơn còn SEND_EMAIL_FLAG = 0 (lúc người dùng lưu đơn bị mất kết nối Cleverse,
 * hoặc request lưu đơn không lấy được khóa gửi). Tham khảo HVV-VHR CleverseApprovalScheduler#resendPendingApply.
 * Mặc định BẬT (approval.resend.enabled=true, kể cả khi thiếu cấu hình); chỉ tắt khi đặt rõ approval.resend.enabled=false.
 */
@Component
@ConditionalOnProperty(name = "approval.resend.enabled", havingValue = "true", matchIfMissing = true)
public class ApprovalResendScheduler {

    private static final Logger log = LoggerFactory.getLogger(ApprovalResendScheduler.class);

    // Chống chạy chồng nếu lần trước chưa xong (Cleverse chậm)
    private final AtomicBoolean running = new AtomicBoolean(false);

    @Autowired
    private MailSendApprovalManager mailSendApprovalManager;

    @Value("${approval.resend.cpny-id:HAE}")
    private String cpnyId;

    @Value("${approval.resend.days:7}")
    private Integer resendDays;

    /**
     * Gửi lại đơn chờ theo lịch approval.resend.cron (mặc định 30 phút/lần, phút 5 và 35).
     */
    @Scheduled(cron = "${approval.resend.cron:0 5/30 * * * *}")
    public void resendPendingApprovals() {
        if (!running.compareAndSet(false, true)) {
            log.warn("[ApprovalResend] Lần chạy trước chưa hoàn tất, bỏ qua lần này.");
            return;
        }
        try {
            log.info("[ApprovalResend] Bắt đầu gửi lại đơn chờ (cpnyId={}, {} ngày gần đây).", cpnyId, resendDays);
            int sent = mailSendApprovalManager.resendPendingApprovals(cpnyId, resendDays);
            log.info("[ApprovalResend] Hoàn tất, gửi lại thành công {} đơn.", sent);
        } catch (Exception e) {
            log.error("[ApprovalResend] Lỗi không mong đợi khi gửi lại đơn chờ", e);
        } finally {
            running.set(false);
        }
    }
}
