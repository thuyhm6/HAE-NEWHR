/******************************************************************************
  Biểu mẫu cột hiển thị của từng người dùng (lưu bộ cột đã chọn để dùng lại lần sau).
  Dùng đầu tiên cho màn hình Quản lý thống kê nhân sự (/hrm/approve/ManageCountInfoList,
  PAGE_CODE = 'HMCI') - xem HrManageCountInfoController. Màn hình khác dùng lại bằng PAGE_CODE riêng.

  Chạy 1 lần TRƯỚC khi deploy bản mới. Bảng mới, dự án cũ (Hanwha_HAE) không dùng.
******************************************************************************/

CREATE TABLE SY_USER_COLUMN_TEMPLATE (
    TEMPLATE_NO    NUMBER          NOT NULL,
    CPNY_ID        VARCHAR2(20)    NOT NULL,
    PERSON_ID      VARCHAR2(50)    NOT NULL,
    PAGE_CODE      VARCHAR2(50)    NOT NULL,
    TEMPLATE_NAME  VARCHAR2(100)   NOT NULL,
    COLUMN_KEYS    VARCHAR2(4000)  NOT NULL,
    CREATE_DATE    DATE            DEFAULT SYSDATE,
    CREATED_BY     VARCHAR2(50),
    UPDATE_DATE    DATE,
    UPDATED_BY     VARCHAR2(50),
    UPDATE_IP      VARCHAR2(50),
    CONSTRAINT PK_SY_USER_COLUMN_TEMPLATE PRIMARY KEY (TEMPLATE_NO),
    CONSTRAINT UK_SY_USER_COLUMN_TEMPLATE UNIQUE (CPNY_ID, PERSON_ID, PAGE_CODE, TEMPLATE_NAME)
);
COMMENT ON TABLE  SY_USER_COLUMN_TEMPLATE               IS 'Biểu mẫu cột hiển thị do người dùng lưu theo từng màn hình';
COMMENT ON COLUMN SY_USER_COLUMN_TEMPLATE.PERSON_ID     IS 'Chủ biểu mẫu (adminID trong session)';
COMMENT ON COLUMN SY_USER_COLUMN_TEMPLATE.PAGE_CODE     IS 'Mã màn hình, vd. HMCI = /hrm/approve/ManageCountInfoList';
COMMENT ON COLUMN SY_USER_COLUMN_TEMPLATE.TEMPLATE_NAME IS 'Tên biểu mẫu (duy nhất theo người dùng + màn hình)';
COMMENT ON COLUMN SY_USER_COLUMN_TEMPLATE.COLUMN_KEYS   IS 'Danh sách key cột "a,b,c" theo thứ tự hiển thị';

CREATE SEQUENCE SY_USER_COLUMN_TEMPLATE_SEQ START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
