/******************************************************************************
  Chuyển dữ liệu hạng mục nhập lương từ THÁNG (START_MONTH/END_MONTH, MMYYYY)
  sang NGÀY (START_DATE/END_DATE, DATE) để tính lương theo ngày khi lương thay đổi giữa tháng.

  Thứ tự chạy: (1) script này
              -> (2) procedure/PA_MONTH_CAL_DATE_P.prc, procedure/PA_MONTH_CAL_FOR_EMP_DATE_P.prc
              -> (3) package/PKG_PA_WORK_FLOW_DATE.pck, package/PKG_PA_PARAM_IMPORT_DATE.pck
              -> (4) deploy dự án mới.

  KHÔNG ẢNH HƯỞNG DỰ ÁN CŨ (Hanwha_HAE dùng chung DB):
  - Chỉ THÊM cột / index / trigger / object mới; không sửa, không xóa cột cũ.
    Mọi câu INSERT của dự án cũ vào PA_PARAM_DATA* đều liệt kê cột -> thêm cột không làm lỗi.
  - KHÔNG sửa PA_MONTH_CAL_P, PA_MONTH_CAL_FOR_EMP_P, PKG_PA_WORK_FLOW, PKG_WAGEBASE_EXCEL_TEMP:
    dự án cũ vẫn tính lương / import theo tháng như trước. Dự án mới gọi bản *_DATE.
  - Trigger chỉ GHI THÊM cột ngày khi dự án cũ ghi tháng, không đổi giá trị cột tháng của dự án cũ,
    và nuốt mọi lỗi chuyển đổi (EXCEPTION WHEN OTHERS THEN NULL) -> thao tác của dự án cũ không bao giờ lỗi vì trigger.
      + Dự án mới ghi START_DATE/END_DATE -> trigger sinh START_MONTH/END_MONTH (để màn hình cũ vẫn xem được).
      + Dự án cũ chỉ ghi START_MONTH/END_MONTH -> START_DATE = ngày 01, END_DATE = ngày cuối tháng.
  - PA_PARAM_ITEM_PARAM.CAL_MODE: cách gộp giá trị khi trong kỳ lương có nhiều bản ghi hiệu lực
      SUM     : cộng dồn (giống cách cũ) - thưởng, khoản phát sinh
      PRORATE : bình quân theo số ngày hiệu lực trong kỳ - lương cơ bản, phụ cấp cố định tháng
      LAST    : lấy giá trị hiệu lực mới nhất trong kỳ - cấp bậc, tỷ lệ, mã...
******************************************************************************/

-- ── 1. Thêm cột ─────────────────────────────────────────────────────────────
ALTER TABLE PA_PARAM_DATA       ADD (START_DATE DATE, END_DATE DATE);
ALTER TABLE PA_PARAM_DATA_OTHER ADD (START_DATE DATE, END_DATE DATE);
ALTER TABLE PA_PARAM_DATA_TEMP  ADD (START_DATE DATE, END_DATE DATE);

ALTER TABLE PA_PARAM_ITEM_PARAM ADD (CAL_MODE VARCHAR2(10) DEFAULT 'SUM');
UPDATE PA_PARAM_ITEM_PARAM SET CAL_MODE = 'SUM' WHERE CAL_MODE IS NULL;

COMMENT ON COLUMN PA_PARAM_DATA.START_DATE        IS 'Ngày bắt đầu hiệu lực';
COMMENT ON COLUMN PA_PARAM_DATA.END_DATE          IS 'Ngày kết thúc hiệu lực (NULL = không giới hạn)';
COMMENT ON COLUMN PA_PARAM_DATA_OTHER.START_DATE  IS 'Ngày bắt đầu hiệu lực';
COMMENT ON COLUMN PA_PARAM_DATA_OTHER.END_DATE    IS 'Ngày kết thúc hiệu lực (NULL = không giới hạn)';
COMMENT ON COLUMN PA_PARAM_ITEM_PARAM.CAL_MODE    IS 'SUM | PRORATE | LAST - cách gộp giá trị trong kỳ lương';

