CREATE OR REPLACE PACKAGE "PKG_PA_WORK_FLOW_DATE" AUTHID CURRENT_USER IS
  /******************************************************************************
     NAME:       PKG_PA_WORK_FLOW_DATE
     PURPOSE:    Quy trình lương - bản TÍNH LƯƠNG THEO NGÀY, CHỈ dự án mới (HAE-VHR) gọi.
                 Dự án cũ Hanwha_HAE vẫn gọi PKG_PA_WORK_FLOW như trước, không bị ảnh hưởng.

                 - IN_EXEC_TYPE = 'paMonthCal': giống PKG_PA_WORK_FLOW nhưng gọi PA_MONTH_CAL_DATE_P
                   (lấy PA_PARAM_DATA/_OTHER theo START_DATE/END_DATE thay vì START_MONTH/END_MONTH).
                 - Các bước khác: chuyển nguyên cho PKG_PA_WORK_FLOW.PA_WORKFLOW_EXECUTE (không đổi logic).
  ******************************************************************************/
  procedure PA_WORKFLOW_EXECUTE(IN_PAY_SCHEDULE_NO IN NUMBER,
                                IN_ADMIN_ID        IN VARCHAR2,
                                IN_ADMIN_IP        IN VARCHAR2,
                                IN_CPNY_ID         IN VARCHAR2,
                                IN_EXEC_TYPE       IN VARCHAR2,
                                V_RETURN           IN OUT VARCHAR2);
END PKG_PA_WORK_FLOW_DATE;
/
CREATE OR REPLACE PACKAGE BODY "PKG_PA_WORK_FLOW_DATE" IS

  procedure PA_WORKFLOW_EXECUTE(IN_PAY_SCHEDULE_NO IN NUMBER,
                                IN_ADMIN_ID        IN VARCHAR2,
                                IN_ADMIN_IP        IN VARCHAR2,
                                IN_CPNY_ID         IN VARCHAR2,
                                IN_EXEC_TYPE       IN VARCHAR2,
                                V_RETURN           IN OUT VARCHAR2) IS
    V_RETURN_VAL1 VARCHAR2(1000);
    V_RETURN_VAL2 VARCHAR2(1000);
    V_TEMP_FLAG   NUMBER;
    V_TEMP_FLAG2  NUMBER;
  BEGIN
    IF NVL(IN_EXEC_TYPE, '#') <> 'paMonthCal' THEN
      -- Không phải bước tính lương: dùng nguyên logic cũ
      PKG_PA_WORK_FLOW.PA_WORKFLOW_EXECUTE(IN_PAY_SCHEDULE_NO,
                                           IN_ADMIN_ID,
                                           IN_ADMIN_IP,
                                           IN_CPNY_ID,
                                           IN_EXEC_TYPE,
                                           V_RETURN);
      RETURN;
    END IF;

    -- Port nhánh 'paMonthCal' của PKG_PA_WORK_FLOW.PA_WORKFLOW_EXECUTE, chỉ đổi procedure tính lương.
    SELECT COUNT(PPS.PAY_SCHEDULE_NO)
      INTO V_TEMP_FLAG2
      FROM PA_PAY_SCHEDULE PPS
     WHERE PPS.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO
       AND TO_CHAR(PPS.PAY_DATE, 'YYYY/MM/DD') < '2015/12/31';

    IF V_TEMP_FLAG2 = 1 THEN
      V_RETURN := 'The data before 2016-01-01 are historical data and cannot be regenerated.';
      RETURN;
    END IF;

    --验证当月工资是否已锁定
    PKG_PA_WORK_FLOW.PA_CHECK_IS_LOCK(IN_PAY_SCHEDULE_NO, V_TEMP_FLAG);
    IF V_TEMP_FLAG = 1 THEN
      V_RETURN := 'Month salary has been locked, cannot to calculate salary!';
    ELSE
      --检查是否已经进行考勤生成
      SELECT COUNT(PWF.PA_WORK_FLOW_NO)
        INTO V_TEMP_FLAG
        FROM PA_WORK_FLOW PWF
       WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO
         AND PWF.AR_MONTH_CAL_FLAG = 1;

      IF V_TEMP_FLAG = 0 THEN
        V_RETURN := 'The month attendance is not calculated, cannott to calculate salary!';
      ELSE
        PA_MONTH_CAL_DATE_P(IN_PAY_SCHEDULE_NO, IN_ADMIN_ID, IN_CPNY_ID, 'NONE', V_RETURN_VAL1);
        --更新状态
        PKG_PA_WORK_FLOW.PA_UPD_WORKFLOW_STATUS(IN_PAY_SCHEDULE_NO,
                                                IN_ADMIN_ID,
                                                IN_ADMIN_IP,
                                                IN_CPNY_ID,
                                                'paMonthCal',
                                                V_RETURN_VAL2);
        V_RETURN := V_RETURN_VAL1 || '  ' || V_RETURN_VAL2;
      END IF;
    END IF;
  EXCEPTION
    WHEN OTHERS THEN
      V_RETURN := SQLCODE ||
                  '--ERROR: PKG_PA_WORK_FLOW_DATE.PA_WORKFLOW_EXECUTE -- ' ||
                  SQLERRM;
      ROLLBACK;
  END PA_WORKFLOW_EXECUTE;

END PKG_PA_WORK_FLOW_DATE;
/
