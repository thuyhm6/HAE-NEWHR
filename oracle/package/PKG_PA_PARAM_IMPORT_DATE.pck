CREATE OR REPLACE PACKAGE "PKG_PA_PARAM_IMPORT_DATE" IS
  /******************************************************************************
     NAME:       PKG_PA_PARAM_IMPORT_DATE
     PURPOSE:    Import dữ liệu hạng mục nhập lương từ PA_PARAM_DATA_TEMP - bản THEO NGÀY,
                 CHỈ dự án mới (HAE-VHR) gọi. Dự án cũ vẫn gọi PKG_WAGEBASE_EXCEL_TEMP.PR_IMPORT_PAPARAM_DATA.

                 Khác bản cũ:
                 - Dùng lại kiểm tra cũ PKG_WAGEBASE_EXCEL_TEMP.PR_VALID_TEMP_PAPARAM_DATA, thêm kiểm tra ngày.
                 - Ghi thêm START_DATE/END_DATE (NULL -> trigger sinh từ START_MONTH/END_MONTH).
     Trả về V_RET: 'OK' thành công | 'NG' có dòng lỗi (UPLOAD_ERROR_MSG) | khác = lỗi SQL.
  ******************************************************************************/
  procedure PR_IMPORT_PAPARAM_DATA(V_PERSON_ID      IN VARCHAR2,
                                   V_CPNY_ID        IN VARCHAR2,
                                   V_DISTINCT_FIELD IN VARCHAR2,
                                   V_RET            IN OUT VARCHAR2);
