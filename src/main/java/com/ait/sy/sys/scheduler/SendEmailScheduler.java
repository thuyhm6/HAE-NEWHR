package com.ait.sy.sys.scheduler;

import com.ait.sy.sys.service.SendEmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Job đồng bộ trạng thái phê duyệt từ Clever.
 * Mặc định BẬT (approval.sync.enabled=true, kể cả khi thiếu cấu hình); chỉ tắt khi đặt rõ approval.sync.enabled=false.
 */
@Component
@ConditionalOnProperty(name = "approval.sync.enabled", havingValue = "true", matchIfMissing = true)
public class SendEmailScheduler {

	private static final Logger log = LoggerFactory.getLogger(SendEmailScheduler.class);

	// Chống chạy đồng thời nếu lần trước chưa xong
	private final AtomicBoolean running = new AtomicBoolean(false);

	@Autowired
	private SendEmailService sendEmailService;


	/**
	 * Đồng bộ trạng thái phê duyệt từ Clever theo lịch approval.sync.cron (mặc định 10 phút/lần).
	 * Dùng cron (mốc cố định phút 0,10,20...) thay cho fixedRate để thời điểm chạy dễ đối chiếu log.
	 */
	@Scheduled(cron = "${approval.sync.cron:0 0/10 * * * *}")
	public void autoSynchronizationApprovalStatus() {
		if (!running.compareAndSet(false, true)) {
			log.warn("[SyncApprovalStatus] Lần chạy trước chưa hoàn tất, bỏ qua lần này.");
			return;
		}
		try {
			log.info("[SyncApprovalStatus] Bắt đầu đồng bộ trạng thái phê duyệt.");
			sendEmailService.synchronizationApprovalStatus();
			log.info("[SyncApprovalStatus] Hoàn tất đồng bộ trạng thái phê duyệt.");
		} catch (Exception e) {
			log.error("[SyncApprovalStatus] Lỗi không mong đợi khi đồng bộ trạng thái phê duyệt", e);
		} finally {
			running.set(false);
		}
	}
}
