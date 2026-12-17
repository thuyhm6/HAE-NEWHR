package com.ait.sy.loginInfo.support;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.atomic.AtomicLong;

import javax.annotation.PreDestroy;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.ait.sy.loginInfo.dto.UserActionLogEntry;
import com.ait.sy.loginInfo.mapper.LoginInfoMapper;

/**
 * Ghi nhật ký thao tác bất đồng bộ: interceptor chỉ đưa bản ghi vào hàng đợi (không chờ DB),
 * job chạy mỗi 3 giây ghi theo lô xuống SY_USER_ACTION_LOG và cập nhật SY_LOGIN_INFO.LAST_ACCESS_DATE.
 * Hàng đợi đầy (DB chậm/mất kết nối) thì bỏ bớt bản ghi mới thay vì làm chậm/lỗi request của người dùng.
 */
@Component
public class UserActionLogWriter {

    private static final Logger log = LoggerFactory.getLogger(UserActionLogWriter.class);

    private static final int QUEUE_CAPACITY = 20000;
    private static final int BATCH_SIZE = 500;

    private final LinkedBlockingQueue<UserActionLogEntry> queue = new LinkedBlockingQueue<>(QUEUE_CAPACITY);
    private final AtomicLong dropped = new AtomicLong();

    @Autowired
    private LoginInfoMapper mapper;

    @Value("${action-log.retention-days:180}")
    private int retentionDays;

    /** Đưa bản ghi vào hàng đợi; trả false nếu hàng đợi đầy. */
    public boolean enqueue(UserActionLogEntry entry) {
        boolean ok = queue.offer(entry);
        if (!ok) {
            long n = dropped.incrementAndGet();
            if (n % 1000 == 1) {
                log.warn("[ActionLog] Hàng đợi đầy, đã bỏ {} bản ghi thao tác", n);
            }
        }
        return ok;
    }

    @Scheduled(fixedDelay = 3000, initialDelay = 10000)
    public void flush() {
        while (!queue.isEmpty()) {
            List<UserActionLogEntry> batch = new ArrayList<>(BATCH_SIZE);
            queue.drainTo(batch, BATCH_SIZE);
            if (batch.isEmpty()) {
                return;
            }
            writeBatch(batch);
        }
    }

    private void writeBatch(List<UserActionLogEntry> batch) {
        Set<Long> loginNos = new LinkedHashSet<>();
        int ok = 0;
        for (UserActionLogEntry entry : batch) {
            try {
                mapper.insertActionLog(entry);
                ok++;
                if (entry.getLoginNo() != null) {
                    loginNos.add(entry.getLoginNo());
                }
            } catch (Exception e) {
                // Lỗi 1 dòng (vd. chưa chạy script migration) không chặn các dòng sau; chỉ log ngắn gọn.
                log.error("[ActionLog] Không ghi được thao tác uri={}: {}", entry.getRequestUri(), e.getMessage());
                if (ok == 0) {
                    log.debug("[ActionLog] Chi tiết lỗi", e);
                }
            }
        }
        for (Long loginNo : loginNos) {
            try {
                mapper.updateLastAccess(loginNo);
            } catch (Exception e) {
                log.error("[ActionLog] Không cập nhật được LAST_ACCESS_DATE loginNo={}: {}", loginNo, e.getMessage());
            }
        }
        log.debug("[ActionLog] Đã ghi {}/{} thao tác", ok, batch.size());
    }

    /** Xóa nhật ký cũ hơn action-log.retention-days ngày (0 = không xóa) - 02:30 hàng ngày. */
    @Scheduled(cron = "0 30 2 * * *")
    public void purgeOldLogs() {
        if (retentionDays <= 0) {
            return;
        }
        try {
            int n = mapper.deleteActionLogBefore(retentionDays);
            log.info("[ActionLog] Đã xóa {} thao tác cũ hơn {} ngày", n, retentionDays);
        } catch (Exception e) {
            log.error("[ActionLog] Lỗi xóa nhật ký thao tác cũ", e);
        }
    }

    /** Ghi nốt hàng đợi khi tắt ứng dụng. */
    @PreDestroy
    public void shutdown() {
        try {
            flush();
        } catch (Exception e) {
            log.error("[ActionLog] Lỗi ghi nhật ký khi tắt ứng dụng", e);
        }
    }
}
