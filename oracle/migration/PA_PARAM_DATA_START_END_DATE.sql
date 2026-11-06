/******************************************************************************
  Chuyển dữ liệu hạng mục nhập lương từ THÁNG (START_MONTH/END_MONTH, MMYYYY)
  sang NGÀY (START_DATE/END_DATE, DATE) để tính lương theo ngày khi lương thay đổi giữa tháng.

  Thứ tự chạy: (1) script này -> (2) PA_MONTH_CAL_P.prc, PA_MONTH_CAL_FOR_EMP_P.prc -> (3) deploy ứng dụng.

  - Giữ nguyên cột START_MONTH/END_MONTH: trigger đồng bộ 2 chiều để code cũ
    (dự án Hanwha_HAE, PKG_WAGEBASE_EXCEL_TEMP.PR_IMPORT_PAPARAM_DATA, báo cáo...) vẫn chạy đúng.
      + Ghi START_DATE/END_DATE  -> tự sinh START_MONTH/END_MONTH.
      + Chỉ ghi START_MONTH/END_MONTH (code cũ) -> START_DATE = ngày 01, END_DATE = ngày cuối tháng.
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
UPDATE PA_PARAM_DATA
   SET START_DATE = TO_DATE(START_MONTH, 'MMYYYY'),
       END_DATE   = CASE WHEN END_MONTH IS NOT NULL THEN LAST_DAY(TO_DATE(END_MONTH, 'MMYYYY')) END
 WHERE START_MONTH IS NOT NULL;

UPDATE PA_PARAM_DATA_OTHER
   SET START_DATE = TO_DATE(START_MONTH, 'MMYYYY'),
       END_DATE   = CASE WHEN END_MONTH IS NOT NULL THEN LAST_DAY(TO_DATE(END_MONTH, 'MMYYYY')) END
 WHERE START_MONTH IS NOT NULL;

COMMIT;

-- ── 3. Index phục vụ tính lương ─────────────────────────────────────────────
CREATE INDEX IDX_PPD_PARAM_PERSON_DATE  ON PA_PARAM_DATA       (PARAM_NO, PERSON_ID, START_DATE, END_DATE);
CREATE INDEX IDX_PPDO_PARAM_FIELD_DATE  ON PA_PARAM_DATA_OTHER (PARAM_NO, FIELD1_VALUE, START_DATE, END_DATE);

-- ── 4. Trigger đồng bộ tháng <-> ngày ───────────────────────────────────────
CREATE OR REPLACE TRIGGER TRG_PA_PARAM_DATA_DATE
  BEFORE INSERT OR UPDATE ON PA_PARAM_DATA
  FOR EACH ROW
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
END;
/

CREATE OR REPLACE TRIGGER TRG_PA_PARAM_DATA_OTHER_DATE
  BEFORE INSERT OR UPDATE ON PA_PARAM_DATA_OTHER
  FOR EACH ROW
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
END;
/

-- ── 5. Cấu hình CAL_MODE cho các hạng mục (CHỈNH LẠI theo thực tế trước khi chạy) ──
-- Có thể cấu hình trên màn hình "Thiết lập hạng mục nhập" (pa-input-item-param).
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