-- ── 2. Migrate dữ liệu cũ: tháng bắt đầu -> ngày 01, tháng kết thúc -> ngày cuối tháng ──
-- Chỉ ghi cột ngày mới, KHÔNG đổi START_MONTH/END_MONTH. Tháng 5 ký tự (vd. 52026) được thêm '0' như
-- PKG_WAGEBASE_EXCEL_TEMP; tháng sai định dạng bỏ qua (cột ngày NULL -> bản *_DATE không lấy, xem bước 6).
-- Chạy trước khi tạo trigger (bước 4) để trigger không can thiệp.
UPDATE PA_PARAM_DATA
   SET START_DATE = TO_DATE(LPAD(TRIM(START_MONTH), 6, '0'), 'MMYYYY'),
       END_DATE   = CASE WHEN REGEXP_LIKE(LPAD(TRIM(END_MONTH), 6, '0'), '^(0[1-9]|1[0-2])[0-9]{4}$')
                         THEN LAST_DAY(TO_DATE(LPAD(TRIM(END_MONTH), 6, '0'), 'MMYYYY')) END
 WHERE REGEXP_LIKE(LPAD(TRIM(START_MONTH), 6, '0'), '^(0[1-9]|1[0-2])[0-9]{4}$');

UPDATE PA_PARAM_DATA_OTHER
   SET START_DATE = TO_DATE(LPAD(TRIM(START_MONTH), 6, '0'), 'MMYYYY'),
       END_DATE   = CASE WHEN REGEXP_LIKE(LPAD(TRIM(END_MONTH), 6, '0'), '^(0[1-9]|1[0-2])[0-9]{4}$')
                         THEN LAST_DAY(TO_DATE(LPAD(TRIM(END_MONTH), 6, '0'), 'MMYYYY')) END
 WHERE REGEXP_LIKE(LPAD(TRIM(START_MONTH), 6, '0'), '^(0[1-9]|1[0-2])[0-9]{4}$');

COMMIT;

-- ── 3. Index phục vụ tính lương ─────────────────────────────────────────────
CREATE INDEX IDX_PPD_PARAM_PERSON_DATE  ON PA_PARAM_DATA       (PARAM_NO, PERSON_ID, START_DATE, END_DATE);
CREATE INDEX IDX_PPDO_PARAM_FIELD_DATE  ON PA_PARAM_DATA_OTHER (PARAM_NO, FIELD1_VALUE, START_DATE, END_DATE);

-- ── 4. Trigger đồng bộ tháng <-> ngày ───────────────────────────────────────
CREATE OR REPLACE TRIGGER TRG_PA_PARAM_DATA_DATE
  BEFORE INSERT OR UPDATE ON PA_PARAM_DATA
  FOR EACH ROW
BEGIN
  BEGIN
    -- Ngày bắt đầu
    IF :NEW.START_DATE IS NOT NULL AND (INSERTING OR UPDATING('START_DATE')) THEN
      :NEW.START_DATE  := TRUNC(:NEW.START_DATE);
      :NEW.START_MONTH := TO_CHAR(:NEW.START_DATE, 'MMYYYY');
    ELSIF :NEW.START_MONTH IS NOT NULL
          AND NVL(TO_CHAR(:NEW.START_DATE, 'MMYYYY'), '#') <> :NEW.START_MONTH THEN
      -- Code cũ chỉ ghi tháng: lấy ngày 01 (không đè ngày giữa tháng nếu tháng không đổi)
      :NEW.START_DATE := TO_DATE(:NEW.START_MONTH, 'MMYYYY');
    END IF;

    -- Ngày kết thúc
    IF INSERTING OR UPDATING('END_DATE') THEN
      IF :NEW.END_DATE IS NOT NULL THEN
        :NEW.END_DATE  := TRUNC(:NEW.END_DATE);
        :NEW.END_MONTH := TO_CHAR(:NEW.END_DATE, 'MMYYYY');
      ELSIF INSERTING AND :NEW.END_MONTH IS NOT NULL THEN
        :NEW.END_DATE  := LAST_DAY(TO_DATE(:NEW.END_MONTH, 'MMYYYY'));
      ELSE
        :NEW.END_MONTH := NULL;
      END IF;
    ELSIF NVL(TO_CHAR(:NEW.END_DATE, 'MMYYYY'), '#') <> NVL(:NEW.END_MONTH, '#') THEN
      :NEW.END_DATE := CASE WHEN :NEW.END_MONTH IS NOT NULL
                            THEN LAST_DAY(TO_DATE(:NEW.END_MONTH, 'MMYYYY')) END;
    END IF;
  EXCEPTION
    -- Không bao giờ làm lỗi thao tác ghi (đặc biệt của dự án cũ) vì chuyển đổi tháng <-> ngày
    WHEN OTHERS THEN NULL;
  END;
END;
/

