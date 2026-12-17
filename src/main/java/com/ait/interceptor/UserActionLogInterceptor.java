package com.ait.interceptor;

import java.io.UnsupportedEncodingException;
import java.net.URI;
import java.net.URLDecoder;
import java.util.Date;
import java.util.Locale;
import java.util.regex.Pattern;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.lang.NonNull;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import com.ait.sy.loginInfo.dto.UserActionLogEntry;
import com.ait.sy.loginInfo.support.LoginSessionConstants;
import com.ait.sy.loginInfo.support.UserActionLogWriter;
import com.ait.util.IpUtil;

/**
 * Ghi nhật ký thao tác của người dùng đã đăng nhập (màn hình /sys/rightsManagement/viewLoginInfo).
 * <ul>
 * <li>Mỗi request tới controller (API hoặc trang view) của phiên có {@code loginInfoNo} -> 1 dòng SY_USER_ACTION_LOG.</li>
 * <li>Màn hình đang mở lấy từ header {@code X-Page-Url} (Angular gửi), không có thì lấy path của Referer.</li>
 * <li>Loại thao tác suy ra từ method + tên endpoint (save/delete/import/export...).</li>
 * <li>Bỏ qua các request kỹ thuật (i18n, csrf, menu, thông tin user...) để nhật ký gọn.</li>
 * </ul>
 * Không đọc request body (tránh lộ mật khẩu/dữ liệu nhạy cảm), chỉ lưu query string đã che tham số mật khẩu.
 */
@Component
public class UserActionLogInterceptor implements HandlerInterceptor {

    private static final Logger log = LoggerFactory.getLogger(UserActionLogInterceptor.class);

    private static final String ATTR_START = UserActionLogInterceptor.class.getName() + ".start";

    /** Endpoint Angular gọi khi chuyển màn hình (xem UserActionController). */
    public static final String PAGE_VIEW_URI = "/api/user-action/page-view";

    private static final String[] SKIP_PREFIXES = {
            "/api/i18n/", "/api/csrf-token", "/api/auth/me", "/api/menu-tree", "/api/dashboard/menu-tree",
            "/api/current-language", "/api/supported-languages", "/api/health", "/error", "/actuator/",
            "/ng/", "/assets/", "/static/", "/webjars/", "/favicon.ico", "/login", "/auth/login", "/api/auth/login",
            "/logout",
            // Shell tự gọi định kỳ (3 phút) - không phải thao tác của người dùng
            "/sy/syAffirm/api/pending-counts", "/sy/syAffirm/api/hrm-pending-counts" };

    private static final Pattern SECRET_PARAM = Pattern.compile(
            "((?:^|&)[^=&]*(?:password|passwd|pwd|token|secret)[^=&]*=)[^&]*", Pattern.CASE_INSENSITIVE);

    private static final Pattern DELETE_WORDS = Pattern.compile("delete|remove");
    private static final Pattern IMPORT_WORDS = Pattern.compile("import|upload");
    private static final Pattern EXPORT_WORDS = Pattern.compile("export|download|excel|print|template|report");
    private static final Pattern SAVE_WORDS = Pattern.compile(
            "save|insert|add|update|create|edit|modify|apply|submit|approve|reject|confirm|cancel|execute|process"
                    + "|reset|change|send|copy|calc|close|lock|batch|sync|generate|assign|move|register");

    @Autowired
    private UserActionLogWriter writer;

    @Value("${action-log.enabled:true}")
    private boolean enabled;

    @Override
    public boolean preHandle(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
            @NonNull Object handler) {
        if (enabled) {
            request.setAttribute(ATTR_START, System.currentTimeMillis());
        }
        return true;
    }

    @Override
    public void afterCompletion(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
            @NonNull Object handler, @Nullable Exception ex) {
        if (!enabled || !(handler instanceof HandlerMethod)) {
            return;
        }
        try {
            HttpSession session = request.getSession(false);
            if (session == null) {
                return;
            }
            Object loginNoAttr;
            try {
                loginNoAttr = session.getAttribute(LoginSessionConstants.ATTR_LOGIN_NO);
            } catch (IllegalStateException invalidated) {
                return; // session vừa bị invalidate (logout/lock) - đã ghi LOGOUT_DATE
            }
            if (!(loginNoAttr instanceof Long)) {
                return;
            }
            String uri = request.getRequestURI();
            String ctx = request.getContextPath();
            if (ctx != null && !ctx.isEmpty() && uri.startsWith(ctx)) {
                uri = uri.substring(ctx.length());
            }
            if (shouldSkip(uri)) {
                return;
            }

            UserActionLogEntry entry = new UserActionLogEntry();
            entry.setLoginNo((Long) loginNoAttr);
            entry.setSessionId(session.getId());
            Object adminId = session.getAttribute("adminID");
            entry.setPersonId(adminId != null ? adminId.toString() : null);
            entry.setActionDate(new Date());
            entry.setRequestUri(cut(uri, 500));
            entry.setHttpMethod(request.getMethod());
            entry.setActionType(resolveActionType(request.getMethod(), uri));
            entry.setPageUrl(cut(resolvePageUrl(request, uri), 300));
            entry.setQueryString(cut(maskQuery(request.getQueryString()), 2000));
            entry.setStatusCode(response.getStatus());
            Object start = request.getAttribute(ATTR_START);
            if (start instanceof Long) {
                entry.setDurationMs(System.currentTimeMillis() - (Long) start);
            }
            entry.setIp(IpUtil.getClientIpAddr(request));
            if (ex != null) {
                entry.setErrorMsg(cut(ex.getClass().getSimpleName() + ": " + ex.getMessage(), 1000));
            }
            writer.enqueue(entry);
        } catch (Exception e) {
            // Không bao giờ làm hỏng request vì lỗi ghi nhật ký.
            log.warn("[ActionLog] Không tạo được bản ghi thao tác: {}", e.getMessage());
        }
    }

