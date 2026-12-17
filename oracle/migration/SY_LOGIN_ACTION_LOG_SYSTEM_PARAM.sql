/******************************************************************************
  Quản lý thông tin đăng nhập + nhật ký thao tác (/sys/rightsManagement/viewLoginInfo)
  và Tham số hệ thống (/sys/essParam/viewEssParamList).

  Chạy 1 lần TRƯỚC khi deploy bản mới.

  KHÔNG ẢNH HƯỞNG DỰ ÁN CŨ (Hanwha_HAE dùng chung DB):
  - SY_LOGIN_INFO chỉ THÊM cột (nullable); câu INSERT "addLoginInfo" của dự án cũ có liệt kê cột nên vẫn chạy.
    Bản ghi đăng nhập từ dự án cũ có SESSION_ID = NULL -> màn hình hiển thị trạng thái "Hệ thống cũ".
  - SY_USER_ACTION_LOG, SY_SYSTEM_PARAM là bảng mới, dự án cũ không dùng.
******************************************************************************/

-- ── 1. SY_LOGIN_INFO: thêm thông tin phiên ──────────────────────────────────
ALTER TABLE SY_LOGIN_INFO ADD (
    SESSION_ID       VARCHAR2(100),
    USER_AGENT       VARCHAR2(500),
    LAST_ACCESS_DATE DATE,
    LOGOUT_DATE      DATE,
    LOGOUT_TYPE      VARCHAR2(20)
);
COMMENT ON COLUMN SY_LOGIN_INFO.SESSION_ID       IS 'HttpSession id (dự án mới)';
COMMENT ON COLUMN SY_LOGIN_INFO.USER_AGENT       IS 'Trình duyệt đăng nhập';
COMMENT ON COLUMN SY_LOGIN_INFO.LAST_ACCESS_DATE IS 'Thời điểm thao tác cuối trong phiên';
COMMENT ON COLUMN SY_LOGIN_INFO.LOGOUT_DATE      IS 'Thời điểm kết thúc phiên';
COMMENT ON COLUMN SY_LOGIN_INFO.LOGOUT_TYPE      IS 'LOGOUT | LOCK | TIMEOUT';

-- Bỏ qua lỗi ORA-01408 nếu index đã tồn tại.
CREATE INDEX IDX_SY_LOGIN_INFO_DATE ON SY_LOGIN_INFO (LOGIN_DATE);
CREATE INDEX IDX_SY_LOGIN_INFO_PERSON ON SY_LOGIN_INFO (PERSON_ID, LOGIN_DATE);

-- ── 2. SY_USER_ACTION_LOG: thao tác của người dùng trong từng phiên ──────────
CREATE TABLE SY_USER_ACTION_LOG (
    LOG_NO        NUMBER         NOT NULL,
    LOGIN_NO      NUMBER,
    SESSION_ID    VARCHAR2(100),
    PERSON_ID     VARCHAR2(50),
    ACTION_DATE   DATE           DEFAULT SYSDATE NOT NULL,
    PAGE_URL      VARCHAR2(300),
    REQUEST_URI   VARCHAR2(500),
    HTTP_METHOD   VARCHAR2(10),
    ACTION_TYPE   VARCHAR2(20),
    QUERY_STRING  VARCHAR2(2000),
    STATUS_CODE   NUMBER(4),
    DURATION_MS   NUMBER(10),
    IP            VARCHAR2(50),
    ERROR_MSG     VARCHAR2(1000),
    CONSTRAINT PK_SY_USER_ACTION_LOG PRIMARY KEY (LOG_NO)
);
COMMENT ON TABLE  SY_USER_ACTION_LOG              IS 'Nhật ký thao tác người dùng theo phiên đăng nhập';
COMMENT ON COLUMN SY_USER_ACTION_LOG.LOGIN_NO     IS 'SY_LOGIN_INFO.NO của phiên';
COMMENT ON COLUMN SY_USER_ACTION_LOG.PERSON_ID    IS 'Người thực hiện (adminID trong session - khác người đăng nhập khi dùng Đổi người dùng ESS)';
COMMENT ON COLUMN SY_USER_ACTION_LOG.PAGE_URL     IS 'Đường dẫn màn hình Angular lúc thao tác (= SY_MENU.MENU_URL)';
COMMENT ON COLUMN SY_USER_ACTION_LOG.ACTION_TYPE  IS 'OPEN | VIEW | SAVE | DELETE | IMPORT | EXPORT | OTHER';

CREATE SEQUENCE SY_USER_ACTION_LOG_SEQ START WITH 1 INCREMENT BY 1 CACHE 100 NOCYCLE;