CREATE OR REPLACE TRIGGER TRG_PA_PARAM_DATA_OTHER_DATE
  BEFORE INSERT OR UPDATE ON PA_PARAM_DATA_OTHER
  FOR EACH ROW
BEGIN
  BEGIN
    IF :NEW.START_DATE IS NOT NULL AND (INSERTING OR UPDATING('START_DATE')) THEN
      :NEW.START_DATE  := TRUNC(:NEW.START_DATE);
      :NEW.START_MONTH := TO_CHAR(:NEW.START_DATE, 'MMYYYY');
    ELSIF :NEW.START_MONTH IS NOT NULL
          AND NVL(TO_CHAR(:NEW.START_DATE, 'MMYYYY'), '#') <> :NEW.START_MONTH THEN
      :NEW.START_DATE := TO_DATE(:NEW.START_MONTH, 'MMYYYY');
    END IF;

    IF INSERTING OR UPDATING('END_DATE') THEN
      IF :NEW.END_DATE IS NOT NULL THEN
        :NEW.END_DATE  := TRUNC(:NEW.END_DATE);
        :NEW.END_MONTH := TO_CHAR(:NEW.END_DATE, 'MMYYYY');
      ELSIF INSERTING AND :NEW.END_MONTH IS NOT NULL THEN
        :NEW.END_DATE  := LAST_DAY(TO_DATE(:NEW.END_MONTH, 'MMYYYY'));
      ELSE
        :NEW.END_MONTH := NULL;
      END IF;
    ELSIF NVL(TO_CHAR(:NEW.END_DATE, 'MMYYYY'), '#') <> NVL(:NEW.END_MONTH, '#') THEN
      :NEW.END_DATE := CASE WHEN :NEW.END_MONTH IS NOT NULL
                            THEN LAST_DAY(TO_DATE(:NEW.END_MONTH, 'MMYYYY')) END;
    END IF;
  EXCEPTION
    -- Không bao giờ làm lỗi thao tác ghi (đặc biệt của dự án cũ) vì chuyển đổi tháng <-> ngày
    WHEN OTHERS THEN NULL;
  END;
END;
/

-- ── 5. Cấu hình CAL_MODE cho các hạng mục (CHỈNH LẠI theo thực tế trước khi chạy) ──
-- Có thể cấu hình trên màn hình "Thông số mục nhập" (pa-input-item-param) của dự án mới.
-- CAL_MODE chỉ được PA_MONTH_CAL_DATE_P / PKG_PA_PARAM_IMPORT_DATE đọc, dự án cũ bỏ qua cột này.
-- UPDATE PA_PARAM_ITEM_PARAM SET CAL_MODE = 'PRORATE'
--  WHERE CPNY_ID = 'HAE'
--    AND PARAM_ITEM_NO IN (SELECT PARAM_ITEM_NO FROM PA_PARAM_ITEM WHERE PARAM_ITEM_ID IN ('P_BASIC_SALARY', '...'));
-- COMMIT;

-- ── 6. Kiểm tra chồng lấn khoảng ngày (nên = 0 cho hạng mục PRORATE / LAST) ──
-- SELECT A.PARAM_NO, A.PERSON_ID, A.PARAM_DATA_NO, B.PARAM_DATA_NO
--   FROM PA_PARAM_DATA A, PA_PARAM_DATA B
--  WHERE A.PARAM_NO = B.PARAM_NO AND A.PERSON_ID = B.PERSON_ID AND A.CPNY_ID = B.CPNY_ID
--    AND A.PARAM_DATA_NO < B.PARAM_DATA_NO AND A.ACTIVITY = 1 AND B.ACTIVITY = 1
--    AND A.START_DATE <= NVL(B.END_DATE, DATE '9999-12-31')
--    AND B.START_DATE <= NVL(A.END_DATE, DATE '9999-12-31');

-- ── 7. Kiểm tra bản ghi có tháng sai định dạng nên chưa có ngày (cần sửa tay trước khi tính lương bằng dự án mới) ──
-- SELECT 'PA_PARAM_DATA' TBL, PARAM_DATA_NO, PARAM_NO, START_MONTH, END_MONTH
--   FROM PA_PARAM_DATA WHERE ACTIVITY = 1 AND START_DATE IS NULL
-- UNION ALL
-- SELECT 'PA_PARAM_DATA_OTHER', PARAM_DATA_NO, PARAM_NO, START_MONTH, END_MONTH
--   FROM PA_PARAM_DATA_OTHER WHERE ACTIVITY = 1 AND START_DATE IS NULL;
