CREATE OR REPLACE PACKAGE "PKG_PA_WORK_FLOW" AUTHID CURRENT_USER IS
  /******************************************************************************
     NAME:       PKG_PA_WORK_FLOW
     PURPOSE:    ??????

     REVISIONS:
     Ver        Date        Author           Description
     ---------  ----------  ---------------  ------------------------------------
     1.0        2015-9-15    esprince       1. Created this package body.
  /******************************************************************************/

  /************************
  ??????
  *************************/
  procedure PA_WORKFLOW_EXECUTE(IN_PAY_SCHEDULE_NO IN NUMBER,
                                IN_ADMIN_ID        IN VARCHAR2,
                                IN_ADMIN_IP        IN VARCHAR2,
                                IN_CPNY_ID         IN VARCHAR2,
                                IN_EXEC_TYPE       IN VARCHAR2,
                                V_RETURN           IN OUT VARCHAR2);

  /********************************
      ?????????
  ********************************/
  procedure PA_UPD_WORKFLOW_STATUS(IN_PAY_SCHEDULE_NO IN NUMBER,
                                IN_ADMIN_ID        IN VARCHAR2,
                                IN_ADMIN_IP        IN VARCHAR2,
                                IN_CPNY_ID         IN VARCHAR2,
                                IN_EXEC_TYPE       IN VARCHAR2,
                                V_RETURN           IN OUT VARCHAR2);

  /************************
  ??????
  *************************/
  procedure PA_CREATE_PAY_OBJ(IN_PAY_SCHEDULE_NO IN NUMBER,
                              IN_ADMIN_ID        IN VARCHAR2,
                              IN_ADMIN_IP        IN VARCHAR2,
                              IN_CPNY_ID         IN VARCHAR2,
                              V_RETURN           IN OUT VARCHAR2);

  /************************
  ??????????
  *************************/
  procedure PA_CHECK_IS_LOCK(IN_PAY_SCHEDULE_NO IN NUMBER,
                              V_RETURN           OUT NUMBER);