END PKG_PA_PARAM_IMPORT_DATE;
/
CREATE OR REPLACE PACKAGE BODY "PKG_PA_PARAM_IMPORT_DATE" IS

  /* Kiểm tra ngày hiệu lực cho hạng mục theo nhân viên */
  procedure PR_VALID_DATE(V_PERSON_ID IN VARCHAR2,
                          V_CPNY_ID   IN VARCHAR2) is
  BEGIN
    -- Ngày kết thúc không được sớm hơn ngày bắt đầu
    UPDATE PA_PARAM_DATA_TEMP A
       SET A.UPLOAD_ERROR_MSG = NVL(A.UPLOAD_ERROR_MSG, '') ||
                                '[End date is earlier than start date!]',
           A.RESULT_FLAG      = 'E'
     WHERE A.CPNY_ID = V_CPNY_ID
       AND A.UPLOAD_BY = V_PERSON_ID
       AND A.START_DATE IS NOT NULL
       AND A.END_DATE IS NOT NULL
       AND A.END_DATE < A.START_DATE;

    -- Hạng mục CAL_MODE = PRORATE / LAST: khoảng ngày không được chồng với dữ liệu đang hiệu lực
    -- của cùng hạng mục + cùng nhân viên (nếu chồng, PA_MONTH_CAL_DATE_P sẽ cộng trùng).
    UPDATE PA_PARAM_DATA_TEMP A
       SET A.UPLOAD_ERROR_MSG = NVL(A.UPLOAD_ERROR_MSG, '') ||
                                '[Effective date range overlaps existing data!]',
           A.RESULT_FLAG      = 'E'
     WHERE A.CPNY_ID = V_CPNY_ID
       AND A.UPLOAD_BY = V_PERSON_ID
       AND EXISTS (SELECT 1
              FROM PA_PARAM_ITEM_PARAM PIP
             WHERE PIP.PARAM_NO = A.PARAM_NO
               AND PIP.CAL_MODE IN ('PRORATE', 'LAST'))
       AND EXISTS (SELECT 1
              FROM PA_PARAM_DATA P, HR_EMPLOYEE HR
             WHERE HR.EMPID = A.EMPID
               AND HR.CPNY_ID = A.CPNY_ID
               AND P.PERSON_ID = HR.PERSON_ID
               AND P.PARAM_NO = A.PARAM_NO
               AND P.CPNY_ID = A.CPNY_ID
               AND P.ACTIVITY = 1
               AND P.START_DATE <= NVL(NVL(A.END_DATE, LAST_DAY(TO_DATE(LPAD(A.END_MONTH, 6, '0'), 'MMYYYY'))), DATE '9999-12-31')
               AND NVL(P.END_DATE, DATE '9999-12-31') >= NVL(A.START_DATE, TO_DATE(LPAD(A.START_MONTH, 6, '0'), 'MMYYYY')));

    -- Như trên nhưng giữa các dòng trong cùng file upload
    UPDATE PA_PARAM_DATA_TEMP A
       SET A.UPLOAD_ERROR_MSG = NVL(A.UPLOAD_ERROR_MSG, '') ||
                                '[Effective date range overlaps another row in the file!]',
           A.RESULT_FLAG      = 'E'
     WHERE A.CPNY_ID = V_CPNY_ID
       AND A.UPLOAD_BY = V_PERSON_ID
       AND EXISTS (SELECT 1
              FROM PA_PARAM_ITEM_PARAM PIP
             WHERE PIP.PARAM_NO = A.PARAM_NO
               AND PIP.CAL_MODE IN ('PRORATE', 'LAST'))
       AND EXISTS (SELECT 1
              FROM PA_PARAM_DATA_TEMP B
             WHERE B.CPNY_ID = A.CPNY_ID
               AND B.UPLOAD_BY = A.UPLOAD_BY
               AND B.PARAM_NO = A.PARAM_NO
               AND B.EMPID = A.EMPID
               AND B.ROWID <> A.ROWID
               AND NVL(B.START_DATE, TO_DATE(LPAD(B.START_MONTH, 6, '0'), 'MMYYYY'))
                   <= NVL(NVL(A.END_DATE, LAST_DAY(TO_DATE(LPAD(A.END_MONTH, 6, '0'), 'MMYYYY'))), DATE '9999-12-31')
               AND NVL(NVL(B.END_DATE, LAST_DAY(TO_DATE(LPAD(B.END_MONTH, 6, '0'), 'MMYYYY'))), DATE '9999-12-31')
                   >= NVL(A.START_DATE, TO_DATE(LPAD(A.START_MONTH, 6, '0'), 'MMYYYY')));
  END PR_VALID_DATE;

  /* Port từ PKG_WAGEBASE_EXCEL_TEMP.PR_IMPORT_PAPARAM_DATA, thêm START_DATE/END_DATE. */
  procedure PR_IMPORT_PAPARAM_DATA(V_PERSON_ID      IN VARCHAR2,
                                   V_CPNY_ID        IN VARCHAR2,
                                   V_DISTINCT_FIELD IN VARCHAR2,
                                   V_RET            IN OUT VARCHAR2) is
    V_ERR_CNT NUMBER;
  BEGIN
    -- 1. Kiểm tra cũ (mã NV, giá trị số, định dạng tháng, chức vụ...) - dùng chung với dự án cũ
    PKG_WAGEBASE_EXCEL_TEMP.PR_VALID_TEMP_PAPARAM_DATA(V_PERSON_ID, V_CPNY_ID, V_DISTINCT_FIELD, V_RET);
    IF NVL(V_RET, '#') NOT IN ('OK', 'NG') THEN
      RETURN; -- lỗi SQL, bản cũ đã ROLLBACK
    END IF;

    -- 2. Kiểm tra ngày hiệu lực
    IF NVL(V_DISTINCT_FIELD, '#') <> 'POST_GRADE_NO' THEN
      PR_VALID_DATE(V_PERSON_ID, V_CPNY_ID);
    END IF;

    SELECT COUNT(1)
      INTO V_ERR_CNT
      FROM PA_PARAM_DATA_TEMP A
     WHERE A.UPLOAD_BY = V_PERSON_ID
       AND A.CPNY_ID = V_CPNY_ID
       AND A.RESULT_FLAG = 'E';
    IF V_ERR_CNT > 0 THEN
      -- Không ROLLBACK: giữ UPLOAD_ERROR_MSG để màn hình kết quả hiển thị (giống bản cũ)
      V_RET := 'NG';
      RETURN;
    END IF;

    -- 3. Ghi chính thức
    IF V_DISTINCT_FIELD = 'POST_GRADE_NO' THEN
      INSERT INTO PA_PARAM_DATA_OTHER
        (PARAM_DATA_NO, PARAM_NO, FIELD1_VALUE, FIELD2_VALUE,
         START_MONTH, END_MONTH, START_DATE, END_DATE,
         RETURN_VALUE, REMARK, CPNY_ID, CREATE_DATE, CREATED_BY, ACTIVITY)
        (SELECT PA_PARAM_DATA_SEQ.NEXTVAL,
                PARAM_NO,
                POST_GRADE_NO,
                WAGE_TYPE,
                CASE WHEN LENGTH(START_MONTH) = 5 THEN '0' || START_MONTH ELSE START_MONTH END,
                CASE WHEN LENGTH(END_MONTH) = 5 THEN '0' || END_MONTH ELSE END_MONTH END,
                START_DATE,
                END_DATE,
                RETURN_VALUE,
                REMARK,
                CPNY_ID,
                SYSDATE,
                V_PERSON_ID,
                1
           FROM PA_PARAM_DATA_TEMP T
          WHERE T.CPNY_ID = V_CPNY_ID
            AND T.UPLOAD_BY = V_PERSON_ID
            AND T.RESULT_FLAG = 'N');
    ELSE
      INSERT INTO PA_PARAM_DATA
        (PARAM_DATA_NO, PARAM_NO, PERSON_ID,
         START_MONTH, END_MONTH, START_DATE, END_DATE,
         RETURN_VALUE, REMARK, CPNY_ID, CREATE_DATE, CREATED_BY, ACTIVITY)
        (SELECT PA_PARAM_DATA_SEQ.NEXTVAL,
                PARAM_NO,
                (SELECT PERSON_ID
                   FROM HR_EMPLOYEE HR
                  WHERE HR.EMPID = T.EMPID
                    AND HR.CPNY_ID = T.CPNY_ID),
                CASE WHEN LENGTH(START_MONTH) = 5 THEN '0' || START_MONTH ELSE START_MONTH END,
                CASE WHEN LENGTH(END_MONTH) = 5 THEN '0' || END_MONTH ELSE END_MONTH END,
                START_DATE,
                END_DATE,
                RETURN_VALUE,
                REMARK,
                CPNY_ID,
                SYSDATE,
                V_PERSON_ID,
                1
           FROM PA_PARAM_DATA_TEMP T
          WHERE T.CPNY_ID = V_CPNY_ID
            AND T.UPLOAD_BY = V_PERSON_ID
            AND T.RESULT_FLAG = 'N');
    END IF;

    --数据上传成功，清理当前用户下的临时数据
    DELETE FROM PA_PARAM_DATA_TEMP WHERE UPLOAD_BY = V_PERSON_ID;
    V_RET := 'OK';
  EXCEPTION
    WHEN OTHERS THEN
      V_RET := SQLCODE ||
               '--ERROR: PKG_PA_PARAM_IMPORT_DATE.PR_IMPORT_PAPARAM_DATA -- ' ||
               SQLERRM;
      ROLLBACK;
  END PR_IMPORT_PAPARAM_DATA;

END PKG_PA_PARAM_IMPORT_DATE;
/