    private static boolean shouldSkip(String uri) {
        for (String p : SKIP_PREFIXES) {
            if (uri.startsWith(p)) {
                return true;
            }
        }
        return false;
    }

    /** OPEN = mở màn hình; còn lại suy theo tên endpoint (phần sau /api/ nếu có). */
    static String resolveActionType(String method, String uri) {
        if (PAGE_VIEW_URI.equals(uri)) {
            return "OPEN";
        }
        int apiIdx = uri.indexOf("/api/");
        if (apiIdx < 0 && "GET".equalsIgnoreCase(method)) {
            return "OPEN"; // endpoint view (F5 / mở trực tiếp URL menu)
        }
        if ("DELETE".equalsIgnoreCase(method)) {
            return "DELETE";
        }
        String tail = (apiIdx >= 0 ? uri.substring(apiIdx + 5) : uri).toLowerCase(Locale.ROOT);
        // Ưu tiên tên action ở đoạn cuối (vd. /api/overTimeLimit/save -> save), bỏ đoạn toàn số (id).
        String[] parts = tail.split("/");
        String last = "";
        for (int i = parts.length - 1; i >= 0; i--) {
            if (!parts[i].isEmpty() && !parts[i].matches("\\d+")) {
                last = parts[i];
                break;
            }
        }
        String type = classify(method, last);
        return type != null ? type : (classify(method, tail) != null ? classify(method, tail)
                : ("GET".equalsIgnoreCase(method) ? "VIEW" : "OTHER"));
    }

    private static String classify(String method, String lower) {
        if (lower.isEmpty()) {
            return null;
        }
        if (DELETE_WORDS.matcher(lower).find()) {
            return "DELETE";
        }
        if (IMPORT_WORDS.matcher(lower).find()) {
            return "IMPORT";
        }
        if (EXPORT_WORDS.matcher(lower).find()) {
            return "EXPORT";
        }
        if (lower.contains("list") || lower.contains("search") || lower.startsWith("get")
                || lower.contains("query") || lower.contains("find") || lower.contains("detail")) {
            return "VIEW";
        }
        if (!"GET".equalsIgnoreCase(method) && SAVE_WORDS.matcher(lower).find()) {
            return "SAVE";
        }
        return null;
    }

    /** Màn hình: header X-Page-Url (Angular) -> path của Referer cùng host -> chính URI nếu là trang view. */
    private static String resolvePageUrl(HttpServletRequest request, String uri) {
        String page = request.getHeader(LoginSessionConstants.HEADER_PAGE_URL);
        if (PAGE_VIEW_URI.equals(uri)) {
            String param = request.getParameter("url");
            if (param != null && !param.isEmpty()) {
                page = param;
            }
        }
        if (page == null || page.isEmpty()) {
            if (uri.indexOf("/api/") < 0 && "GET".equalsIgnoreCase(request.getMethod())) {
                page = uri;
            } else {
                String referer = request.getHeader("Referer");
                if (referer != null && !referer.isEmpty()) {
                    try {
                        page = new URI(referer).getPath();
                    } catch (Exception ignore) {
                        page = null;
                    }
                }
            }
        }
        if (page == null) {
            return null;
        }
        int q = page.indexOf('?');
        if (q >= 0) {
            page = page.substring(0, q);
        }
        int h = page.indexOf('#');
        if (h >= 0) {
            page = page.substring(0, h);
        }
        if (page.startsWith("/ng/")) {
            page = page.substring(3);
        }
        return page;
    }

    private static String maskQuery(String qs) {
        if (qs == null || qs.isEmpty()) {
            return null;
        }
        // Che giá trị mật khẩu/token trước khi giải mã để không lệch cấu trúc a=b&c=d.
        String masked = SECRET_PARAM.matcher(qs).replaceAll("$1******");
        try {
            return URLDecoder.decode(masked, "UTF-8");
        } catch (UnsupportedEncodingException | IllegalArgumentException e) {
            return masked;
        }
    }

    private static String cut(String s, int max) {
        if (s == null) {
            return null;
        }
        return s.length() > max ? s.substring(0, max) : s;
    }
}