end;

 

 

 

 
/
CREATE OR REPLACE PACKAGE BODY "PKG_PA_WORK_FLOW" IS
  /******************************************************************************
     NAME:       PKG_PA_WORK_FLOW
     PURPOSE:    工资工作流程
  
     REVISIONS:
     Ver        Date        Author           Description
     ---------  ----------  ---------------  ------------------------------------
     1.0        2015-9-15    esprince       1. Created this package body.
  /******************************************************************************/
  /************************
  工资流程执行
  *************************/
  procedure PA_WORKFLOW_EXECUTE(IN_PAY_SCHEDULE_NO IN NUMBER,
                                IN_ADMIN_ID        IN VARCHAR2,
                                IN_ADMIN_IP        IN VARCHAR2,
                                IN_CPNY_ID         IN VARCHAR2,
                                IN_EXEC_TYPE       IN VARCHAR2,
                                V_RETURN           IN OUT VARCHAR2) IS
  V_RETURN_VAL1                 VARCHAR2(1000);
  V_RETURN_VAL2                 VARCHAR2(1000);
  V_AR_START_DATE               VARCHAR2(10);
  V_AR_END_DATE                 VARCHAR2(10);
  V_TEMP_FLAG                    NUMBER;
  V_TEMP_FLAG2                    NUMBER;
  BEGIN
    SELECT COUNT(PPS.PAY_SCHEDULE_NO)INTO V_TEMP_FLAG2
    FROM PA_PAY_SCHEDULE PPS
    WHERE PPS.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO 
    AND TO_CHAR(PPS.PAY_DATE,'YYYY/MM/DD')<'2015/12/31';
    
    SELECT TO_CHAR(PPS.AR_END_DATE,'YYYY/MM/DD'), TO_CHAR(PPS.AR_START_DATE,'YYYY/MM/DD') INTO V_AR_END_DATE, V_AR_START_DATE
    FROM PA_PAY_SCHEDULE PPS
    WHERE PPS.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
    
    IF V_TEMP_FLAG2 = 1 THEN
      V_RETURN := 'The data before 2016-01-01 are historical data and cannot be regenerated.' ;--2016-01-01之前的数据为历史数据，不可以再生成'
    ELSE
      IF IN_EXEC_TYPE = 'createPaObj' THEN
        --验证当月工资是否已锁定
        PA_CHECK_IS_LOCK(IN_PAY_SCHEDULE_NO,V_TEMP_FLAG);
        IF V_TEMP_FLAG = 1 THEN
          V_RETURN := 'Month salary has been locked, unable to generate objects!'; 
        ELSE
          PA_CREATE_PAY_OBJ(IN_PAY_SCHEDULE_NO,
                                IN_ADMIN_ID,
                                IN_ADMIN_IP,
                                IN_CPNY_ID,
                                V_RETURN);
        END IF;
      ELSIF IN_EXEC_TYPE = 'arLockYes' THEN
          --锁定考勤申请
          UPDATE PA_PAY_SCHEDULE PPS SET PPS.AR_LOCK_FLAG = 1 WHERE PPS.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
          UPDATE AR_DETAIL_HAE SET LOCK_YN = 'Y' WHERE  LOCK_YN = 'N' AND AR_DATE_STR <= V_AR_END_DATE;
          V_RETURN := 'Has been successfully locked in the current month attendance, please to calculate  month attendance and salary!';
      ELSIF IN_EXEC_TYPE = 'arLockNo' THEN
            --解除考勤申请锁定
            UPDATE PA_PAY_SCHEDULE PPS SET PPS.AR_LOCK_FLAG = 0 WHERE PPS.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
            UPDATE AR_DETAIL_HAE SET LOCK_YN = 'N' WHERE  LOCK_YN = 'Y' AND REMARK IS NOT NULL AND AR_DATE_STR BETWEEN V_AR_START_DATE AND V_AR_END_DATE;
          V_RETURN := 'It has been successfully unlocked for the current month of attendance, and it is best to lock before the month attendance calculation.'; --????????????,????????????????
      ELSIF IN_EXEC_TYPE = 'arMonthCal' THEN
        --验证当月工资是否已锁定
        PA_CHECK_IS_LOCK(IN_PAY_SCHEDULE_NO,V_TEMP_FLAG);
        IF V_TEMP_FLAG = 1 THEN
          V_RETURN := 'Month salary has been locked, cannot to calculate attendance!'; 
        ELSE
            --检查是否已经进行对象生成
            SELECT COUNT(PWF.PA_WORK_FLOW_NO)INTO V_TEMP_FLAG
            FROM PA_WORK_FLOW PWF
            WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO
            AND PWF.OBJ_CREATE_FLAG = 1;
            
            IF V_TEMP_FLAG = 0 THEN
                V_RETURN := 'The month salary object is not generated, can not to calculate attendance!'; 
            ELSE
              ar_month_cal_p(IN_PAY_SCHEDULE_NO,IN_CPNY_ID,IN_ADMIN_ID,IN_ADMIN_IP,V_RETURN_VAL1);
              --更新状态
              PA_UPD_WORKFLOW_STATUS(IN_PAY_SCHEDULE_NO,
                           IN_ADMIN_ID,
                           IN_ADMIN_IP,
                           IN_CPNY_ID,
                           'arMonthCal',
                           V_RETURN_VAL2);
              V_RETURN := V_RETURN_VAL1 || '  ' || V_RETURN_VAL2 ;
            END IF;
        END IF;
      ELSIF IN_EXEC_TYPE = 'paMonthCal' THEN
        --验证当月工资是否已锁定
        PA_CHECK_IS_LOCK(IN_PAY_SCHEDULE_NO,V_TEMP_FLAG);
        IF V_TEMP_FLAG = 1 THEN
          V_RETURN := 'Month salary has been locked, cannot to calculate salary!'; --????????,??????!
        ELSE
            --检查是否已经进行考勤生成
            SELECT COUNT(PWF.PA_WORK_FLOW_NO)INTO V_TEMP_FLAG
            FROM PA_WORK_FLOW PWF
            WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO
            AND PWF.AR_MONTH_CAL_FLAG = 1;
            
            IF V_TEMP_FLAG = 0 THEN
                V_RETURN := 'The month attendance is not calculated, cannott to calculate salary!'; --???????,??????!
            ELSE
              pa_month_cal_p(IN_PAY_SCHEDULE_NO,IN_ADMIN_ID,IN_CPNY_ID,'NONE',V_RETURN_VAL1);
              --更新状态
              PA_UPD_WORKFLOW_STATUS(IN_PAY_SCHEDULE_NO,
                           IN_ADMIN_ID,
                           IN_ADMIN_IP,
                           IN_CPNY_ID,
                           'paMonthCal',
                           V_RETURN_VAL2);
              V_RETURN := V_RETURN_VAL1 || '  ' || V_RETURN_VAL2 ;
            END IF;
        END IF;
      ELSIF IN_EXEC_TYPE IN ( 'paConfirm','paOpen','paUnConfirm','paUnOpen') THEN
            IF IN_EXEC_TYPE = 'paConfirm'THEN
              --检查是否已经进行过对象生成和考勤工资的计算
              SELECT COUNT(PWF.PA_WORK_FLOW_NO)INTO V_TEMP_FLAG
              FROM PA_WORK_FLOW PWF
              WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO
              AND PWF.PA_CAL_FLAG = 1;
              IF V_TEMP_FLAG = 0 THEN
                V_RETURN := 'Month salary is not generated, can not be locked!'; --???????,??????!
              END IF;
            ELSIF IN_EXEC_TYPE = 'paOpen'THEN
              --检查是否已经进行过工资确认
              SELECT COUNT(PWF.PA_WORK_FLOW_NO)INTO V_TEMP_FLAG
              FROM PA_WORK_FLOW PWF
              WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO
              AND PWF.PA_CONFIRM_FLAG = 1;
              IF V_TEMP_FLAG = 0 THEN
                V_RETURN := 'The month salary is not locked, cannot make salary open!'; --???????,????????!
              END IF; 
            ELSIF IN_EXEC_TYPE = 'paUnConfirm'THEN
              --检查是否已经进行过工资开放
              SELECT COUNT(PWF.PA_WORK_FLOW_NO)INTO V_TEMP_FLAG
              FROM PA_WORK_FLOW PWF
              WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO
              AND PWF.PA_OPEN_FLAG = 0;
              IF V_TEMP_FLAG = 0 THEN
                V_RETURN := 'Month salary is open, can not be cancelled lock!'; --???????,????????!
              END IF; 
            ELSIF IN_EXEC_TYPE = 'paUnOpen'THEN
              V_TEMP_FLAG := 1;
            END IF;
            IF V_TEMP_FLAG > 0 THEN
              --更新状态
              PA_UPD_WORKFLOW_STATUS(IN_PAY_SCHEDULE_NO,
                           IN_ADMIN_ID,
                           IN_ADMIN_IP,
                           IN_CPNY_ID,
                           IN_EXEC_TYPE,
                           V_RETURN_VAL2);
              V_RETURN := V_RETURN_VAL1 || '  ' || V_RETURN_VAL2 ;
            END IF;
      END IF;
  END IF;
  EXCEPTION
    WHEN OTHERS THEN
      V_RETURN := SQLCODE ||
               '--ERROR: PKG_PA_WORK_FLOW.PA_WORKFLOW_EXECUTE -- ' ||
               SQLERRM;
      ROLLBACK;
  END;

  /********************************
      更新工作执行状态表 记录到执行日志表
  ********************************/
  procedure PA_UPD_WORKFLOW_STATUS(IN_PAY_SCHEDULE_NO IN NUMBER,
                                IN_ADMIN_ID        IN VARCHAR2,
                                IN_ADMIN_IP        IN VARCHAR2,
                                IN_CPNY_ID         IN VARCHAR2,
                                IN_EXEC_TYPE       IN VARCHAR2,
                                V_RETURN           IN OUT VARCHAR2)IS
  V_FLOW_STEP NUMBER := 0;
  BEGIN
    --更新执行标示
    IF IN_EXEC_TYPE = 'createPaObj' THEN
      UPDATE PA_WORK_FLOW PWF
         SET PWF.OBJ_CREATE_FLAG = 1
       WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
       V_FLOW_STEP := 1 ;
    ELSIF IN_EXEC_TYPE = 'arMonthCal' THEN
      UPDATE PA_WORK_FLOW PWF
         SET PWF.AR_MONTH_CAL_FLAG = 1
       WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
       V_FLOW_STEP := 2 ;
    ELSIF IN_EXEC_TYPE = 'paMonthCal' THEN
      UPDATE PA_WORK_FLOW PWF
         SET PWF.PA_CAL_FLAG = 1
       WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
       V_FLOW_STEP := 3 ;
    ELSIF IN_EXEC_TYPE = 'paConfirm' THEN
      UPDATE PA_WORK_FLOW PWF
         SET PWF.PA_CONFIRM_FLAG = 1
       WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
       V_FLOW_STEP := 4 ;
    ELSIF IN_EXEC_TYPE = 'paOpen' THEN
      UPDATE PA_WORK_FLOW PWF
         SET PWF.PA_OPEN_FLAG = 1
       WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
      UPDATE PA_PAY_SCHEDULE PPS
         SET PPS.PA_LOCK_FLAG = 1,
         PPS.CONFIRM_DATE = SYSDATE,PPS.CONFIRM_BY=IN_ADMIN_ID,PPS.CONFIRM_IP=IN_ADMIN_IP
       WHERE PPS.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
       V_FLOW_STEP := 5 ;
    ELSIF IN_EXEC_TYPE = 'paUnConfirm' THEN
      UPDATE PA_WORK_FLOW PWF
         SET PWF.PA_CONFIRM_FLAG = 0
       WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
       V_FLOW_STEP := 6 ;
    ELSIF IN_EXEC_TYPE = 'paUnOpen' THEN
      UPDATE PA_WORK_FLOW PWF
         SET PWF.PA_OPEN_FLAG = 0
       WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
      UPDATE PA_PAY_SCHEDULE PPS
         SET PPS.PA_LOCK_FLAG = 0,
         PPS.RELIEVE_DATE = SYSDATE,PPS.RELIEVE_BY=IN_ADMIN_ID,PPS.RELIEVE_IP=IN_ADMIN_IP
       WHERE PPS.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
       V_FLOW_STEP := 7 ;
    END IF;
    --插入操作记录信息
    INSERT INTO PA_WORK_FLOW_RECORDS(PA_WORK_FLOW_RECORDS_NO,PA_WORK_FLOW_NO,FLOW_STEP,CREATE_DATE,CREATED_BY,CREATED_IP)
    SELECT PA_WORK_FLOW_RECORDS_SEQ.NEXTVAL,PWF.PA_WORK_FLOW_NO,V_FLOW_STEP,SYSDATE,IN_ADMIN_ID,IN_ADMIN_IP
    FROM PA_WORK_FLOW PWF
    WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;

    V_RETURN := 'OK';
  EXCEPTION
    WHEN OTHERS THEN
      V_RETURN := SQLCODE ||
               '--ERROR: PKG_PA_WORK_FLOW.PA_UPD_WORKFLOW_STATUS -- ' ||
               SQLERRM;
      ROLLBACK;
  END;

  /************************
  生成工资对象
  *************************/
  procedure PA_CREATE_PAY_OBJ(IN_PAY_SCHEDULE_NO IN NUMBER,
                              IN_ADMIN_ID        IN VARCHAR2,
                              IN_ADMIN_IP        IN VARCHAR2,
                              IN_CPNY_ID         IN VARCHAR2,
                              V_RETURN           IN OUT VARCHAR2) IS
  V_HR_STARTDAY_STR VARCHAR2(10) ;--??????
  V_HR_ENDDAY_STR VARCHAR2(10) ;--??????
  V_SALARY_DISTIN_NO VARCHAR2(20) ;--????
  V_SQL_STR VARCHAR2(800) ;--??sql
  V_DATE_STR VARCHAR2(20) ;--??????
  BEGIN
    --删除上次生成的数据(不包含人工维护的)
    DELETE FROM PA_PAY_OBJECT PPO
    WHERE PPO.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO
    AND PPO.CREATE_TYPE = 0 AND PPO.ACTIVITY = 1;
  
    --读取对象生成的基准
    SELECT PPS.SALARY_DISTIN_NO,
             TO_CHAR(PPS.HR_START_DATE,'YYYY-MM-DD'),TO_CHAR(PPS.HR_END_DATE,'YYYY-MM-DD')
    INTO V_SALARY_DISTIN_NO,
           V_HR_STARTDAY_STR,V_HR_ENDDAY_STR
    FROM PA_PAY_SCHEDULE PPS
    WHERE PPS.CPNY_ID = IN_CPNY_ID
    AND PPS.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO;
    
    --根据对象基准生成支付对象
    IF V_SALARY_DISTIN_NO = '14015882' THEN --???? ?????
       V_SQL_STR := 'INSERT INTO PA_PAY_OBJECT(PAY_SCHEDULE_NO,EMPID,PERSON_ID,DEPTNO,CREATE_DATE,CREATED_BY,CREATED_IP,ACTIVITY,INCLUDE_TYPE) ' ;
       V_SQL_STR := V_SQL_STR || ' SELECT ' || IN_PAY_SCHEDULE_NO || ',HRE.EMPID,HRE.PERSON_ID,HRE.DEPTNO,SYSDATE,' ;
       V_SQL_STR := V_SQL_STR || '''' || IN_ADMIN_ID || ''',''' || IN_ADMIN_IP || ''',1,1 ' ;
       V_SQL_STR := V_SQL_STR || ' FROM HR_EMPLOYEE HRE ' ;
       V_SQL_STR := V_SQL_STR || ' WHERE HRE.CPNY_ID = '''|| IN_CPNY_ID ||''' AND HRE.EMPID NOT LIKE ''11111%'' ' ;
       V_SQL_STR := V_SQL_STR || ' AND HRE.DATE_STARTED <= TO_DATE('''||V_HR_ENDDAY_STR||''',''YYYY-MM-DD'') ' ;
       V_SQL_STR := V_SQL_STR || ' AND HRE.EMP_TYPE_CODE <> ''10418'' ' ;
       V_SQL_STR := V_SQL_STR || ' AND ( HRE.DATE_LEFT IS NULL OR ( HRE.DATE_LEFT > TO_DATE('''||V_HR_STARTDAY_STR||''',''YYYY-MM-DD'')))' ; -- AND HRE.DATE_LEFT <= TO_DATE('''||V_HR_ENDDAY_STR||''',''YYYY-MM-DD'')
       V_SQL_STR := V_SQL_STR || ' AND HRE.EMPID NOT IN( SELECT PPO.EMPID FROM PA_PAY_OBJECT PPO WHERE PPO.PAY_SCHEDULE_NO = '||IN_PAY_SCHEDULE_NO||'  ) ' ;
       
    ELSE--
       V_SQL_STR := 'INSERT INTO PA_PAY_OBJECT(PAY_SCHEDULE_NO,EMPID,PERSON_ID,DEPTNO,CREATE_DATE,CREATED_BY,CREATED_IP,ACTIVITY,INCLUDE_TYPE) ' ;
       V_SQL_STR := V_SQL_STR || ' SELECT ' || IN_PAY_SCHEDULE_NO || ',HRE.EMPID,HRE.PERSON_ID,HRE.DEPTNO,SYSDATE,' ;
       V_SQL_STR := V_SQL_STR || '''' || IN_ADMIN_ID || ''',''' || IN_ADMIN_IP || ''',1,1 ' ;
       V_SQL_STR := V_SQL_STR || ' FROM HR_EMPLOYEE HRE ' ;
       V_SQL_STR := V_SQL_STR || ' WHERE HRE.CPNY_ID = '''|| IN_CPNY_ID ||''' AND HRE.EMPID NOT LIKE ''11111%'' ' ;
       V_SQL_STR := V_SQL_STR || ' AND HRE.DATE_STARTED < ADD_MONTHS(TO_DATE('''||V_HR_STARTDAY_STR||''',''YYYY-MM-DD''),11) ' ; -- NGAY VAO LAM TRC NGAY 01/12/2023
       --V_SQL_STR := V_SQL_STR || ' AND HRE.DATE_LEFT > TO_DATE('''||V_HR_STARTDAY_STR||''',''YYYY-MM-DD'') AND HRE.DATE_LEFT <= TO_DATE('''||V_HR_ENDDAY_STR||''',''YYYY-MM-DD'')' ;
       --V_SQL_STR := V_SQL_STR || ' AND (HRE.DATE_LEFT IS NULL OR HRE.DATE_LEFT >= TO_DATE('''||V_HR_ENDDAY_STR||''',''YYYY-MM-DD'')) ' ;
       V_SQL_STR := V_SQL_STR || ' AND HRE.DATE_LEFT IS NULL ' ;
       V_SQL_STR := V_SQL_STR || ' AND HRE.EMPID NOT IN( SELECT PPO.EMPID FROM PA_PAY_OBJECT PPO WHERE PPO.PAY_SCHEDULE_NO = '||IN_PAY_SCHEDULE_NO||'  ) ' ;
       
    END IF;
     
    --DBMS_OUTPUT.PUT_LINE(V_SQL_STR);

    EXECUTE IMMEDIATE V_SQL_STR ;
                  
    --更新状态
    PA_UPD_WORKFLOW_STATUS(IN_PAY_SCHEDULE_NO,
                       IN_ADMIN_ID,
                       IN_ADMIN_IP,
                       IN_CPNY_ID,
                       'createPaObj',
                       V_RETURN);
    V_RETURN := 'Generate object success'; --??????
  EXCEPTION
    WHEN OTHERS THEN
      V_RETURN := SQLCODE ||
               '--ERROR: Generate object failed -- ' || --??????
               SQLERRM;
      ROLLBACK;
  END;
  /********************************
      检查工资是否已经锁定
  ********************************/
  procedure PA_CHECK_IS_LOCK(IN_PAY_SCHEDULE_NO IN NUMBER,
                                V_RETURN           OUT NUMBER)IS
  BEGIN
      SELECT PWF.PA_CONFIRM_FLAG
      INTO V_RETURN
      FROM PA_WORK_FLOW PWF
      WHERE PWF.PAY_SCHEDULE_NO = IN_PAY_SCHEDULE_NO
      AND PWF.ACTIVITY = 1;
    EXCEPTION
    WHEN OTHERS THEN
      V_RETURN  := 0;
  END;
END PKG_PA_WORK_FLOW;
/