CREATE INDEX IDX_SY_USER_ACTION_LOG_LOGIN ON SY_USER_ACTION_LOG (LOGIN_NO, ACTION_DATE);
CREATE INDEX IDX_SY_USER_ACTION_LOG_DATE  ON SY_USER_ACTION_LOG (ACTION_DATE);

-- ── 3. SY_SYSTEM_PARAM: tham số hệ thống, nạp vào Spring Environment khi khởi động ──
-- PARAM_VALUE NULL = dùng giá trị trong application.properties / biến môi trường.
-- PARAM_VALUE có giá trị và USE_YN = 'Y' -> GHI ĐÈ application.properties lẫn biến môi trường (áp dụng sau khi khởi động lại).
CREATE TABLE SY_SYSTEM_PARAM (
    PARAM_KEY     VARCHAR2(100)  NOT NULL,
    PARAM_GROUP   VARCHAR2(30)   NOT NULL,
    PARAM_NAME    VARCHAR2(200),
    PARAM_VALUE   VARCHAR2(1000),
    VALUE_TYPE    VARCHAR2(20)   DEFAULT 'TEXT' NOT NULL,
    IS_SECRET     CHAR(1)        DEFAULT 'N' NOT NULL,
    USE_YN        CHAR(1)        DEFAULT 'Y' NOT NULL,
    DESCRIPTION   VARCHAR2(1000),
    ORDER_NO      NUMBER(5),
    CREATE_DATE   DATE           DEFAULT SYSDATE,
    CREATED_BY    VARCHAR2(50),
    UPDATE_DATE   DATE,
    UPDATED_BY    VARCHAR2(50),
    UPDATE_IP     VARCHAR2(50),
    CONSTRAINT PK_SY_SYSTEM_PARAM PRIMARY KEY (PARAM_KEY)
);
COMMENT ON TABLE  SY_SYSTEM_PARAM             IS 'Tham số hệ thống (Cleverse, máy quẹt thẻ, mail, nhật ký) - áp dụng khi khởi động lại';
COMMENT ON COLUMN SY_SYSTEM_PARAM.PARAM_KEY   IS 'Tên property Spring (vd. cleverse.attendance.endpoint)';
COMMENT ON COLUMN SY_SYSTEM_PARAM.PARAM_GROUP IS 'CLEVERSE | APPROVAL | MAIL | CARD | LOG';
COMMENT ON COLUMN SY_SYSTEM_PARAM.VALUE_TYPE  IS 'TEXT | URL | NUMBER | BOOLEAN | FLAG(0/1) | CRON | PASSWORD';
COMMENT ON COLUMN SY_SYSTEM_PARAM.IS_SECRET   IS 'Y = không trả giá trị về màn hình';

-- Dữ liệu mẫu: PARAM_VALUE để NULL (giữ nguyên cấu hình hiện tại), người dùng nhập trên màn hình khi cần đổi.
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('cleverse.attendance.endpoint', 'CLEVERSE', 'Endpoint WS chấm công Cleverse', 'URL', 'N', 10, 'Dev: https://epdev.cleverse.kr/soap/org/neoHrWs - Prod: https://ep.cleverse.hanwha.com/soap/org/neoHrWs');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('cleverse.trust-all', 'CLEVERSE', 'Bỏ qua kiểm tra chứng chỉ SSL (TLSv1.2)', 'BOOLEAN', 'N', 20, 'true = đăng ký TLS12SocketFactory cho Axis');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('cleverse.test-api.enabled', 'CLEVERSE', 'Bật API test gửi chấm công lên Cleverse', 'BOOLEAN', 'N', 30, 'Chỉ bật khi test, production để false');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('cleverse.approval.send-flag', 'APPROVAL', 'Gửi/hủy/lấy trạng thái đơn trên Cleverse', 'FLAG', 'N', 110, '1 = gửi, 0 = bỏ qua toàn bộ (máy dev/test phải để 0)');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('cleverse.approval.endpoint', 'APPROVAL', 'Endpoint WS phê duyệt (ApprovalService)', 'URL', 'N', 120, NULL);
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('cleverse.approval.org-endpoint', 'APPROVAL', 'Endpoint WS tổ chức (neoOrgWs)', 'URL', 'N', 130, NULL);
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('cleverse.approval.slo-endpoint', 'APPROVAL', 'Endpoint đăng xuất SSO (neoslo)', 'URL', 'N', 140, NULL);
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('cleverse.approval.health-check-empid', 'APPROVAL', 'Mã NV kiểm tra kết nối Org WS', 'TEXT', 'N', 150, 'Dùng kiểm tra kết nối trước khi gửi đơn');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('approval.sync.enabled', 'APPROVAL', 'Bật job đồng bộ trạng thái phê duyệt', 'BOOLEAN', 'N', 160, 'SendEmailScheduler');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('approval.sync.cron', 'APPROVAL', 'Lịch đồng bộ trạng thái phê duyệt', 'CRON', 'N', 170, 'Cron 6 trường: giây phút giờ ngày tháng thứ');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('approval.resend.enabled', 'APPROVAL', 'Bật job gửi lại đơn chưa gửi được', 'BOOLEAN', 'N', 180, 'ApprovalResendScheduler');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('approval.resend.cron', 'APPROVAL', 'Lịch gửi lại đơn', 'CRON', 'N', 190, NULL);
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('approval.resend.days', 'APPROVAL', 'Chỉ gửi lại đơn tạo trong N ngày', 'NUMBER', 'N', 200, NULL);
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('approval.resend.cpny-id', 'APPROVAL', 'Công ty chạy job gửi lại đơn', 'TEXT', 'N', 210, NULL);
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('mail.send.flag', 'MAIL', 'Gửi email qua MailService Cleverse', 'FLAG', 'N', 310, '1 = gửi, 0 = không gửi');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('webservice.url', 'MAIL', 'Endpoint MailService Cleverse', 'URL', 'N', 320, NULL);
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('mail.from', 'MAIL', 'Địa chỉ gửi email', 'TEXT', 'N', 330, NULL);
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('mail.login.host', 'MAIL', 'Mail login host', 'TEXT', 'N', 340, NULL);
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('serverIp', 'MAIL', 'Địa chỉ server (link trong email)', 'URL', 'N', 350, 'vd. http://10.44.7.19:8086');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('card.device.url', 'CARD', 'JDBC URL máy chủ quẹt thẻ (WISENET ACS)', 'TEXT', 'N', 410, 'Named instance không ghi port, vd. jdbc:sqlserver://10.44.7.241\WISENETACS;databaseName=WACS;encrypt=false;trustServerCertificate=true;loginTimeout=15');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('card.device.username', 'CARD', 'Tài khoản DB máy quẹt thẻ', 'TEXT', 'N', 420, NULL);
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('card.device.password', 'CARD', 'Mật khẩu DB máy quẹt thẻ', 'PASSWORD', 'Y', 430, 'Để trống ô nhập = giữ mật khẩu đã lưu');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('card.record.enabled', 'CARD', 'Bật job đọc dữ liệu quẹt thẻ hàng giờ', 'BOOLEAN', 'N', 440, 'ArCardRecordScheduler');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('card.record.cron', 'CARD', 'Lịch đọc dữ liệu quẹt thẻ', 'CRON', 'N', 450, 'Mặc định 0 5 * * * * (phút 5 mỗi giờ)');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('card.record.days-back', 'CARD', 'Số ngày đọc lùi (quẹt thẻ)', 'NUMBER', 'N', 460, 'Đọc từ hôm nay - N ngày đến hôm nay');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('card.record-self.enabled', 'CARD', 'Bật job đọc quẹt thẻ tự phục vụ (ngày hôm trước)', 'BOOLEAN', 'N', 470, 'ArCardRecordForSelfScheduler');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('card.record-self.cron', 'CARD', 'Lịch đọc quẹt thẻ tự phục vụ', 'CRON', 'N', 480, 'Mặc định 0 0 3 * * *');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('card.meal.enabled', 'CARD', 'Bật job đọc dữ liệu quẹt thẻ ăn ca', 'BOOLEAN', 'N', 490, 'ArMacRecordEatScheduler');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('card.meal.cron', 'CARD', 'Lịch đọc quẹt thẻ ăn ca', 'CRON', 'N', 500, 'Mặc định 0 0 7,14 * * *');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('card.meal.days-back', 'CARD', 'Số ngày đọc lùi (ăn ca)', 'NUMBER', 'N', 510, NULL);
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('action-log.enabled', 'LOG', 'Ghi nhật ký thao tác người dùng', 'BOOLEAN', 'N', 610, 'Màn hình Quản lý thông tin đăng nhập');
INSERT INTO SY_SYSTEM_PARAM (PARAM_KEY, PARAM_GROUP, PARAM_NAME, VALUE_TYPE, IS_SECRET, ORDER_NO, DESCRIPTION) VALUES ('action-log.retention-days', 'LOG', 'Số ngày giữ nhật ký thao tác', 'NUMBER', 'N', 620, 'Job 02:30 hàng ngày xóa nhật ký cũ hơn N ngày (0 = không xóa)');
COMMIT;

-- ── 4. Menu (nếu chưa có) ──────────────────────────────────────────────────
-- Hai URL giữ nguyên menu cũ, chỉ cần kiểm tra SY_MENU.MENU_URL:
--   /sys/rightsManagement/viewLoginInfo
--   /sys/essParam/viewEssParamList
