CREATE OR REPLACE PROCEDURE "AR_DETAIL_CALCULATE_P"(IN_PERSON_ID   VARCHAR2,
                                                    IN_AR_DATE_STR VARCHAR2,
                                                    OUT_STR        OUT VARCHAR2)
  AUTHID CURRENT_USER IS
  VAR_CPNY_ID          HR_COMPANY.CPNY_ID%TYPE;
  VAR_COUNT            INT; --记数
  VAR_DATETYPE         AR_CALENDER.TYPEID%TYPE; --当日日期类型
  VAR_DATETYPE_REAL    AR_CALENDER.TYPEID%TYPE; --当日真是日期类型(包括HTSV待薪假) 2018/02/12 lipeng
  VAR_NEXT_DATETYPE    AR_CALENDER.TYPEID%TYPE; --下一日日期类型 为跨夜加班准备
  VAR_SHIFTNO          AR_SHIFT010.SHIFT_NO%TYPE; --员工当日班次号
  VAR_PREVIOUS_SHIFTNO AR_SHIFT010.SHIFT_NO%TYPE; --员工前日班次号
  VAR_NEXT_SHIFTNO     AR_SHIFT010.SHIFT_NO%TYPE; --员工次日班次号
  VAR_GROUPNO          VARCHAR2(10); --员工组号,如未分组则值为'constant'
  VAR_DATE_STARTED     DATE; --员工入社日期
  VAR_DATELEFT         DATE; --员工退社日期
  VAR_END_PROB_DATE    DATE; --试用期结束日期
  VAR_STAT_NO          VARCHAR2(30); --考勤区间
  VAR_POST_FAMILY      VARCHAR2(30); --职群
  VAR_POST_GRADE_NO    VARCHAR2(30); --职级
  VAR_POSITION_NO      VARCHAR2(30); --职责
  VAR_DEPT_NO          VARCHAR2(50); --部门

  VAR_ITEM_UNIT              AR_ITEM_PARAM.UNIT%TYPE; --考勤项目单位
  VAR_ITEM_UNITVALUE         AR_ITEM_PARAM.UNIT_VALUE%TYPE; --考勤项目最小单位值
  VAR_ITEM_MINVALUE          AR_ITEM_PARAM.MIN_VALUE%TYPE; --项目最小值
  VAR_ITEM_MAXVALUE          AR_ITEM_PARAM.MAX_VALUE%TYPE; --项目最大值
  VAR_ITEM_DEPENDITEM        AR_ITEM_PARAM.DEPEND_ITEM%TYPE; --依赖项目
  VAR_ITEM_REPLACEITEM       AR_ITEM_PARAM.REPLACE_ITEM%TYPE; --替换项目
  VAR_ITEM_CARDFLAG          AR_ITEM_PARAM.CARD_FLAG%TYPE; --是否参考打卡
  VAR_ITEM_CARDFROMFLAG      AR_ITEM_PARAM.CARD_FROM_FLAG%TYPE; --是否参考进厂卡
  VAR_ITEM_CARDFROMOFFSET    AR_ITEM_PARAM.CARD_FROM_OFFSET%TYPE; --与进厂卡差异值
  VAR_ITEM_CARDFROMRELATION  AR_ITEM_PARAM.CARD_FROM_RELATION%TYPE; --与进厂卡关系
  VAR_ITEM_CARDTOFLAG        AR_ITEM_PARAM.CARD_TO_FLAG%TYPE; --是否参考出厂卡
  VAR_ITEM_CARDTOOFFSET      AR_ITEM_PARAM.CARD_TO_OFFSET%TYPE; --与出厂卡差异值
  VAR_ITEM_CARDTORELATION    AR_ITEM_PARAM.CARD_TO_RELATION%TYPE; --与出厂卡关系
  VAR_ITEM_APPLYFLAG         AR_ITEM_PARAM.APPLY_FLAG%TYPE; --是否参考申请
  VAR_ITEM_APPLYTYPE         AR_ITEM_PARAM.APPLY_TYPE%TYPE; --参考申请类型
  VAR_ITEM_APPLYFULLDAYVALUE AR_ITEM_PARAM.APPLY_FULLDAY_VALUE%TYPE; --申请满一日数值
  VAR_ITEM_APPLYCARDPRIORITY AR_ITEM_PARAM.APPLY_CARD_PRIORITY%TYPE; --刷卡与申请优先级

  VAR_ITEM_DATETYPE          AR_ITEM_PARAM.DATE_TYPE%TYPE; --项目有效日期类型
  VAR_INTIME                 DATE; --入厂刷卡时间
  VAR_OUTTIME                DATE; --出厂刷卡时间
  VAR_REAL_OUTTIME           DATE;
  VAR_REAL_INTIME            DATE;
  VAR_OT_DEDUCT_TIME         NUMBER := 0; --加班扣除时间
  VAR_FROMTIME_ALLOWED       DATE; --允许入厂时间
  VAR_TOTIME_ALLOWED         DATE; --允许出厂时间
  VAR_QUANTITY               NUMBER; --考勤项目数值
  VAR_SHIFTFROMTIME          DATE; --当天应工作开始时间
  VAR_SHIFTTOTIME            DATE; --当天应工作结束时间
  VAR_PERVIOUS_SHIFTFROMTIME DATE; --前日班次开始时间
  VAR_PREVIOUS_SHIFTTOTIME   DATE; --前日班次结束时间
  VAR_NEXT_SHIFTFROMTIME     DATE; --次日班次开始时间
  VAR_NEXT_SHIFTTOTIME       DATE; --次日班次结束时间
  VAR_SHIFTHOUR              NUMBER; --当天应出勤小时数
  VAR_AR_MONTH_STR           VARCHAR2(10);
  VAR_OT_INTIME              DATE; --加班用--入厂刷卡时间
  VAR_OT_OUTTIME             DATE; --加班用--出厂刷卡时间
  VAR_OT_TEMP_INTIME         DATE; --临时
  VAR_OT_TEMP_OUTTIME        DATE; -- 临时

  VAR_OT_JJ_INTIME  DATE; -- 显示加班打卡和申请交集的时间
  VAR_OT_JJ_OUTTIME DATE; -- 显示加班打卡和申请交集的时间
  VAR_LOG_LEVEL     INT := 1; --chenchao

  VAR_FINAL_ITEM_NORMAL        INT := 141439; -- 常量，"正常出勤"的考勤项目号 16381
  VAR_FINAL_ITEM_ABSENT        INT := 141443; -- 常量，"旷工"的考勤项目号 16385
  VAR_FINAL_ITEM_LOST_CARD     INT := 14015448; -- 常量，"漏卡"的考勤项目号 14015448
  VAR_FINAL_ITEM_HOLIDAY       INT := 141440; -- 常量，"休息"的考勤项目号 16382
  VAR_FINAL_ITEM_TARDINESS     INT := 141441; -- 常量，"迟到"的考勤项目号 16383
  VAR_FINAL_ITEM_TRUANCY       INT := 141442; -- 常量，"早退"的考勤项目号 16384
  VAR_FINAL_ITEM_LOUSHUAKA     INT := 16412; -- 常量，"漏刷卡"的考勤项目号 16412
  VAR_FINAL_ITEM_LOUSHUAKA_TWO INT := 122290; -- 常量，"漏刷卡"的考勤项目号 122290
  --VAR_FINAL_ITEM_BURUJIA       INT := 141462; -- 常量，"哺乳假"的考勤项目号 90000293
  VAR_FINAL_ITEM_BURUJIA       INT := 90000293; -- 常量，"哺乳假"的考勤项目号 90000293

  VAR_BURU_DETAIL_ONE INT := 16415; -- 常量 每天一小时

  --加班项目常量 2017/11/15 LIPENG
  VAR_OT_WORKDAY_ITEM_ONE   INT := '90000295';
  VAR_OT_WORKDAY_ITEM_TWO   INT := '90000296';
  VAR_OT_WORKDAY_ITEM_THREE INT := '90000297';
  VAR_OT_SATURDAY_ITEM_ONE  INT := '14015981';    --2018/05/18
  VAR_OT_SATURDAY_ITEM_TWO  INT := '14016213';   --2018/05/18
  VAR_OT_WEEKENDS_ITEM_ONE  INT := '90000298';
  VAR_OT_WEEKENDS_ITEM_TWO  INT := '90000299';
  VAR_OT_HOLIDAY_ITEM_ONE   INT := '90000300';
  VAR_OT_HOLIDAY_ITEM_TWO   INT := '90000301';
  VAR_OT_2S3G_SUNDAY_ITEM_ONE   INT := '218198';
  VAR_OT_2S3G_SUNDAY_ITEM_TWO   INT := '278598';

  VAR_OT_DAY_START_TIME    VARCHAR2(10) := '06:00:00';  --计算白班时间段加班开始时间
  VAR_OT_DAY_END_TIME      VARCHAR2(10) := '22:00:00';  --计算白班时间段加班结束时间
  VAR_OT_NIGHT_START_TIME  VARCHAR2(10) := '22:00:00';  --计算夜班时间段加班开始时间
  VAR_OT_NIGHT_END_TIME    VARCHAR2(10) := '06:00:00';  --计算夜班时间段加班结束时间

  VAR_OT_DAY_TEMP_INTIME   DATE;
  VAR_OT_DAY_TEMP_TOTIME   DATE;
  VAR_OT_NIGHT_TEMP_INTIME DATE;
  VAR_OT_NIGHT_TEMP_TOTIME DATE;
  
  VAR_2G3S_OT_START_TIME  DATE;
  VAR_2G3S_OT_END_TIME    DATE;

  VAR_OT_UPDATE_INTIME   DATE;  --最终加入到不同类型加班的最终开始时间
  VAR_OT_UPDATE_TOTIME   DATE;  --最终加入到不同类型加班的最终结束时间

  VAR_OT_SUM  NUMBER; --员工当日加班总计   判断是否扣除时间用
  VAR_TEMP_NUMBER  NUMBER := 0; --临时变量
  VAR_TEMP_NUMBER1 NUMBER := 0; --临时数字变量1
  VAR_TEMP_DATE_ONE1 DATE;
  VAR_TEMP_DATE_ONE2 DATE;
  VAR_TEMP_NUMBER2 NUMBER := 0; --临时数字变量2
  VAR_TEMP_DATE_TWO1 DATE;
  VAR_TEMP_DATE_TWO2 DATE;
  VAR_TEMP_NUMBER3 NUMBER := 0; --临时数字变量3
  VAR_TEMP_DATE_THREE1 DATE;
  VAR_TEMP_DATE_THREE2 DATE;

  VAR_TEMP_COUNT1 NUMBER := 0;
  VAR_TEMP_COUNT2 NUMBER := 0;
  VAR_SINGLE_APPLY_OT_LENGTH NUMBER := 0;
  --加班项目常量

  V_TEST_QUANTITY      VARCHAR2(100);
  VAR_OT_REAL_INTIME   DATE; --加班真实打卡时间
  VAR_OT_REAL_OUTTIME  DATE; --加班真实打卡时间
  VAR_OT_DEDUCT        NUMBER := 0; -- 加班扣除时间
  VAR_WORKSHIFTNO      VARCHAR2(100);
  VAR_PURUJIA_QUANTITY INT := 0; -- 哺乳假时长(倍数)
  VAR_PURUJIA_CNT      INT := 0;
  VAR_XIUJIA_FROMTIME  DATE;
  VAR_XIUJIA_TOTIME    DATE;
  VAR_WUXIU_FROMTIME   DATE;
  VAR_WUXIU_TOTIME     DATE;
  VAR_UNIT             VARCHAR2(20); --20160809

  VAR_SHIFT_GROUP VARCHAR2(20);   --liepng 2017/11/29
  VAR_STATUS_CODE VARCHAR2(20);
  VAR_STATUS_NAME VARCHAR2(50);
  VAR_COUNT1 VARCHAR2(20);
  VAR_RETURN_THUY VARCHAR2(500);
  VAR_DUTY_NO VARCHAR2(200);-- chenchao,20170602,
  VAR_NO_NORMAL_SHIFT_F VARCHAR(10);--chenchao,20170602
  VAR_FINAL_HOLIDAY_OT       INT := 141446; -- 常量，"法定加班"的考勤项目号 141446,20170602
  VAR_LEFT_DATE      VARCHAR2(20);
  VAR_RETURN_DATE    VARCHAR2(20);
  /******************************************************************************
     NAME    :    -- AR_DETAIL_CALCULATE_P
     PURPOSE :    -- 计算考勤明细
     NOTES:
       1.清除 AR_DETAIL 表中未锁定记录
       2.处理班次项目:基于不同的班次项目生成记录
       3.处理申请项目:基于不同的休假项目生成记录
       4.处理班次项目数据和申请项目数据的时间，保留真实的班次和休假的开始结束时间
       5.如果有迟到早退情况，添加迟到早退项目
       6.汇总 AR_DETAIL_TEMP 表中记录,写进 AR_DETAIL, 并对数值进行格式化
       7.删除 AR_DETAIL 表中数值不符合上下限的记录

     MARK：
        1.ESS验证中，加班与加班不能重叠申请
        2.ESS验证中，加班与休假不能重叠申请
        3.ESS验证中，加班申请必须符合当日班次信息

     IMPUT   :    -- IN_PERSON_ID 员工号, IN_AR_DATE_STR 考勤日期,
     OUTPUT  :    -- OUT_STR 计算完成之后的信息
     Author  :    -- system
     CreateDate : -- 2011-12-29 15:38:08
     UpdateDate : -- 函数更改信息（包括作者、时间、更改内容等）

  ******************************************************************************/
BEGIN
  EXECUTE IMMEDIATE 'alter session set cursor_sharing = force';
  DBMS_OUTPUT.ENABLE(50000000);
  BEGIN

    /*取员工入退社日期*/
    /*如司日期为准*/
    /*工厂员工、店铺员工 不在此计算*/
    SELECT DATE_STARTED,
           DATE_LEFT,
           END_PROBATION_DATE,
           CPNY_ID,
           GET_AR_STATNO(PERSON_ID, CPNY_ID) STAT_NO
      INTO VAR_DATE_STARTED, VAR_DATELEFT, VAR_END_PROB_DATE, VAR_CPNY_ID, VAR_STAT_NO
      FROM HR_EMPLOYEE
     WHERE PERSON_ID = IN_PERSON_ID;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      OUT_STR := '员工不存在';
      RETURN;
  END;

  /*判断员工是否入社*/
  IF VAR_DATE_STARTED > TO_DATE(IN_AR_DATE_STR, 'YYYY/MM/DD') OR IN_AR_DATE_STR < '2018/06/01' THEN
    OUT_STR := '员工尚未入社';
    RETURN;
  END IF;
  --Xoa nhung du lieu nghi khong phep trong thuong lai
  DELETE from ar_detail_hae a where a.ar_date_str >= TO_CHAR(SYSDATE, 'YYYY/MM/DD') and ITEM_NO = '141443';
  
  --判断是否已经结束试用期
    IF TO_CHAR(VAR_END_PROB_DATE, 'YYYY/MM/DD') < IN_AR_DATE_STR THEN
       UPDATE HR_EMPLOYEE SET EMP_TYPE_CODE = '10414'
                         WHERE  PERSON_ID = IN_PERSON_ID
                         AND EMP_TYPE_CODE <> '10414';
    
        
        UPDATE HR_EMP_HISTORY_STATUS SET EMP_TYPE_CODE = '10414'
                         WHERE  PERSON_ID = IN_PERSON_ID
                         AND EMP_TYPE_CODE <> '10414'
                         AND DATE_STR <= IN_AR_DATE_STR 
                         AND PERSON_ID NOT IN ('35452932','35452935','35452936')
                         AND DATE_STR > TO_CHAR(VAR_END_PROB_DATE, 'YYYY/MM/DD');
      
    END IF;
    
    /*判断员工是否退社*/
  --南京离职当天计算考勤
    IF VAR_DATELEFT <= TO_DATE(IN_AR_DATE_STR, 'YYYY/MM/DD') THEN
      EXECUTE IMMEDIATE ' DELETE FROM AR_DETAIL_' || VAR_CPNY_ID ||
                        ' WHERE  PERSON_ID = :PERSON_ID ' ||
                        ' AND AR_DATE_STR >= :AR_DATE_STR '
        USING IN_PERSON_ID, TO_CHAR(VAR_DATELEFT, 'YYYY/MM/DD');
      COMMIT;
      OUT_STR := '员工已退社';
      RETURN;
    END IF;

    SELECT NVL(MAX(TO_CHAR(TO_DATE(HEI.START_DATE, 'DD/MM/YYYY'), 'YYYY/MM/DD')), '3999/01/01')  INTO VAR_LEFT_DATE
      FROM  HR_EXPERIENCE_INSIDE HEI
      WHERE HEI.TRANS_CODE IN ('14013966','14013965', '400440') --400420
        AND HEI.ACTIVITY IN ('1', '0')
        AND HEI.PERSON_ID = IN_PERSON_ID;

    SELECT NVL(MAX(TO_CHAR(TO_DATE(HEI.START_DATE, 'DD/MM/YYYY') - 1, 'YYYY/MM/DD')), '3999/01/01')  INTO VAR_RETURN_DATE
      FROM  HR_EXPERIENCE_INSIDE HEI
      WHERE HEI.TRANS_CODE = '400420'
        AND HEI.ACTIVITY IN ('1', '0')
        AND HEI.PERSON_ID = IN_PERSON_ID;
     
    IF VAR_LEFT_DATE <> '3999/01/01' AND VAR_RETURN_DATE <> '3999/01/01' AND  IN_AR_DATE_STR BETWEEN VAR_LEFT_DATE AND VAR_RETURN_DATE THEN
      EXECUTE IMMEDIATE ' DELETE FROM AR_DETAIL_' || VAR_CPNY_ID ||
                        ' WHERE  PERSON_ID = :PERSON_ID ' ||
                        ' AND AR_DATE_STR BETWEEN :AR_LEFT_DATE AND :AR_RETURN_DATE '
        USING IN_PERSON_ID, VAR_LEFT_DATE, VAR_RETURN_DATE;
      COMMIT;
      OUT_STR := '员工已退社';
      RETURN;
    END IF;
    
  /*获取当天职群信息*/
  BEGIN
    SELECT HIS.POST_FAMILY_NO,
           HIS.POST_GRADE_NO,
           HIS.POSITION_NO,
           HIS.DEPTNO,
           HIS.EMP_TYPE_CODE,--CASE WHEN EMP.IS_PROBATION = '1' AND HIS.EMP_TYPE_CODE = '10420' THEN '10414' ELSE HIS.EMP_TYPE_CODE END,
           GET_GLOBAL_NAME(HIS.EMP_TYPE_CODE, 'zh'),--GET_GLOBAL_NAME(CASE WHEN, 'zh'),
           HIS.SHIFT_GROUP
           --DUTY_NO  --20171129
      INTO VAR_POST_FAMILY,
           VAR_POST_GRADE_NO,
           VAR_POSITION_NO,
           VAR_DEPT_NO,
           VAR_STATUS_CODE,
           VAR_STATUS_NAME,
           VAR_SHIFT_GROUP
           --VAR_DUTY_NO  --20171129
      FROM HR_EMP_HISTORY_STATUS HIS,HR_EMPLOYEE EMP
     WHERE HIS.PERSON_ID = EMP.PERSON_ID
       AND HIS.PERSON_ID = IN_PERSON_ID
       AND HIS.DATE_STR = IN_AR_DATE_STR;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      OUT_STR := '员工不存在';
  END;

  /*如果 AR_DETAIL 表中已有当日锁定记录,则跳出计算*/
  EXECUTE IMMEDIATE 'SELECT COUNT (1) FROM AR_DETAIL_' || VAR_CPNY_ID ||
                    ' WHERE PERSON_ID = :PERSON_ID ' ||
                    ' AND AR_DATE_STR = :AR_DATE_STR ' ||
                    ' AND LOCK_YN = ''Y'' '
    INTO VAR_COUNT
    USING IN_PERSON_ID, IN_AR_DATE_STR;

  IF VAR_COUNT > 0 THEN
    OUT_STR := 'This day was lock';
    RETURN;
  END IF;
  --Update employe card of attendance
   AR_RECORD_READ_HTSV(IN_PERSON_ID, IN_AR_DATE_STR, VAR_CPNY_ID, OUT_STR);

  /*清除 AR_DETAIL 表中未上锁记录*/
  EXECUTE IMMEDIATE 'DELETE FROM AR_DETAIL_' || VAR_CPNY_ID ||
                    ' WHERE PERSON_ID = :PERSON_ID ' ||
                    ' AND AR_DATE_STR = :AR_DATE_STR '
    USING IN_PERSON_ID, IN_AR_DATE_STR;
  COMMIT;

  /*取得该员工在某天的班次和数据类型，数据类型：平时，周末，法定假*/
  VAR_SHIFTNO := GET_AR_SHIFTNO(IN_PERSON_ID, IN_AR_DATE_STR, VAR_CPNY_ID);

  VAR_PREVIOUS_SHIFTNO := GET_AR_SHIFTNO(IN_PERSON_ID, TO_CHAR(TO_DATE(IN_AR_DATE_STR, 'YYYY-MM-DD') - 1, 'YYYY/MM/DD'), VAR_CPNY_ID);
  VAR_NEXT_SHIFTNO     := GET_AR_SHIFTNO(IN_PERSON_ID, TO_CHAR(TO_DATE(IN_AR_DATE_STR, 'YYYY-MM-DD') + 1, 'YYYY/MM/DD'), VAR_CPNY_ID);
  IF VAR_LOG_LEVEL > 0 THEN
    DBMS_OUTPUT.PUT_LINE('IN_PERSON_ID ' || IN_PERSON_ID);
    DBMS_OUTPUT.PUT_LINE('IN_AR_DATE_STR ' || IN_AR_DATE_STR);
    DBMS_OUTPUT.PUT_LINE('VAR_CPNY_ID ' || VAR_CPNY_ID);
    DBMS_OUTPUT.PUT_LINE('VAR_STAT_NO ' || VAR_STAT_NO);
  END IF;

  VAR_DATETYPE := GET_AR_DATETYPE(IN_PERSON_ID, IN_AR_DATE_STR, VAR_CPNY_ID);
  VAR_DATETYPE_REAL := GET_AR_DATETYPE_DETAIL(IN_PERSON_ID, IN_AR_DATE_STR, VAR_CPNY_ID);
  VAR_NEXT_DATETYPE := GET_AR_DATETYPE(IN_PERSON_ID, TO_CHAR(TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD')+1,'YYYY/MM/DD'), VAR_CPNY_ID);
  /*if INSTR(GET_GLOBAL_NAME(VAR_SHIFTNO, 'zh'), '休息') > 0 and
     VAR_DATETYPE = '1440' and VAR_DATETYPE <> '1442' then
    VAR_DATETYPE := '1441';
  end if;
  if INSTR(GET_GLOBAL_NAME(VAR_SHIFTNO, 'zh'), '休息') = 0 and
     VAR_DATETYPE in ('1441', '1442') then
    VAR_DATETYPE := '1440';
  end if;*/

  IF VAR_STAT_NO IS NOT NULL THEN
    ---判断区间取出考勤月 若无区间按照当前月为考勤月
    VAR_AR_MONTH_STR := GET_AR_MONTH_LGE(TO_DATE(IN_AR_DATE_STR, 'YYYY/MM/DD'), VAR_CPNY_ID, VAR_STAT_NO);
  ELSE
    SELECT TO_CHAR(TO_DATE(IN_AR_DATE_STR, 'YYYY/MM/DD'), 'YYYYMM')
      INTO VAR_AR_MONTH_STR
      FROM DUAL;
  END IF;

  IF VAR_LOG_LEVEL > 0 THEN
    DBMS_OUTPUT.PUT_LINE('---------VAR_AR_MONTH_STR -----: ' || VAR_AR_MONTH_STR);
    DBMS_OUTPUT.PUT_LINE('---------VAR_SHIFTNO-----------: ' || VAR_SHIFTNO);
    DBMS_OUTPUT.PUT_LINE('---------VAR_PREVIOUS_SHIFTNO--: ' || VAR_PREVIOUS_SHIFTNO);
    DBMS_OUTPUT.PUT_LINE('---------VAR_NEXT_SHIFTNO1-----: ' || VAR_NEXT_SHIFTNO);
  END IF;

  BEGIN
    /*取员工所在组号,若无组信息则为'constant'*/
    SELECT GROUP_NO
      INTO VAR_GROUPNO
      FROM AR_EMP_GROUP
     WHERE PERSON_ID = IN_PERSON_ID;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      VAR_GROUPNO := 'constant';
    WHEN OTHERS THEN
      OUT_STR := '取员工分组信息错误,请检查设置';
      RETURN;
  END;

  BEGIN
    /*取出前日班次标准开始、结束时间*/
    SELECT MIN(BEGIN_DAY_OFFSET +
               TO_DATE(IN_AR_DATE_STR || ' ' ||
                       TO_CHAR(FROM_TIME, 'HH24:mi:ss'),
                       'YYYY/MM/DD HH24:mi:ss') - 1),
           MAX(END_DAY_OFFSET +
               TO_DATE(IN_AR_DATE_STR || ' ' ||
                       TO_CHAR(TO_TIME, 'HH24:mi:ss'),
                       'YYYY/MM/DD HH24:mi:ss') - 1)
      INTO VAR_PERVIOUS_SHIFTFROMTIME, VAR_PREVIOUS_SHIFTTOTIME
      FROM AR_SHIFT020
     WHERE SHIFT_NO = VAR_PREVIOUS_SHIFTNO;
    ---  DBMS_OUTPUT.PUT_LINE('---------VAR_SHIFTNO-----------: ' || VAR_PERVIOUS_SHIFTFROMTIME || VAR_PREVIOUS_SHIFTTOTIME );
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      VAR_PREVIOUS_SHIFTTOTIME := TO_DATE(IN_AR_DATE_STR || ' 00:00:00',
                                          'YYYY/MM/DD HH24:MI:SS') - 1;
  END;

  BEGIN
    /*取出次日班次标准开始、结束时间*/
    SELECT MIN(BEGIN_DAY_OFFSET +
               TO_DATE(IN_AR_DATE_STR || ' ' ||
                       TO_CHAR(FROM_TIME, 'HH24:mi:ss'),
                       'YYYY/MM/DD HH24:mi:ss') + 1),
           MAX(END_DAY_OFFSET +
               TO_DATE(IN_AR_DATE_STR || ' ' ||
                       TO_CHAR(TO_TIME, 'HH24:mi:ss'),
                       'YYYY/MM/DD HH24:mi:ss') + 1)
      INTO VAR_NEXT_SHIFTFROMTIME, VAR_NEXT_SHIFTTOTIME
      FROM AR_SHIFT020
     WHERE SHIFT_NO = VAR_NEXT_SHIFTNO;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      VAR_NEXT_SHIFTFROMTIME := TO_DATE(IN_AR_DATE_STR || ' 23:59:00', 'YYYY/MM/DD HH24:MI:SS') + 1;
  END;
  ---DBMS_OUTPUT.PUT_LINE('---2--- '||TRUNC((SYSDATE - VAR_TIME) * 24 * 60 * 60 * 1000 + 0.005, 2) ||  ' 秒. ');

  IF VAR_LOG_LEVEL > 0 THEN
    DBMS_OUTPUT.PUT_LINE('---------var_shiftno---------:' || TO_CHAR(VAR_SHIFTNO));
    DBMS_OUTPUT.PUT_LINE('---------var_groupno---------:' || TO_CHAR(VAR_GROUPNO));
    DBMS_OUTPUT.PUT_LINE('---------var_datetype--------:' || TO_CHAR(VAR_DATETYPE));
  END IF;

  /***************************************班次项目循环开始************************************/
  DECLARE
    /*针对不同的项目取出当天标准开始结束时间*/
    CURSOR CUR_AR_SHIFT IS
      SELECT MIN(BEGIN_DAY_OFFSET -- 班次可能存在多条班次信息
                 + TO_DATE(IN_AR_DATE_STR || ' ' ||
                           TO_CHAR(FROM_TIME, 'HH24:mi:ss'),
                           'YYYY/MM/DD HH24:mi:ss')) FROM_TIME,
             MAX(END_DAY_OFFSET +
                 TO_DATE(IN_AR_DATE_STR || ' ' ||
                         TO_CHAR(TO_TIME, 'HH24:mi:ss'),
                         'YYYY/MM/DD HH24:mi:ss')) TO_TIME,
             ITEM_NO
        FROM AR_SHIFT020
       WHERE SHIFT_NO = VAR_SHIFTNO
       GROUP BY ITEM_NO;

    AR_SHIFT_ROW CUR_AR_SHIFT%ROWTYPE;
  BEGIN
    OPEN CUR_AR_SHIFT;

    /*循环班次CURSOR*/
    LOOP
      FETCH CUR_AR_SHIFT
        INTO AR_SHIFT_ROW;

      EXIT WHEN CUR_AR_SHIFT%NOTFOUND;

      /*日志输出：班次对应的项目，开始结束时间*/
      IF VAR_LOG_LEVEL > 0 THEN
        DBMS_OUTPUT.PUT_LINE('=====班次项目=====' || TO_CHAR(AR_SHIFT_ROW.ITEM_NO));
        DBMS_OUTPUT.PUT_LINE('---------from_time-------:' || TO_CHAR(AR_SHIFT_ROW.FROM_TIME, 'YYYY-MM-DD HH24:MI:SS'));
        DBMS_OUTPUT.PUT_LINE('---------to_time---------:' || TO_CHAR(AR_SHIFT_ROW.TO_TIME, 'YYYY-MM-DD HH24:MI:SS'));
      END IF;

      BEGIN
        /*取当前班次对应的考勤项目的参数*/
        SELECT AR_ITEM_PARAM.UNIT,
               UNIT_VALUE,
               MIN_VALUE,
               MAX_VALUE,
               DEPEND_ITEM,
               REPLACE_ITEM,
               CARD_FLAG,
               CARD_FROM_FLAG,
               CARD_FROM_OFFSET,
               CARD_FROM_RELATION,
               CARD_TO_FLAG,
               CARD_TO_OFFSET,
               CARD_TO_RELATION,
               APPLY_FLAG,
               APPLY_TYPE,
               APPLY_FULLDAY_VALUE,
               APPLY_CARD_PRIORITY,
               DATE_TYPE
          INTO VAR_ITEM_UNIT,
               VAR_ITEM_UNITVALUE,
               VAR_ITEM_MINVALUE,
               VAR_ITEM_MAXVALUE,
               VAR_ITEM_DEPENDITEM,
               VAR_ITEM_REPLACEITEM,
               VAR_ITEM_CARDFLAG,
               VAR_ITEM_CARDFROMFLAG,
               VAR_ITEM_CARDFROMOFFSET,
               VAR_ITEM_CARDFROMRELATION,
               VAR_ITEM_CARDTOFLAG,
               VAR_ITEM_CARDTOOFFSET,
               VAR_ITEM_CARDTORELATION,
               VAR_ITEM_APPLYFLAG,
               VAR_ITEM_APPLYTYPE,
               VAR_ITEM_APPLYFULLDAYVALUE,
               VAR_ITEM_APPLYCARDPRIORITY,
               VAR_ITEM_DATETYPE
          FROM AR_ITEM, AR_ITEM_PARAM
         WHERE AR_ITEM.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
           AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID
           AND AR_ITEM.ITEM_NO = AR_SHIFT_ROW.ITEM_NO
           AND GROUP_NO =
               (SELECT DECODE(COUNT(1), 1, VAR_GROUPNO, 'constant')
                  FROM AR_ITEM_PARAM AIP
                 WHERE AIP.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
                   AND AIP.GROUP_NO = VAR_GROUPNO
                   AND AIP.CPNY_ID = VAR_CPNY_ID);
      EXCEPTION
        WHEN NO_DATA_FOUND -- 考勤项目没有对应的参数，退出procedure
         THEN
          OUT_STR := '考勤项目 (' || TO_CHAR(AR_SHIFT_ROW.ITEM_NO) || ') 设置错误,请检查设置';
          IF VAR_LOG_LEVEL > 0 THEN
            RETURN;
          END IF;
      END;

      /********************************判断是否参考打卡********************************/
      IF VAR_LOG_LEVEL > 0 THEN
        DBMS_OUTPUT.PUT_LINE('--------判断是否参考打卡---------' || VAR_ITEM_CARDFLAG);
      END IF;
      /*****-------------------参考打卡---------------------*****/
      IF VAR_ITEM_CARDFLAG = 1 THEN
        -- 根据考勤项目单位，统一将打卡的开始和结束位移时间换算成“天”的单位
        CASE VAR_ITEM_UNIT
          WHEN 'MINUTE' THEN
            BEGIN
              VAR_ITEM_CARDFROMOFFSET := VAR_ITEM_CARDFROMOFFSET / 24 / 60;
              VAR_ITEM_CARDTOOFFSET   := VAR_ITEM_CARDTOOFFSET / 24 / 60;
            END;
          WHEN 'HOUR' THEN
            BEGIN
              VAR_ITEM_CARDFROMOFFSET := VAR_ITEM_CARDFROMOFFSET / 24;
              VAR_ITEM_CARDTOOFFSET   := VAR_ITEM_CARDTOOFFSET / 24;
            END;
          WHEN 'DAY' THEN
            BEGIN
              VAR_ITEM_CARDFROMOFFSET := VAR_ITEM_CARDFROMOFFSET;
              VAR_ITEM_CARDTOOFFSET   := VAR_ITEM_CARDTOOFFSET;
            END;
          ELSE
            BEGIN
              OUT_STR := '考勤项目 (' || TO_CHAR(AR_SHIFT_ROW.ITEM_NO) || ') 单位设置错误,请检查设置';
              RETURN;
            END;
        END CASE;

        /*根据考勤项目的打卡开始时间的偏移方向，取得最终入厂的允许时间*/
        CASE VAR_ITEM_CARDFROMRELATION
          WHEN '＞' THEN
            VAR_FROMTIME_ALLOWED := AR_SHIFT_ROW.FROM_TIME +
                                    VAR_ITEM_CARDFROMOFFSET;
          WHEN '＜' THEN
            VAR_FROMTIME_ALLOWED := AR_SHIFT_ROW.FROM_TIME -
                                    VAR_ITEM_CARDFROMOFFSET;
          ELSE
            VAR_FROMTIME_ALLOWED := AR_SHIFT_ROW.FROM_TIME;
        END CASE;

        /*根据考勤项目的打卡结束时间的偏移方向，取得最终出厂的允许时间*/
        CASE VAR_ITEM_CARDTORELATION
          WHEN '＞' THEN
            VAR_TOTIME_ALLOWED := AR_SHIFT_ROW.TO_TIME +
                                  VAR_ITEM_CARDTOOFFSET;
          WHEN '＜' THEN
            VAR_TOTIME_ALLOWED := AR_SHIFT_ROW.TO_TIME -
                                  VAR_ITEM_CARDTOOFFSET;
          ELSE
            VAR_TOTIME_ALLOWED := AR_SHIFT_ROW.TO_TIME;
        END CASE;

        /*判断是否参考入厂打卡数据*/
        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('--------判断是否参考入厂打卡---------' || VAR_ITEM_CARDFROMFLAG);
          DBMS_OUTPUT.PUT_LINE('VAR_FROMTIME_ALLOWED------' || to_char(VAR_FROMTIME_ALLOWED, 'YYYY-MM-DD HH24:MI:SS'));
          DBMS_OUTPUT.PUT_LINE('VAR_PREVIOUS_SHIFTTOTIME--' || to_char(VAR_PREVIOUS_SHIFTTOTIME, 'YYYY-MM-DD HH24:MI:SS'));
          DBMS_OUTPUT.PUT_LINE('VAR_FROMTIME_ALLOWED------' || to_char(VAR_FROMTIME_ALLOWED, 'YYYY-MM-DD HH24:MI:SS'));
          DBMS_OUTPUT.PUT_LINE('VAR_PERVIOUS_SHIFTFROMTIME' || to_char(VAR_PERVIOUS_SHIFTFROMTIME, 'YYYY-MM-DD HH24:MI:SS'));
        END IF;
        /*参考入厂打卡数据*/
        IF VAR_ITEM_CARDFROMFLAG = 1 THEN
          BEGIN

            /*取前日标准下班时间之后，当日标准上班时间之前的最后一次入厂卡*/
            EXECUTE IMMEDIATE ' SELECT MIN(A.R_TIME) ' ||
                              ' FROM AR_MAC_RECORDS_' || VAR_CPNY_ID ||
                              ' A WHERE A.PERSON_ID = :PERSON_ID ' ||
                              ' AND A.ACTIVITY = 1 ' ||
                              ' AND A.DOOR_TYPE = ''IN'' ' ||
                              ' AND A.AR_DATE_STR = :AR_DATE_STR '
              INTO VAR_INTIME
              USING IN_PERSON_ID, IN_AR_DATE_STR;
          EXCEPTION
            WHEN NO_DATA_FOUND THEN
              VAR_INTIME := TO_DATE(NULL);
          END;

          VAR_OT_INTIME := VAR_INTIME; --取出当天打卡数据（ 加班计算参数）
          VAR_REAL_INTIME := VAR_INTIME;
          /*不参考入厂打卡数据*/
        ELSE
          /*如果不参考入厂卡,则取班次开始时间为入厂时间*/
          VAR_INTIME := AR_SHIFT_ROW.FROM_TIME;
        END IF;

        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('入厂时间: ' || TO_CHAR(VAR_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
        END IF;

        /*参考出厂打卡数据*/
        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('--------判断是否参考出厂打卡---------' || VAR_ITEM_CARDTOFLAG);
          DBMS_OUTPUT.PUT_LINE(to_char(VAR_TOTIME_ALLOWED, 'YYYY-MM-DD HH24:MI:SS'));
          DBMS_OUTPUT.PUT_LINE(to_char(VAR_NEXT_SHIFTFROMTIME, 'YYYY-MM-DD HH24:MI:SS'));
          DBMS_OUTPUT.PUT_LINE(to_char(VAR_NEXT_SHIFTTOTIME, 'YYYY-MM-DD HH24:MI:SS'));
        END IF;

        IF VAR_ITEM_CARDTOFLAG = 1 THEN
          /*取标准下班时间之后，次日上班时间之前的最后一个出厂卡*/
          BEGIN

            EXECUTE IMMEDIATE ' SELECT MAX(A.R_TIME) FROM AR_MAC_RECORDS_' ||
                              VAR_CPNY_ID || ' A ' ||
                              ' WHERE A.PERSON_ID = :PERSON_ID AND A.ACTIVITY = 1 ' ||
                              ' AND (A.DOOR_TYPE <> ''IN'' OR A.DOOR_TYPE IS NULL)' ||
                              ' AND A.AR_DATE_STR = :AR_DATE_STR '
              INTO VAR_OUTTIME
              USING IN_PERSON_ID, IN_AR_DATE_STR;
          EXCEPTION
            WHEN NO_DATA_FOUND THEN
              VAR_OUTTIME := TO_DATE(NULL);
          END;
          VAR_OT_OUTTIME := VAR_OUTTIME; --取出当天打卡数据（ 加班计算参数）
          VAR_REAL_OUTTIME := VAR_OUTTIME;

          IF VAR_LOG_LEVEL > 0 THEN
            DBMS_OUTPUT.PUT_LINE('---标准出厂时间---: ' || TO_CHAR(VAR_TOTIME_ALLOWED, 'YYYY-MM-DD HH24:MI:SS'));
            DBMS_OUTPUT.PUT_LINE('---次日进厂时间---: ' || TO_CHAR(VAR_NEXT_SHIFTFROMTIME, 'YYYY-MM-DD HH24:MI:SS'));
            DBMS_OUTPUT.PUT_LINE('-----出厂时间1-----:' || TO_CHAR(VAR_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
          END IF;
          /*不参考出厂打卡数据*/
        ELSE
          /*如果不参考出厂卡,则取班次结束时间为出厂时间*/
          VAR_OUTTIME := AR_SHIFT_ROW.TO_TIME;
        END IF;

        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('---------出厂时间2---------' || TO_CHAR(VAR_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
        END IF;
        /*****-------------------不参考打卡---------------------*****/
      ELSE
        /*如果不参考打卡,则取班次始末时间为入出厂时间*/
        VAR_INTIME  := AR_SHIFT_ROW.FROM_TIME;
        VAR_OUTTIME := AR_SHIFT_ROW.TO_TIME;
      END IF;
      /*******************************判断是否参考打卡结束*************************************/
      IF VAR_LOG_LEVEL > 0 THEN
        DBMS_OUTPUT.PUT_LINE('---------最终获取到的入厂时间-----VAR_INTIME----' || TO_CHAR(VAR_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
        DBMS_OUTPUT.PUT_LINE('---------最终获取到的出厂时间-----VAR_OUTTIME----' || TO_CHAR(VAR_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
      END IF;
      /*当前项目记录置于临时表中*/
      INSERT INTO AR_DETAIL_TEMP
        (NO,
         PERSON_ID,
         ITEM_NO,
         FROM_TIME,
         TO_TIME,
         SHIFT_NO,
         AR_DATE_STR,
         AR_MONTH_STR,
         QUANTITY,
         LOCK_YN,
         DATE_TYPE,
         DATE_TYPE_REAL,
         CREATE_DATE,
         UNIT,
         ITEM_TYPE)
      VALUES
        (AR_DETAIL_TEMP_SEQ.NEXTVAL,
         IN_PERSON_ID,
         AR_SHIFT_ROW.ITEM_NO,
         VAR_INTIME,
         VAR_OUTTIME,
         VAR_SHIFTNO,
         IN_AR_DATE_STR,
         VAR_AR_MONTH_STR,
         0,
         'N',
         VAR_DATETYPE,
         VAR_DATETYPE_REAL,
         SYSDATE,
         VAR_ITEM_UNIT,
         3);

    END LOOP;
    -----   DBMS_OUTPUT.PUT_LINE('---3--- '||TRUNC((SYSDATE - VAR_TIME) * 24 * 60 * 60 * 1000 + 0.005, 2) ||  ' 秒. ');

    CLOSE CUR_AR_SHIFT;
  END;

  /***************************************班次项目循环结束************************************/

  /***************************************申请项目循环开始************************************/
  BEGIN
    /*取出当天标准上下班时间以及应工作时间*/
    SELECT MIN(BEGIN_DAY_OFFSET -- 对于“常白班”等班次可能存在多条班次信息
               + TO_DATE(IN_AR_DATE_STR || ' ' ||
                         TO_CHAR(FROM_TIME, 'HH24:mi:ss'),
                         'YYYY/MM/DD HH24:mi:ss')),
           MAX(END_DAY_OFFSET +
               TO_DATE(IN_AR_DATE_STR || ' ' ||
                       TO_CHAR(TO_TIME, 'HH24:mi:ss'),
                       'YYYY/MM/DD HH24:mi:ss')),
           (SUM(((END_DAY_OFFSET +
                TO_DATE(IN_AR_DATE_STR || ' ' ||
                          TO_CHAR(TO_TIME, 'HH24:mi:ss'),
                          'YYYY/MM/DD HH24:mi:ss')) -
                (BEGIN_DAY_OFFSET +
                TO_DATE(IN_AR_DATE_STR || ' ' ||
                          TO_CHAR(FROM_TIME, 'HH24:mi:ss'),
                          'YYYY/MM/DD HH24:mi:ss'))) * 24) -
           MAX(A1.DEDUCT_TIME))
      INTO VAR_SHIFTFROMTIME, VAR_SHIFTTOTIME, VAR_SHIFTHOUR
      FROM AR_SHIFT020 A2, AR_SHIFT010 A1
     WHERE A2.SHIFT_NO = A1.SHIFT_NO
       AND A2.SHIFT_NO = VAR_SHIFTNO
       AND ITEM_NO IN
           (SELECT T.ITEM_NO FROM AR_ITEM T WHERE T.ITEM_GROUP_CODE = '1432');
    -- 对于数据类型为"平时"，需要加上考勤项目为"正常出勤"的条件,班次有可能对应其他的考勤项目，
    -- 例如：有默认加班时，会对应考勤项目"平时加班"，计算应工作时间不应该包含这部分时间
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      /*如果取不出当天应工作时间(休息的班次),则取一整天做为始末时间, 取0作为当日应出勤小时*/
      VAR_SHIFTFROMTIME := TO_DATE(IN_AR_DATE_STR || ' 00:00:00',
                                   'YYYY/MM/DD HH24:MI:SS');
      VAR_SHIFTTOTIME   := VAR_SHIFTFROMTIME + 1;
      VAR_SHIFTHOUR     := 0;
  END;
  ----DBMS_OUTPUT.PUT_LINE('---4--- '||TRUNC((SYSDATE - VAR_TIME) * 24 * 60 * 60 * 1000 + 0.005, 2) ||  ' 秒. ');

  /*如果应工作时间段始末相等,则取一整天做为始末时间*/
  IF VAR_SHIFTFROMTIME = VAR_SHIFTTOTIME THEN
    VAR_SHIFTFROMTIME := TO_DATE(IN_AR_DATE_STR || ' 00:00:00',
                                 'YYYY/MM/DD HH24:MI:SS');
    VAR_SHIFTTOTIME   := VAR_SHIFTFROMTIME + 1;
  END IF;

  IF VAR_LOG_LEVEL > 0 THEN
    DBMS_OUTPUT.PUT_LINE('------班次应工作开始时间------: ' ||
                         TO_CHAR(VAR_SHIFTFROMTIME,
                                 'YYYY-MM-DD HH24:MI:SS'));
    DBMS_OUTPUT.PUT_LINE('------班次应工作结束时间------: ' ||
                         TO_CHAR(VAR_SHIFTTOTIME, 'YYYY-MM-DD HH24:MI:SS'));
    DBMS_OUTPUT.PUT_LINE('------班次应工作小时数------: ' ||
                         TO_CHAR(VAR_SHIFTHOUR));
    DBMS_OUTPUT.PUT_LINE('------申请项目循环---开始------');
  END IF;

  /*申请项目条件:1.申请标志, 2.活跃性, 3.组号(有组号时取组号项,无组号时取constant项)*/

  /*取得所有的考勤项目以及项目对应的申请类型，条件："有效日期类型"包含员工当天对应的数据类型*/
  DECLARE
    CURSOR CUR_AR_APPLY IS
    --------测试时用---------
      SELECT AR_ITEM_PARAM.ITEM_NO    AS ITEM_NO,
             ITEM.CONTENT             ITEM_NAME,
             AR_ITEM_PARAM.APPLY_TYPE,
             APP.CONTENT              APPLY_TYPE_NAME
        FROM AR_ITEM_PARAM, SY_GLOBAL_NAME ITEM, SY_GLOBAL_NAME APP
       WHERE AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID
         AND AR_ITEM_PARAM.APPLY_FLAG = 1 -- 参考申请标志为"是"
         AND AR_ITEM_PARAM.ACTIVITY = 1
         AND AR_ITEM_PARAM.ITEM_NO = ITEM.NO(+)
         AND ITEM.LANGUAGE(+) = 'zh'
         AND AR_ITEM_PARAM.APPLY_TYPE = APP.NO(+)
         AND APP.LANGUAGE(+) = 'zh'
         AND INSTR(AR_ITEM_PARAM.DATE_TYPE, VAR_DATETYPE) <> 0 -- 该考勤项目的有效日期类型里是否包含员工当天的数据类型
         AND AR_ITEM_PARAM.GROUP_NO =
             (SELECT DECODE(COUNT(1), 1, VAR_GROUPNO, 'constant')
                FROM AR_ITEM_PARAM AIP
               WHERE AIP.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
                 AND AIP.GROUP_NO = VAR_GROUPNO
                 AND AIP.CPNY_ID = VAR_CPNY_ID);
    AR_APPLY_ROW CUR_AR_APPLY%ROWTYPE;

  BEGIN
    OPEN CUR_AR_APPLY;
    LOOP
      FETCH CUR_AR_APPLY
        INTO AR_APPLY_ROW;
      EXIT WHEN CUR_AR_APPLY%NOTFOUND;
      BEGIN
        /*取项目参数*/

        SELECT AR_ITEM_PARAM.UNIT,
               UNIT_VALUE,
               MIN_VALUE,
               MAX_VALUE,
               DEPEND_ITEM,
               REPLACE_ITEM,
               CARD_FLAG,
               CARD_FROM_FLAG,
               CARD_FROM_OFFSET,
               CARD_FROM_RELATION,
               CARD_TO_FLAG,
               CARD_TO_OFFSET,
               CARD_TO_RELATION,
               APPLY_FLAG,
               APPLY_TYPE,
               APPLY_FULLDAY_VALUE,
               APPLY_CARD_PRIORITY,
               DATE_TYPE
          INTO VAR_ITEM_UNIT,
               VAR_ITEM_UNITVALUE,
               VAR_ITEM_MINVALUE,
               VAR_ITEM_MAXVALUE,
               VAR_ITEM_DEPENDITEM,
               VAR_ITEM_REPLACEITEM,
               VAR_ITEM_CARDFLAG,
               VAR_ITEM_CARDFROMFLAG,
               VAR_ITEM_CARDFROMOFFSET,
               VAR_ITEM_CARDFROMRELATION,
               VAR_ITEM_CARDTOFLAG,
               VAR_ITEM_CARDTOOFFSET,
               VAR_ITEM_CARDTORELATION,
               VAR_ITEM_APPLYFLAG,
               VAR_ITEM_APPLYTYPE,
               VAR_ITEM_APPLYFULLDAYVALUE,
               VAR_ITEM_APPLYCARDPRIORITY,
               VAR_ITEM_DATETYPE
          FROM AR_ITEM, AR_ITEM_PARAM
         WHERE AR_ITEM.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
           AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID
           AND AR_ITEM.ITEM_NO = AR_APPLY_ROW.ITEM_NO
           AND GROUP_NO =
               (SELECT DECODE(COUNT(1), 1, VAR_GROUPNO, 'constant')
                  FROM AR_ITEM_PARAM AIP
                 WHERE AIP.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
                   AND AIP.GROUP_NO = VAR_GROUPNO
                   AND AIP.CPNY_ID = VAR_CPNY_ID);
      EXCEPTION
        WHEN NO_DATA_FOUND THEN
          OUT_STR := '考勤项目 (' || TO_CHAR(AR_APPLY_ROW.ITEM_NO) ||
                     ') 设置错误,请检查设置';

          RETURN;
      END;
      ----DBMS_OUTPUT.PUT_LINE('---6--- '||TRUNC((SYSDATE - VAR_TIME) * 24 * 60 * 60 * 1000 + 0.005, 2) ||  ' 秒. ');

      IF VAR_LOG_LEVEL > 0 THEN
        DBMS_OUTPUT.PUT_LINE('---班次--VAR_SHIFTFROMTIME' || TO_CHAR(VAR_SHIFTFROMTIME, 'yyyy-mm-dd hh24:mi:ss'));
        DBMS_OUTPUT.PUT_LINE('---班次--VAR_SHIFTTOTIME_bbb' || TO_CHAR(VAR_SHIFTTOTIME, 'yyyy-mm-dd hh24:mi:ss'));
        DBMS_OUTPUT.PUT_LINE('---申请项目860-----' || AR_APPLY_ROW.ITEM_NO ||  '------' || AR_APPLY_ROW.ITEM_NAME);
        DBMS_OUTPUT.PUT_LINE('---申请类型-----' || AR_APPLY_ROW.APPLY_TYPE ||  '------' || AR_APPLY_ROW.APPLY_TYPE_NAME);
        DBMS_OUTPUT.PUT_LINE('---VAR_INTIME-----'  || VAR_INTIME);
        DBMS_OUTPUT.PUT_LINE('---VAR_OUTTIME-----'  || VAR_OUTTIME);
        DBMS_OUTPUT.PUT_LINE('---IN_PERSON_ID-----'  || IN_PERSON_ID);
        DBMS_OUTPUT.PUT_LINE('---VAR_CPNY_ID-----'  || VAR_CPNY_ID);
        DBMS_OUTPUT.PUT_LINE('---IN_AR_DATE_STR-----'  || IN_AR_DATE_STR);
        DBMS_OUTPUT.PUT_LINE('---VAR_SHIFTFROMTIME-----'  || VAR_SHIFTFROMTIME);
        DBMS_OUTPUT.PUT_LINE('---VAR_SHIFTTOTIME-----'  || VAR_SHIFTTOTIME);
        DBMS_OUTPUT.PUT_LINE('---VAR_GROUPNO-----'  || VAR_GROUPNO);
        DBMS_OUTPUT.PUT_LINE('---AR_APPLY_ROW.ITEM_NO-----'  || AR_APPLY_ROW.ITEM_NO);
         DBMS_OUTPUT.PUT_LINE('---AR_APPLY_ROW.APPLY_TYPE-----'  || AR_APPLY_ROW.APPLY_TYPE);
      END IF;

      /*循环 AR_APPLY_RESULT 表中记录*/
      DECLARE
        CURSOR CUR_ES_APPLY IS

          SELECT APP.APPLY_DATE,
                 nvl(APP.FROM_TIME, VAR_INTIME) FROM_TIME, --如果申请时间为空 插入实际刷卡时间
                 nvl(APP.TO_TIME, VAR_OUTTIME) TO_TIME, --如果申请时间为空 插入实际刷卡时间
                 nvl(APP.APPLY_DEDUCT, 0) APPLY_DEDUCT,
                 APP.APPLY_TYPE,
                 nvl(APP.QUANTITY, 0) TEMP_QUANTITY,
                 NVL(APP.DEDUCT_YN * 0.5,0) OT_MEAL_DEDUCT   --2018/01/31 判断是否扣除平日加班的0.5小时吃饭
            FROM AR_APPLY_RESULT APP, AR_ITEM AI, AR_ITEM_PARAM AIP
           WHERE APP.APPLY_TYPE = AIP.APPLY_TYPE
             AND AIP.ITEM_NO = AI.ITEM_NO
             AND APP.PERSON_ID = IN_PERSON_ID
             AND AIP.CPNY_ID = VAR_CPNY_ID
             AND AIP.APPLY_TYPE = AR_APPLY_ROW.APPLY_TYPE
             AND AIP.ITEM_NO = AR_APPLY_ROW.ITEM_NO
             AND APP.Activity = 1
             AND ((AI.ITEM_GROUP_CODE = '1433' and
                 APP.APPLY_DATE = TO_DATE(IN_AR_DATE_STR, 'YYYY/MM/DD')) OR
                 (AI.ITEM_GROUP_CODE <> '1433' and
                 TO_DATE(IN_AR_DATE_STR, 'YYYY/MM/DD') BETWEEN
                 APP.FROM_TIME AND APP.TO_TIME) OR
                 (AI.ITEM_GROUP_CODE <> '1433' and
                 TO_DATE(IN_AR_DATE_STR, 'YYYY/MM/DD') =
                 TO_DATE(to_char(APP.FROM_TIME, 'YYYY/MM/DD'),
                           'YYYY/MM/DD')) OR
                 (AI.ITEM_GROUP_CODE <> '1433' and
                 ((APP.FROM_TIME between VAR_SHIFTFROMTIME and
                 VAR_SHIFTTOTIME) or
                 (APP.TO_TIME between VAR_SHIFTFROMTIME and
                 VAR_SHIFTTOTIME))))
             AND AIP.GROUP_NO =
                 (SELECT DECODE(COUNT(1), 1, VAR_GROUPNO, 'constant')
                    FROM AR_ITEM_PARAM AP
                   WHERE AP.ITEM_NO = AR_APPLY_ROW.ITEM_NO
                     AND AP.GROUP_NO = VAR_GROUPNO
                     AND AP.CPNY_ID = VAR_CPNY_ID);

        ES_APPLY_ROW CUR_ES_APPLY%ROWTYPE;
        
      BEGIN
        OPEN CUR_ES_APPLY;
        /***********************************循环适用于当天的考勤申请数据******************************/
        LOOP
          FETCH CUR_ES_APPLY
            INTO ES_APPLY_ROW;

          EXIT WHEN CUR_ES_APPLY%NOTFOUND;

          IF VAR_LOG_LEVEL > 0 THEN
            DBMS_OUTPUT.PUT_LINE('=====申请项目=====' || TO_CHAR(AR_APPLY_ROW.ITEM_NO));
          END IF;

          /* 直接取申请始末时间作为进出门时间 */
          VAR_INTIME         := ES_APPLY_ROW.FROM_TIME;
          VAR_OUTTIME        := ES_APPLY_ROW.TO_TIME;
          VAR_OT_DEDUCT_TIME := ES_APPLY_ROW.APPLY_DEDUCT;
          IF VAR_LOG_LEVEL > 0 THEN
            DBMS_OUTPUT.PUT_LINE('-----申请项目---开始时间-----' || TO_CHAR(VAR_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
            DBMS_OUTPUT.PUT_LINE('-----申请项目---结束时间-----' || TO_CHAR(VAR_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
            DBMS_OUTPUT.PUT_LINE('-----申请项目---扣除时间-----' || VAR_OT_DEDUCT_TIME);
          END IF;

          /*申请日期为空(休假申请).-----休假申请:取申请的时间与班次时间的交集; 加班申请:取申请的进出门时间*/
          IF ES_APPLY_ROW.APPLY_DATE IS NULL THEN
            IF VAR_INTIME < VAR_SHIFTFROMTIME THEN
              VAR_INTIME := VAR_SHIFTFROMTIME;
            END IF;

            IF VAR_OUTTIME > VAR_SHIFTTOTIME THEN
              VAR_OUTTIME := VAR_SHIFTTOTIME;
            END IF;
          END IF;

          --哺乳假一小时
          /*IF ES_APPLY_ROW.APPLY_TYPE = VAR_BURU_DETAIL_ONE THEN

            -- 218111           早晚总共不超过1小时
            -- 218109           早晚总共不超过2小时
            -- 218110           早晚总共不超过3小时

            ---  法人 哺乳假 每天1小时
            VAR_INTIME  := to_date(IN_AR_DATE_STR, 'YYYY-MM-DD');
            VAR_OUTTIME := to_date(IN_AR_DATE_STR, 'YYYY-MM-DD');
            --   ES_APPLY_ROW.APPLY_DEDUCT:=ES_APPLY_ROW.Detail_Type;  --//哺乳假类型放入deduct

          END IF; */

          IF VAR_LOG_LEVEL > 0 THEN
                DBMS_OUTPUT.PUT_LINE('--申请项目开始时间交集--' || TO_CHAR(VAR_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                DBMS_OUTPUT.PUT_LINE('--申请项目结束时间交集--' || TO_CHAR(VAR_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
              END IF;

              /*当前项目记录置于临时表中*/
              INSERT INTO AR_DETAIL_TEMP
                (NO,
                 PERSON_ID,
                 ITEM_NO,
                 FROM_TIME,
                 TO_TIME,
                 SHIFT_NO,
                 AR_DATE_STR,
                 AR_MONTH_STR,
                 QUANTITY,
                 LOCK_YN,
                 DATE_TYPE,
                 DATE_TYPE_REAL,
                 CREATE_DATE,
                 UNIT,
                 ITEM_TYPE,
                 TEMP_QUANTITY)
              VALUES
                (AR_DETAIL_TEMP_SEQ.NEXTVAL,
                 IN_PERSON_ID,
                 AR_APPLY_ROW.ITEM_NO,
                 VAR_INTIME,
                 VAR_OUTTIME,
                 VAR_SHIFTNO,
                 IN_AR_DATE_STR,
                 VAR_AR_MONTH_STR,
                 --((VAR_OUTTIME - VAR_INTIME)*24 - NVL(ES_APPLY_ROW.APPLY_DEDUCT,0)),
                 --注：这里插入的是申请时的扣除时间，在后面的处理中会用（申请结束时间-申请开始时间-此处的QUANTITY=时间长度）
                 CASE WHEN AR_APPLY_ROW.ITEM_NO = VAR_OT_WORKDAY_ITEM_ONE
                               AND GET_OT_LENGTH_SPC(IN_PERSON_ID,
                                                     VAR_CPNY_ID,
                                                     REPLACE(REPLACE(IN_AR_DATE_STR,'/','.'),'-','.'),
                                                     '32',
                                                     TO_CHAR(VAR_INTIME,'HH24:MI'),
                                                     TO_CHAR(VAR_OUTTIME,'HH24:MI'),
                                                     '0' ) < 2 
                               AND CEIL(GET_AR_CROSSTIME(VAR_INTIME,
                                             VAR_OUTTIME,
                                             TO_DATE(IN_AR_DATE_STR || ' 17:33:00','YYYY.MM.DD HH24:MI:SS'),
                                             TO_DATE(IN_AR_DATE_STR || ' 18:33:00','YYYY.MM.DD HH24:MI:SS'))*24*60) >= 30 THEN
                                             
                      NVL((ES_APPLY_ROW.APPLY_DEDUCT + ES_APPLY_ROW.OT_MEAL_DEDUCT) * 60, 0)
                      
                           WHEN AR_APPLY_ROW.ITEM_NO = VAR_OT_SATURDAY_ITEM_ONE
                              AND GET_OT_LENGTH_SPC(IN_PERSON_ID,
                                                     VAR_CPNY_ID,
                                                     REPLACE(REPLACE(IN_AR_DATE_STR,'/','.'),'-','.'),
                                                     '218181',
                                                     '13:00', --TO_CHAR(VAR_INTIME,'HH24:MI') Buoi chieu < 6 tieng
                                                     TO_CHAR(VAR_OUTTIME,'HH24:MI'),
                                                     '0' ) < 6 
                               AND CEIL(GET_AR_CROSSTIME(VAR_INTIME,
                                             VAR_OUTTIME,
                                             TO_DATE(IN_AR_DATE_STR || ' 18:18:00','YYYY.MM.DD HH24:MI:SS'),
                                             TO_DATE(IN_AR_DATE_STR || ' 19:18:00','YYYY.MM.DD HH24:MI:SS'))*24*60) >= 30 THEN  
                                             
                    NVL((ES_APPLY_ROW.APPLY_DEDUCT + ES_APPLY_ROW.OT_MEAL_DEDUCT) * 60, 0)
                    
                          WHEN AR_APPLY_ROW.ITEM_NO = VAR_OT_WEEKENDS_ITEM_ONE
                              AND GET_OT_LENGTH_SPC(IN_PERSON_ID,
                                                     VAR_CPNY_ID,
                                                     REPLACE(REPLACE(IN_AR_DATE_STR,'/','.'),'-','.'),
                                                     '33',
                                                     '13:00', --TO_CHAR(VAR_INTIME,'HH24:MI') Buoi chieu < 6 tieng
                                                     TO_CHAR(VAR_OUTTIME,'HH24:MI'),
                                                     '0' ) < 6 
                             AND CEIL(GET_AR_CROSSTIME(VAR_INTIME,
                                             VAR_OUTTIME,
                                             TO_DATE(IN_AR_DATE_STR || ' 18:18:00','YYYY.MM.DD HH24:MI:SS'),
                                             TO_DATE(IN_AR_DATE_STR || ' 19:18:00','YYYY.MM.DD HH24:MI:SS'))*24*60) >= 30 THEN  
                                             
                    NVL((ES_APPLY_ROW.APPLY_DEDUCT + ES_APPLY_ROW.OT_MEAL_DEDUCT) * 60, 0)
                    
                 ELSE
                    NVL((ES_APPLY_ROW.APPLY_DEDUCT) * 60, 0)
                 END, --2018/01/31 lipeng + OT_MEAL_DEDUCT
                 'N',
                 VAR_DATETYPE,
                 VAR_DATETYPE_REAL,
                 SYSDATE,
                 VAR_ITEM_UNIT,
                 1,
                 ES_APPLY_ROW.TEMP_QUANTITY);

          IF VAR_LOG_LEVEL > 0 THEN
            DBMS_OUTPUT.PUT_LINE('----申请的考勤项目---' || AR_APPLY_ROW.ITEM_NO);
            DBMS_OUTPUT.PUT_LINE('----申请的考勤项目---' ||  AR_APPLY_ROW.ITEM_NAME);
            DBMS_OUTPUT.PUT_LINE('----QUANLITY---' ||   NVL((ES_APPLY_ROW.APPLY_DEDUCT) * 60, 0));
            DBMS_OUTPUT.PUT_LINE('----UNIT---' ||  VAR_ITEM_UNIT);
            DBMS_OUTPUT.PUT_LINE('----TEMP_QUANTITY---' ||  ES_APPLY_ROW.TEMP_QUANTITY);
          END IF;
          /********************************循环适用于当天的考勤申请数据**************************/
        END LOOP;

        CLOSE CUR_ES_APPLY;
      END;

    END LOOP;
    ----DBMS_OUTPUT.PUT_LINE('---7--- '||TRUNC((SYSDATE - VAR_TIME) * 24 * 60 * 60 * 1000 + 0.005, 2) ||  ' 秒. ');

    CLOSE CUR_AR_APPLY;
  END;
  IF VAR_LOG_LEVEL > 0 THEN
    DBMS_OUTPUT.PUT_LINE('------申请项目循环---结束------');
  END IF;
  /***************************************申请项目循环结束************************************/

  /***************************************处理临时表中记录开始****************************/

  /*取得当前员工在记录处理前临时表中的记录数*/
  SELECT COUNT(1)
    INTO VAR_COUNT
    FROM AR_DETAIL_TEMP
   WHERE PERSON_ID = IN_PERSON_ID
     AND AR_DATE_STR = IN_AR_DATE_STR;

  IF VAR_LOG_LEVEL > 0 THEN
    DBMS_OUTPUT.PUT_LINE('处理前临时记录数: ' || TO_CHAR(VAR_COUNT));
  END IF;

  /*分别取出不同类型组的数据*/
  DECLARE

    VAR_TEMP_INTIME   DATE; --进门时间
    VAR_TEMP_OUTTIME  DATE; --出门时间
    VAR_TEMP_QUANTITY NUMBER; --考勤项目数值

    CURSOR CUR_AR_TEMP_NORMAL IS
    /*取得临时表中的考勤项目为常规项目组的记录*/
      SELECT A.NO,
             A.ITEM_NO,
             A.FROM_TIME,
             A.TO_TIME,
             A.SHIFT_NO,
             A.AR_DATE_STR,
             A.DATE_TYPE,
             C.CARD_FLAG,
             C.CARD_FROM_FLAG,
             C.CARD_TO_FLAG,
             C.APPLY_FLAG,
             C.APPLY_TYPE,
             C.APPLY_FULLDAY_VALUE,
             C.APPLY_CARD_PRIORITY,
             C.UNIT,
             C.UNIT_VALUE,
             B.ITEM_GROUP_CODE
        FROM AR_DETAIL_TEMP A, AR_ITEM B, AR_ITEM_PARAM C
       WHERE A.ITEM_NO = B.ITEM_NO
         AND A.ITEM_NO = C.ITEM_NO
         AND C.CPNY_ID = VAR_CPNY_ID
         AND B.ITEM_GROUP_CODE = '1432'
         AND C.GROUP_NO =
             (SELECT DECODE(COUNT(1), 1, VAR_GROUPNO, 'constant')
                FROM AR_ITEM_PARAM AIP
               WHERE AIP.ITEM_NO = B.ITEM_NO
                 AND AIP.GROUP_NO = VAR_GROUPNO
                 AND AIP.CPNY_ID = VAR_CPNY_ID);
    AR_TEMP_NORMAL_ROW CUR_AR_TEMP_NORMAL%ROWTYPE;

    CURSOR CUR_AR_TEMP_OT IS
    /*取得临时表中的考勤项目为加班项目组的记录*/
      SELECT A.NO,
             A.ITEM_NO,
             A.FROM_TIME,
             A.TO_TIME,
             A.SHIFT_NO,
             A.AR_DATE_STR,
             A.DATE_TYPE,
             A.QUANTITY,
             C.CARD_FLAG,
             C.CARD_FROM_FLAG,
             C.CARD_TO_FLAG,
             C.APPLY_FLAG,
             C.APPLY_TYPE,
             C.APPLY_FULLDAY_VALUE,
             C.APPLY_CARD_PRIORITY,
             C.UNIT,
             C.UNIT_VALUE,
             B.ITEM_GROUP_CODE
        FROM AR_DETAIL_TEMP A, AR_ITEM B, AR_ITEM_PARAM C
       WHERE A.ITEM_NO = B.ITEM_NO
         AND B.ITEM_GROUP_CODE = '1433'
         AND C.CPNY_ID = VAR_CPNY_ID
         AND A.ITEM_NO = C.ITEM_NO
         AND C.GROUP_NO =
             (SELECT DECODE(COUNT(1), 1, VAR_GROUPNO, 'constant')
                FROM AR_ITEM_PARAM AIP
               WHERE AIP.ITEM_NO = B.ITEM_NO
                 AND AIP.GROUP_NO = VAR_GROUPNO
                 AND AIP.CPNY_ID = VAR_CPNY_ID);
    AR_TEMP_OT_ROW CUR_AR_TEMP_OT%ROWTYPE;

    CURSOR CUR_AR_TEMP_LEAVEL IS
    /*取得临时表中的考勤项目为休假项目组、特殊项目组的记录*/
      SELECT A.NO,
             A.ITEM_NO,
             A.FROM_TIME,
             A.TO_TIME,
             A.SHIFT_NO,
             A.AR_DATE_STR,
             A.DATE_TYPE,
             A.QUANTITY,
             C.CARD_FLAG,
             C.CARD_FROM_FLAG,
             C.CARD_TO_FLAG,
             C.APPLY_FLAG,
             C.APPLY_TYPE,
             C.APPLY_FULLDAY_VALUE,
             C.APPLY_CARD_PRIORITY,
             C.UNIT,
             C.UNIT_VALUE,
             B.ITEM_GROUP_CODE
        FROM AR_DETAIL_TEMP A, AR_ITEM B, AR_ITEM_PARAM C
       WHERE A.ITEM_NO = B.ITEM_NO
         AND A.ITEM_NO = C.ITEM_NO
         AND C.CPNY_ID = VAR_CPNY_ID
         AND B.ITEM_GROUP_CODE IN ('1431', '1435')
         AND C.GROUP_NO =
             (SELECT DECODE(COUNT(1), 1, VAR_GROUPNO, 'constant')
                FROM AR_ITEM_PARAM AIP
               WHERE AIP.ITEM_NO = B.ITEM_NO
                 AND AIP.GROUP_NO = VAR_GROUPNO
                 AND AIP.CPNY_ID = VAR_CPNY_ID);
    AR_TEMP_LEAVEL_ROW CUR_AR_TEMP_LEAVEL%ROWTYPE;

    CURSOR CUR_SHIFTNORMAL IS
    /*取出当天对应的班次信息(多个时间段，不包含固定加班时间段)*/
      SELECT BEGIN_DAY_OFFSET +
             TO_DATE(IN_AR_DATE_STR || ' ' ||
                     TO_CHAR(FROM_TIME, 'HH24:mi:ss'),
                     'YYYY/MM/DD HH24:mi:ss') SHIFT_START,
             END_DAY_OFFSET +
             TO_DATE(IN_AR_DATE_STR || ' ' ||
                     TO_CHAR(TO_TIME, 'HH24:mi:ss'),
                     'YYYY/MM/DD HH24:mi:ss') SHIFT_END
        FROM AR_SHIFT020
       WHERE SHIFT_NO = VAR_SHIFTNO
         AND ITEM_NO IN (SELECT T.ITEM_NO
                           FROM AR_ITEM T
                          WHERE T.ITEM_GROUP_CODE = '1432');

    SHIFTNORMAL_ROW CUR_SHIFTNORMAL%ROWTYPE;

  BEGIN

    OPEN CUR_AR_TEMP_NORMAL;

    /*循环项目为常规组的数据*/
    LOOP
      FETCH CUR_AR_TEMP_NORMAL
        INTO AR_TEMP_NORMAL_ROW;

      EXIT WHEN CUR_AR_TEMP_NORMAL%NOTFOUND;

      /*取得真实的进出门时间(打卡时间)*/
      VAR_INTIME        := AR_TEMP_NORMAL_ROW.FROM_TIME;
      VAR_OUTTIME       := AR_TEMP_NORMAL_ROW.TO_TIME;
      VAR_TEMP_QUANTITY := 0;
      --后加防止开始时间大于结束时间MXQ
      IF VAR_INTIME > VAR_OUTTIME THEN
        VAR_OUTTIME := VAR_OUTTIME +1;
      END IF;

      IF VAR_LOG_LEVEL > 0 THEN
        DBMS_OUTPUT.PUT_LINE('--------常规组的数据循环开始-------');
        DBMS_OUTPUT.PUT_LINE('---真实的进门时间---: ' ||
                             TO_CHAR(VAR_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
        DBMS_OUTPUT.PUT_LINE('---真实的出门时间---: ' ||
                             TO_CHAR(VAR_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
      END IF;

      /***************************************循环项目为加班组的数据********************************/
      /*IF VAR_CPNY_ID ='LGECH' THEN

           AR_DETAIL_OT_SPECIAL(VAR_CPNY_ID,IN_PERSON_ID ,IN_AR_DATE_STR,VAR_INTIME,VAR_OUTTIME);

      ELSE*/
      OPEN CUR_AR_TEMP_OT;
      LOOP
        FETCH CUR_AR_TEMP_OT
          INTO AR_TEMP_OT_ROW;

        EXIT WHEN CUR_AR_TEMP_OT%NOTFOUND;

        /*取加班组项目的开始和结束时间*/
        VAR_TEMP_INTIME  := AR_TEMP_OT_ROW.FROM_TIME;
        VAR_TEMP_OUTTIME := AR_TEMP_OT_ROW.TO_TIME;
        VAR_QUANTITY     := 0;

        /*针对跨天申请的加班情况*/
        IF VAR_TEMP_INTIME > VAR_TEMP_OUTTIME THEN
          VAR_TEMP_OUTTIME := VAR_TEMP_OUTTIME+1;
        END IF;

           DBMS_OUTPUT.PUT_LINE('item_no: ' || AR_TEMP_OT_ROW.ITEM_NO );
           DBMS_OUTPUT.PUT_LINE('AR_TEMP_OT_ROW.from_time: ' || TO_CHAR(AR_TEMP_OT_ROW.FROM_TIME,'YYYY-MM-DD HH24:MI:SS') );
           DBMS_OUTPUT.PUT_LINE('VAR_INTIME: ' || TO_CHAR(VAR_INTIME,'YYYY-MM-DD HH24:MI:SS'));


        /*IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('--------加班组的真实进出门时间-------');
          DBMS_OUTPUT.PUT_LINE('---真实的进门时间---: ' ||
                               TO_CHAR(VAR_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
          DBMS_OUTPUT.PUT_LINE('---真实的出门时间---: ' ||
                               TO_CHAR(VAR_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
        END IF;*/
        
        /*针对新的循环，重新取得真实的进出门时间(打卡时间)*/
        IF AR_TEMP_OT_ROW.CARD_FLAG = 0 THEN
          
          VAR_INTIME     := VAR_TEMP_INTIME;
          VAR_OUTTIME := VAR_TEMP_OUTTIME;
          
        ELSE 
          
          VAR_INTIME := TO_DATE(TO_CHAR(AR_TEMP_NORMAL_ROW.FROM_TIME, 'YYYY-MM-DD HH24:MI'), 'YYYY-MM-DD HH24:MI');
          VAR_OUTTIME := TO_DATE(TO_CHAR(AR_TEMP_NORMAL_ROW.TO_TIME, 'YYYY-MM-DD HH24:MI'), 'YYYY-MM-DD HH24:MI'); 
          
        END IF;
        
        VAR_OT_REAL_INTIME     := VAR_INTIME;
        VAR_OT_REAL_OUTTIME := VAR_OUTTIME;
        
        --2018/10/01 针对C与2A班跨天加班
        /* IF AR_TEMP_OT_ROW.SHIFT_NO IN ('80000269','90000482') AND VAR_TEMP_OUTTIME < VAR_OT_REAL_INTIME THEN 
          VAR_TEMP_INTIME := VAR_TEMP_INTIME + 1;
          VAR_TEMP_OUTTIME := VAR_TEMP_OUTTIME + 1;
        END IF; */
        DBMS_OUTPUT.PUT_LINE('OT time -- VAR_OT_REAL_INTIME: ' || TO_CHAR(VAR_OT_REAL_INTIME,'YYYY-MM-DD HH24:MI:SS'));
        DBMS_OUTPUT.PUT_LINE('OT time -- VAR_OT_REAL_OUTTIME: ' || TO_CHAR(VAR_OT_REAL_OUTTIME,'YYYY-MM-DD HH24:MI:SS'));
        DBMS_OUTPUT.PUT_LINE('OT time -- VAR_TEMP_INTIME: ' || TO_CHAR(VAR_TEMP_INTIME,'YYYY-MM-DD HH24:MI:SS'));
        DBMS_OUTPUT.PUT_LINE('OT time -- VAR_TEMP_OUTTIME: ' || TO_CHAR(VAR_TEMP_OUTTIME,'YYYY-MM-DD HH24:MI:SS'));
        IF VAR_OT_REAL_INTIME IS NOT NULL AND VAR_OT_REAL_OUTTIME IS NOT NULL
                  AND VAR_TEMP_INTIME IS NOT NULL AND VAR_TEMP_OUTTIME IS NOT NULL 
                  AND VAR_TEMP_OUTTIME > VAR_OT_REAL_INTIME THEN

                  IF AR_TEMP_OT_ROW.CARD_FLAG = 1 THEN
                      IF VAR_OT_REAL_INTIME >= VAR_TEMP_INTIME THEN
                        VAR_OT_TEMP_INTIME := VAR_OT_REAL_INTIME;
                      ELSE
                        VAR_OT_TEMP_INTIME := VAR_TEMP_INTIME;
                      END IF;

                      IF VAR_OT_REAL_OUTTIME >= VAR_TEMP_OUTTIME THEN
                        VAR_OT_TEMP_OUTTIME := VAR_TEMP_OUTTIME;
                      ELSE
                        VAR_OT_TEMP_OUTTIME := VAR_OT_REAL_OUTTIME;
                      END IF;
                  ELSE
                        --直接取加班申请日期
                        VAR_OT_TEMP_INTIME := VAR_TEMP_INTIME;
                        VAR_OT_TEMP_OUTTIME := VAR_TEMP_OUTTIME;
                  END IF;
              
           /***************************************平日加班150%时间计算*******************************************/
                    IF AR_TEMP_OT_ROW.ITEM_NO = VAR_OT_WORKDAY_ITEM_ONE THEN --平时加班150%
                     /*06:00~2200*/
                     VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_DAY_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                     VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_DAY_END_TIME,'YYYY/MM/DD HH24:MI:SS');

                      IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                          IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                            AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('--------加班组150%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('---加班组150%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---加班组150%的加班出门时间--- 1384: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---VAR_OT_TEMP_INTIME--- 1384: ' ||
                                                 TO_CHAR(VAR_OT_TEMP_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---VAR_OT_TEMP_OUTTIME--- 1384: ' ||
                                                 TO_CHAR(VAR_OT_TEMP_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;
                      ELSE

                           VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                           VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                           IF VAR_LOG_LEVEL > 0 THEN
                              DBMS_OUTPUT.PUT_LINE('--------加班组150%加班时间-------');
                              DBMS_OUTPUT.PUT_LINE('---加班组150%的加班进门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                              DBMS_OUTPUT.PUT_LINE('---加班组150%的加班出门时间--- 1406: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                           END IF;

                           UPDATE AR_DETAIL_TEMP
                              SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                  TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                      END IF;
                      
                      /*00:00~06:00*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS');
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS');

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 AND VAR_OT_REAL_OUTTIME > VAR_SHIFTTOTIME THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                 ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;

                    END IF;
         /***************************************平日加班150%时间计算*******************************************/

         /***************************************平日加班200%时间计算*******************************************/
                    IF AR_TEMP_OT_ROW.ITEM_NO = VAR_OT_WORKDAY_ITEM_TWO THEN --平时加班200%
                    /*22:00~06:00*/
                    
                    IF VAR_NEXT_DATETYPE = '1440' THEN
                      --如果班次结束时间 > 申请开始时间 --> 申请开始时间 = 班次结束时间 hms
                    IF VAR_SHIFTTOTIME > VAR_OT_TEMP_INTIME THEN VAR_OT_TEMP_INTIME := VAR_SHIFTTOTIME; END IF;

                    VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                    VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_END_TIME,'YYYY/MM/DD HH24:MI:SS')+1;

                      IF (VAR_OT_TEMP_OUTTIME - VAR_OT_TEMP_INTIME)*24 > 2 AND VAR_OT_REAL_OUTTIME > VAR_SHIFTTOTIME
                         AND GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_INTIME + 2/24,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                          IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_INTIME + 2/24;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_INTIME + 2/24 > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_INTIME + 2/24;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('--------加班组200%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('---加班组200%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---加班组200%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                      ELSIF (VAR_OT_TEMP_OUTTIME - VAR_OT_TEMP_INTIME)*24 <= 2 AND VAR_OT_REAL_OUTTIME > VAR_SHIFTTOTIME
                         AND GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                         IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                         IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('--------加班组200%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('---加班组200%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---加班组200%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;
                      ELSE

                         VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                         VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                         UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('--------加班组200%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('---加班组200%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---加班组200%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;
                          
                           DBMS_OUTPUT.PUT_LINE('---hms VAR_OT_REAL_OUTTIME---: ' ||
                                                 TO_CHAR(VAR_OT_REAL_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---hms VAR_SHIFTTOTIME---: ' ||
                                                 TO_CHAR(VAR_SHIFTTOTIME, 'YYYY-MM-DD HH24:MI:SS'));

                      END IF;
                      
                      /*下一天平日的06:00~22:00的平日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 AND VAR_OT_TEMP_INTIME < VAR_OT_TEMP_OUTTIME THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                 ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;
                                    
                                     DBMS_OUTPUT.PUT_LINE('----hms test-------');
                                    DBMS_OUTPUT.PUT_LINE('----hms tes VAR_OT_TEMP_INTIMEt---: ' || TO_CHAR(VAR_OT_TEMP_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----hms tes VAR_OT_TEMP_OUTTIME---: ' || TO_CHAR(VAR_OT_TEMP_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----hms test VAR_OT_UPDATE_INTIME---: ' || TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----hms test VAR_OT_UPDATE_TOTIME---: ' || TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));

                             END IF;
                             --如果班次结束时间 > 申请开始时间 --> 申请开始时间 = 班次结束时间
                    IF VAR_SHIFTTOTIME > VAR_OT_TEMP_INTIME THEN VAR_OT_TEMP_INTIME := VAR_SHIFTTOTIME; END IF;
                    ELSIF VAR_NEXT_DATETYPE = '90000425' THEN
                    
                            /*带薪假*/
                            VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                            VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                              IF (VAR_OT_TEMP_OUTTIME - VAR_OT_TEMP_INTIME)*24 > 2
                                 AND GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_INTIME + 2/24,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                                  IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_INTIME + 2/24;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_INTIME + 2/24;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  UPDATE AR_DETAIL_TEMP
                                     SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                         TO_TIME   = VAR_OT_UPDATE_TOTIME

                                   WHERE NO = AR_TEMP_OT_ROW.NO;

                                  VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                                  VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                                  IF VAR_LOG_LEVEL > 0 THEN
                                    DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组200%加班时间-------');
                                    DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型--加班组200%的加班进门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型--加班组200%的加班出门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                  END IF;

                              ELSIF (VAR_OT_TEMP_OUTTIME - VAR_OT_TEMP_INTIME)*24 <= 2
                                 AND GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  UPDATE AR_DETAIL_TEMP
                                     SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                         TO_TIME   = VAR_OT_UPDATE_TOTIME

                                   WHERE NO = AR_TEMP_OT_ROW.NO;

                                  VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                                  VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                                 IF VAR_LOG_LEVEL > 0 THEN
                                    DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组200%加班时间-------');
                                    DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型--加班组200%的加班进门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型--加班组200%的加班出门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                  END IF;
                              ELSE

                                 VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                 VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                 UPDATE AR_DETAIL_TEMP
                                     SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                         TO_TIME   = VAR_OT_UPDATE_TOTIME

                                   WHERE NO = AR_TEMP_OT_ROW.NO;

                                  VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                                  VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                                  IF VAR_LOG_LEVEL > 0 THEN
                                    DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组200%加班时间-------');
                                    DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型--加班组200%的加班进门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型--加班组200%的加班出门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                  END IF;

                              END IF;
                           /*下一天带薪假的00:00~06:00的带薪假加班处理*/
                           --如果班次结束时间 > 申请开始时间 --> 申请开始时间 = 班次结束时间 hms
                           IF VAR_SHIFTTOTIME > VAR_OT_TEMP_INTIME THEN VAR_OT_TEMP_INTIME := VAR_SHIFTTOTIME; END IF;
                    
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 AND VAR_OT_TEMP_INTIME < VAR_OT_TEMP_OUTTIME THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                 ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_SATURDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;
                                    
                                    DBMS_OUTPUT.PUT_LINE('----hms test-------');
                                    DBMS_OUTPUT.PUT_LINE('----hms tes VAR_OT_TEMP_INTIMEt---: ' || TO_CHAR(VAR_OT_TEMP_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----hms tes VAR_OT_TEMP_OUTTIME---: ' || TO_CHAR(VAR_OT_TEMP_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----hms tes VAR_SHIFTTOTIMEt---: ' || TO_CHAR(VAR_SHIFTTOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----hms test VAR_OT_UPDATE_INTIME---: ' || TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----hms test VAR_OT_UPDATE_TOTIME---: ' || TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));

                             END IF;
                             
                             /*下一天带薪假的06:00~22:00的带薪假加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 AND VAR_OT_TEMP_INTIME < VAR_OT_TEMP_OUTTIME  THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                 ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_SATURDAY_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                    
                    ELSIF VAR_NEXT_DATETYPE = '1441' THEN

                            /**/
                            VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                            VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                              IF (VAR_OT_TEMP_OUTTIME - VAR_OT_TEMP_INTIME)*24 > 2
                                 AND GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_INTIME + 2/24,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                                  IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_INTIME + 2/24;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_INTIME + 2/24;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  UPDATE AR_DETAIL_TEMP
                                     SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                         TO_TIME   = VAR_OT_UPDATE_TOTIME

                                   WHERE NO = AR_TEMP_OT_ROW.NO;

                                  VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                                  VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                                  IF VAR_LOG_LEVEL > 0 THEN
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组200%加班时间-------');
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班进门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班出门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                  END IF;

                              ELSIF (VAR_OT_TEMP_OUTTIME - VAR_OT_TEMP_INTIME)*24 <= 2
                                 AND GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  UPDATE AR_DETAIL_TEMP
                                     SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                         TO_TIME   = VAR_OT_UPDATE_TOTIME

                                   WHERE NO = AR_TEMP_OT_ROW.NO;

                                  VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                                  VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                                 IF VAR_LOG_LEVEL > 0 THEN
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组200%加班时间-------');
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班进门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班出门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                  END IF;
                              ELSE

                                 VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                 VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                 UPDATE AR_DETAIL_TEMP
                                     SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                         TO_TIME   = VAR_OT_UPDATE_TOTIME

                                   WHERE NO = AR_TEMP_OT_ROW.NO;

                                  VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                                  VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                                  IF VAR_LOG_LEVEL > 0 THEN
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组200%加班时间-------');
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班进门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班出门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                  END IF;

                              END IF;
                           /*下一天周末的00:00~06:00的周末加班处理*/
                           --如果班次结束时间 > 申请开始时间 --> 申请开始时间 = 班次结束时间 hms
                    IF VAR_SHIFTTOTIME > VAR_OT_TEMP_INTIME THEN VAR_OT_TEMP_INTIME := VAR_SHIFTTOTIME; END IF;
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 AND VAR_OT_TEMP_INTIME < VAR_OT_TEMP_OUTTIME  THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                 ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WEEKENDS_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;
                                    

                             END IF;
                             
                             /*下一天周末的06:00~22:00的周末加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 AND VAR_OT_TEMP_INTIME < VAR_OT_TEMP_OUTTIME THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                 ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WEEKENDS_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;
                                    
                                    DBMS_OUTPUT.PUT_LINE('----hms test-------');
                                    DBMS_OUTPUT.PUT_LINE('----hms tes VAR_OT_TEMP_INTIMEt---: ' || TO_CHAR(VAR_OT_TEMP_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----hms tes VAR_OT_TEMP_OUTTIME---: ' || TO_CHAR(VAR_OT_TEMP_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----hms test VAR_OT_UPDATE_INTIME---: ' || TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----hms test VAR_OT_UPDATE_TOTIME---: ' || TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));

                             END IF;

                    ELSIF VAR_NEXT_DATETYPE = '1442' THEN

                        /**/
                            VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                            VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                              IF (VAR_OT_TEMP_OUTTIME - VAR_OT_TEMP_INTIME)*24 > 2
                                 AND GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_INTIME + 2/24,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                                  IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_INTIME + 2/24;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_INTIME + 2/24;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  UPDATE AR_DETAIL_TEMP
                                     SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                         TO_TIME   = VAR_OT_UPDATE_TOTIME

                                   WHERE NO = AR_TEMP_OT_ROW.NO;

                                  VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                                  VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                                  IF VAR_LOG_LEVEL > 0 THEN
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组200%加班时间-------');
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班进门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班出门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                  END IF;

                              ELSIF (VAR_OT_TEMP_OUTTIME - VAR_OT_TEMP_INTIME)*24 <= 2
                                 AND GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  UPDATE AR_DETAIL_TEMP
                                     SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                         TO_TIME   = VAR_OT_UPDATE_TOTIME

                                   WHERE NO = AR_TEMP_OT_ROW.NO;

                                  VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                                  VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                                 IF VAR_LOG_LEVEL > 0 THEN
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组200%加班时间-------');
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班进门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班出门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                  END IF;
                              ELSE

                                 VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                 VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                 UPDATE AR_DETAIL_TEMP
                                     SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                         TO_TIME   = VAR_OT_UPDATE_TOTIME

                                   WHERE NO = AR_TEMP_OT_ROW.NO;

                                  VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                                  VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                                  IF VAR_LOG_LEVEL > 0 THEN
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组200%加班时间-------');
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班进门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                    DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组200%的加班出门时间---: ' ||
                                                         TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                  END IF;

                              END IF;
                           /*下一天节假日的00:00~06:00的周末加班处理*/
                           --如果班次结束时间 > 申请开始时间 --> 申请开始时间 = 班次结束时间 hms
                    IF VAR_SHIFTTOTIME > VAR_OT_TEMP_INTIME THEN VAR_OT_TEMP_INTIME := VAR_SHIFTTOTIME; END IF;
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                 ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_HOLIDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                             /*下一天节假的06:00~22:00的节假加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                 ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_HOLIDAY_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;

                    END IF;

                    END IF;
         /***************************************平日加班200%时间计算*******************************************/

         /***************************************平日加班210%时间计算*******************************************/
                    IF AR_TEMP_OT_ROW.ITEM_NO = VAR_OT_WORKDAY_ITEM_THREE THEN -- AND AR_TEMP_OT_ROW.SHIFT_NO NOT IN ('80000269','90000482') THEN --平时加班210%

                    IF VAR_NEXT_DATETYPE = '1440' THEN

                    /*22:00~06:00*/
                    VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                    VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_END_TIME,'YYYY/MM/DD HH24:MI:SS')+1;

                      IF (VAR_OT_TEMP_OUTTIME - VAR_OT_TEMP_INTIME)*24 > 2
                         AND GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME + 2/24,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 AND VAR_OT_TEMP_INTIME < VAR_OT_TEMP_OUTTIME THEN

                          IF VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME + 2/24;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME + 2/24;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME + 2/24 < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;
                          
                          ELSIF VAR_OT_TEMP_INTIME + 2/24 < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('--------加班组210%加班时间 2658-------');
                            DBMS_OUTPUT.PUT_LINE('---加班组210%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---加班组210%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                           DBMS_OUTPUT.PUT_LINE('---VAR_OT_TEMP_INTIME---: ' ||
                                                 TO_CHAR(VAR_OT_TEMP_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---VAR_OT_TEMP_OUTTIME---: ' ||
                                                 TO_CHAR(VAR_OT_TEMP_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                      ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('--------加班组210%加班时间 2680-------');
                            DBMS_OUTPUT.PUT_LINE('---加班组210%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---加班组210%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                      END IF;

                    ELSIF VAR_NEXT_DATETYPE <> '1440' THEN

                          /*22:00~00:00*/
                          VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                          VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                            IF (VAR_OT_TEMP_OUTTIME - VAR_OT_TEMP_INTIME)*24 > 2
                               AND GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME + 2/24,VAR_OT_TEMP_OUTTIME,
                                                VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                                IF VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                                  AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME
                                  AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                  AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                  VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME + 2/24;
                                  VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME + 2/24
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME + 2/24
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                ELSIF VAR_OT_TEMP_INTIME + 2/24 >= VAR_OT_DAY_TEMP_INTIME
                                  AND VAR_OT_TEMP_INTIME + 2/24 <= VAR_OT_DAY_TEMP_TOTIME
                                  AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                   VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME + 2/24;
                                   VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                ELSIF VAR_OT_TEMP_INTIME + 2/24 < VAR_OT_DAY_TEMP_INTIME
                                  AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                  AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                   VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                   VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                ELSE

                                   VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                   VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                END IF;

                                UPDATE AR_DETAIL_TEMP
                                   SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                       TO_TIME   = VAR_OT_UPDATE_TOTIME

                                 WHERE NO = AR_TEMP_OT_ROW.NO;

                                VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                                VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                                IF VAR_LOG_LEVEL > 0 THEN
                                  DBMS_OUTPUT.PUT_LINE('----下一日非平日---加班组210%加班时间-------');
                                  DBMS_OUTPUT.PUT_LINE('----下一日非平日---加班组210%的加班进门时间---: ' ||
                                                       TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                  DBMS_OUTPUT.PUT_LINE('----下一日非平日---加班组210%的加班出门时间---: ' ||
                                                       TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                END IF;

                            ELSE

                                VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                UPDATE AR_DETAIL_TEMP
                                   SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                       TO_TIME   = VAR_OT_UPDATE_TOTIME

                                 WHERE NO = AR_TEMP_OT_ROW.NO;

                                VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                                VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                                IF VAR_LOG_LEVEL > 0 THEN
                                  DBMS_OUTPUT.PUT_LINE('----下一日非平日---加班组210%加班时间-------');
                                  DBMS_OUTPUT.PUT_LINE('----下一日非平日---加班组210%的加班进门时间---: ' ||
                                                       TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                  DBMS_OUTPUT.PUT_LINE('----下一日非平日---加班组210%的加班出门时间---: ' ||
                                                       TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                END IF;

                            END IF;

                    END IF;

                    END IF;
         /***************************************平日加班210%时间计算*******************************************/
         
         /***************************************带薪假加班200%时间计算*******************************************/
                    IF AR_TEMP_OT_ROW.ITEM_NO = VAR_OT_SATURDAY_ITEM_ONE THEN --带薪假加班200%
                     /*06:00~2200*/
                     VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_DAY_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                     VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_DAY_END_TIME,'YYYY/MM/DD HH24:MI:SS');

                      IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                          IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                            AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('--------带薪假加班200%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('---带薪假加班200%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---带薪假加班200%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                       ELSE
                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('--------带薪假加班200%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('---带薪假加班200%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---带薪假加班200%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                       END IF;
                       
                        /*00:00~06:00*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS');
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS');

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                 ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_SATURDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;

                    END IF;
         /***************************************带薪假加班200%时间计算*******************************************/
         
         /***************************************带薪假加班270%时间计算*******************************************/
                    IF AR_TEMP_OT_ROW.ITEM_NO = VAR_OT_SATURDAY_ITEM_TWO THEN --带薪加班270%

                     IF VAR_NEXT_DATETYPE = '90000425' THEN

                     /*22:00~0600*/
                     VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                     VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_END_TIME,'YYYY/MM/DD HH24:MI:SS') + 1;

                      IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                          IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                            AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组270%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型--加班组270%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型--加班组270%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                      ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组270%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型--加班组270%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型--加班组270%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                      END IF;
                      
                      /*下一天带薪假的06:00~22:00的带薪加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_SATURDAY_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                    
                    ELSIF VAR_NEXT_DATETYPE = '1441' THEN

                       /**/
                       VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                       VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                        IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                            VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                            IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                              AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSE

                               VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                               VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                            END IF;

                            UPDATE AR_DETAIL_TEMP
                               SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                   TO_TIME   = VAR_OT_UPDATE_TOTIME

                             WHERE NO = AR_TEMP_OT_ROW.NO;

                            VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                            VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                            IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            END IF;

                        ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                           END IF;

                        END IF;
                        /*下一天周末的00:00~06:00的带薪加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WEEKENDS_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                             /*下一天周末的06:00~22:00的带薪加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WEEKENDS_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                    
                    ELSIF VAR_NEXT_DATETYPE = '1440' THEN

                       /**/
                       VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                       VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                        IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                            VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                            IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                              AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSE

                               VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                               VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                            END IF;

                            UPDATE AR_DETAIL_TEMP
                               SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                   TO_TIME   = VAR_OT_UPDATE_TOTIME

                             WHERE NO = AR_TEMP_OT_ROW.NO;

                            VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                            VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                            IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            END IF;

                        ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                           END IF;

                        END IF;
                        /*下一天平日的00:00~06:00的平日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 AND VAR_OT_TEMP_INTIME < VAR_OT_TEMP_OUTTIME THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                             /*下一天平日的06:00~22:00的平日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 AND VAR_OT_TEMP_INTIME < VAR_OT_TEMP_OUTTIME THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                    ELSIF VAR_NEXT_DATETYPE = '1442' THEN

                       /**/
                       VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                       VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                        IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                            VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                            IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                              AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSE

                               VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                               VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                            END IF;

                            UPDATE AR_DETAIL_TEMP
                               SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                   TO_TIME   = VAR_OT_UPDATE_TOTIME

                             WHERE NO = AR_TEMP_OT_ROW.NO;

                            VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                            VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                            IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                             END IF;

                        ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                           END IF;

                         END IF;
                        /*下一天节假日的00:00~06:00的节假日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_HOLIDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                             /*下一天节假日的06:00~22:00的节假日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_HOLIDAY_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;

                    END IF;

                    END IF;
         /***************************************带薪假加班270%时间计算*******************************************/

         /***************************************周末加班200%时间计算*******************************************/
                    IF AR_TEMP_OT_ROW.ITEM_NO = VAR_OT_WEEKENDS_ITEM_ONE THEN --周末加班200%
                     /*06:00~2200*/
                     VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_DAY_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                     VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_DAY_END_TIME,'YYYY/MM/DD HH24:MI:SS');

                      IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                          IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                            AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('--------周末加班200%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('---周末加班200%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---周末加班200%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                       ELSE
                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('--------周末加班200%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('---周末加班200%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('---周末加班200%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                       END IF;
                       
                        /*00:00~06:00*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS');
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS');

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                 ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WEEKENDS_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;

                    END IF;
         /***************************************周末加班200%时间计算*******************************************/

         /***************************************周末加班270%时间计算*******************************************/
                    IF AR_TEMP_OT_ROW.ITEM_NO = VAR_OT_WEEKENDS_ITEM_TWO THEN --周末加班270%

                     IF VAR_NEXT_DATETYPE = '1441' THEN

                     /*22:00~0600*/
                     VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                     VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_END_TIME,'YYYY/MM/DD HH24:MI:SS') + 1;

                      IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                          IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                            AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组270%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组270%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组270%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                      ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组270%加班时间-------');
                            DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组270%的加班进门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            DBMS_OUTPUT.PUT_LINE('----下一天周末类型--加班组270%的加班出门时间---: ' ||
                                                 TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                      END IF;
                      
                      /*下一天平日的06:00~22:00的带薪假加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WEEKENDS_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                    
                    ELSIF VAR_NEXT_DATETYPE = '90000425' THEN

                       /**/
                       VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                       VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                        IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                            VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                            IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                              AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSE

                               VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                               VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                            END IF;

                            UPDATE AR_DETAIL_TEMP
                               SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                   TO_TIME   = VAR_OT_UPDATE_TOTIME

                             WHERE NO = AR_TEMP_OT_ROW.NO;

                            VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                            VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                            IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            END IF;

                        ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                           END IF;

                        END IF;
                        /*下一天平日的00:00~06:00的带薪假加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_SATURDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                             /*下一天平日的06:00~22:00的带薪假加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_SATURDAY_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                    
                    ELSIF VAR_NEXT_DATETYPE = '1440' THEN

                       /**/
                       VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                       VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                        IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                            VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                            IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                              AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSE

                               VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                               VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                            END IF;

                            UPDATE AR_DETAIL_TEMP
                               SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                   TO_TIME   = VAR_OT_UPDATE_TOTIME

                             WHERE NO = AR_TEMP_OT_ROW.NO;

                            VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                            VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                            IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                            END IF;

                        ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                           END IF;

                        END IF;
                        /*下一天平日的00:00~06:00的平日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                             /*下一天平日的06:00~22:00的平日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;
                                    
                                    DBMS_OUTPUT.PUT_LINE('----下一天加班组150%加班时间-------' || GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60);
                                DBMS_OUTPUT.PUT_LINE('----下一天加班组150%的加班进门时间--- IN: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天加班组150%的加班出门时间--- OUT: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));

                             END IF;
                             
                    ELSIF VAR_NEXT_DATETYPE = '1442' THEN

                       /**/
                       VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                       VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                        IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                            VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                            IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                              AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                              AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                              VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                              VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                              AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                            ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                              AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                               VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                               VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                            ELSE

                               VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                               VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                            END IF;

                            UPDATE AR_DETAIL_TEMP
                               SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                   TO_TIME   = VAR_OT_UPDATE_TOTIME

                             WHERE NO = AR_TEMP_OT_ROW.NO;

                            VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                            VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                            IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                             END IF;

                        ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组270%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                           END IF;

                         END IF;
                        /*下一天节假日的00:00~06:00的节假日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_HOLIDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                             /*下一天节假日的06:00~22:00的节假日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_HOLIDAY_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;

                    END IF;

                    END IF;
         /***************************************周末加班270%时间计算*******************************************/

         /***************************************节假日加班300%时间计算*******************************************/
                    IF AR_TEMP_OT_ROW.ITEM_NO = VAR_OT_HOLIDAY_ITEM_ONE THEN --节假日加班300%
                     /*06:00~2200*/
                     VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_DAY_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                     VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_DAY_END_TIME,'YYYY/MM/DD HH24:MI:SS');

                      IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                          IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                            AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----节假日加班300%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----节假日加班300%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----节假日加班300%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                      ELSE
                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                                DBMS_OUTPUT.PUT_LINE('----节假日加班300%加班时间-------');
                                DBMS_OUTPUT.PUT_LINE('----节假日加班300%的加班进门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                                DBMS_OUTPUT.PUT_LINE('----节假日加班300%的加班出门时间---: ' ||
                                                     TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;
                      END IF;
                      
                       /*00:00~06:00*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS');
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS');

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                 ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_HOLIDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;

                    END IF;
         /***************************************节假日加班300%时间计算*******************************************/

         /***************************************节假日加班390%时间计算*******************************************/
                    IF AR_TEMP_OT_ROW.ITEM_NO = VAR_OT_HOLIDAY_ITEM_TWO THEN --节假日加班390%

                    IF VAR_NEXT_DATETYPE = '1442' THEN

                     /*22:00~0600*/
                     VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                     VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_END_TIME,'YYYY/MM/DD HH24:MI:SS') + 1;

                      IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                          IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                            AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                              DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组390%加班时间-------');
                              DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组390%的加班进门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                              DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组390%的加班出门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                      ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                              DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组390%加班时间-------');
                              DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组390%的加班进门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                              DBMS_OUTPUT.PUT_LINE('----下一天节假日类型----加班组390%的加班出门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;

                      END IF;
                      
                      /*下一天平日的06:00~22:00的节假日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_HOLIDAY_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;

                    ELSIF VAR_NEXT_DATETYPE = '1440' THEN

                      /*22:00~0000*/
                     VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                     VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                      IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                          IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                            AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                              DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组390%加班时间-------');
                              DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组390%的加班进门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                              DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组390%的加班出门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;
                      ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                              DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组390%加班时间-------');
                              DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组390%的加班进门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                              DBMS_OUTPUT.PUT_LINE('----下一天平日类型----加班组390%的加班出门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                           END IF;

                      END IF;
                      /*下一天平日的00:00~06:00的节假日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                         /*下一天平日的06:00~22:00的节假日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                    ELSIF VAR_NEXT_DATETYPE = '1441' THEN

                      /*22:00~0000*/
                     VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                     VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                      IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                          IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                            AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                              DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组390%加班时间-------');
                              DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组390%的加班进门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                              DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组390%的加班出门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;
                      ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                              DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组390%加班时间-------');
                              DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组390%的加班进门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                              DBMS_OUTPUT.PUT_LINE('----下一天周末类型----加班组390%的加班出门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                           END IF;

                      END IF;
                      /*下一天周末的00:00~06:00的节假日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WEEKENDS_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                             /*下一天周末的06:00~22:00的节假日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '22:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WEEKENDS_ITEM_ONE,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;
                             
                    ELSIF VAR_NEXT_DATETYPE = '90000425' THEN

                      /*22:00~0000*/
                     VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || VAR_OT_NIGHT_START_TIME,'YYYY/MM/DD HH24:MI:SS');
                     VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                      IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                          VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN

                          IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                            AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                            AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                            VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                            VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                            AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                          ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                            AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                             VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                             VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                          ELSE

                             VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                             VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          END IF;

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME

                           WHERE NO = AR_TEMP_OT_ROW.NO;

                          VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                          VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                          IF VAR_LOG_LEVEL > 0 THEN
                              DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组390%加班时间-------');
                              DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组390%的加班进门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                              DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组390%的加班出门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                          END IF;
                      ELSE

                          VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                          VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                          UPDATE AR_DETAIL_TEMP
                             SET FROM_TIME = VAR_OT_UPDATE_INTIME,
                                 TO_TIME   = VAR_OT_UPDATE_TOTIME
                           WHERE NO = AR_TEMP_OT_ROW.NO;

                           VAR_TEMP_INTIME  := VAR_OT_UPDATE_INTIME;
                           VAR_TEMP_OUTTIME := VAR_OT_UPDATE_TOTIME;

                           IF VAR_LOG_LEVEL > 0 THEN
                              DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组390%加班时间-------');
                              DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组390%的加班进门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
                              DBMS_OUTPUT.PUT_LINE('----下一天带薪假类型----加班组390%的加班出门时间---: ' ||
                                                   TO_CHAR(VAR_OT_UPDATE_TOTIME, 'YYYY-MM-DD HH24:MI:SS'));
                           END IF;

                      END IF;
                      /*下一天带薪假的00:00~06:00的节假日加班处理*/
                           VAR_OT_DAY_TEMP_INTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '00:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
                           VAR_OT_DAY_TEMP_TOTIME := TO_DATE(IN_AR_DATE_STR || ' ' || '06:00:00','YYYY/MM/DD HH24:MI:SS') + 1;

                             IF GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                  VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24 > 0 THEN
                                 IF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSIF VAR_OT_DAY_TEMP_INTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_INTIME <= VAR_OT_TEMP_OUTTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME >= VAR_OT_TEMP_INTIME
                                    AND VAR_OT_DAY_TEMP_TOTIME <= VAR_OT_TEMP_OUTTIME THEN

                                    VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                    VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_INTIME <= VAR_OT_DAY_TEMP_TOTIME
                                    AND VAR_OT_TEMP_OUTTIME > VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_DAY_TEMP_TOTIME;

                                  ELSIF VAR_OT_TEMP_INTIME < VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME >= VAR_OT_DAY_TEMP_INTIME
                                    AND VAR_OT_TEMP_OUTTIME <= VAR_OT_DAY_TEMP_TOTIME THEN

                                     VAR_OT_UPDATE_INTIME := VAR_OT_DAY_TEMP_INTIME;
                                     VAR_OT_UPDATE_TOTIME := VAR_OT_TEMP_OUTTIME;

                                  ELSE

                                     VAR_OT_UPDATE_INTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');
                                     VAR_OT_UPDATE_TOTIME := TO_DATE(IN_AR_DATE_STR,'YYYY/MM/DD');

                                  END IF;

                                  INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_SATURDAY_ITEM_TWO,
                                          VAR_OT_UPDATE_INTIME,
                                          VAR_OT_UPDATE_TOTIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          GET_AR_CROSSTIME(VAR_OT_TEMP_INTIME,VAR_OT_TEMP_OUTTIME,
                                                    VAR_OT_DAY_TEMP_INTIME,VAR_OT_DAY_TEMP_TOTIME)*24*60,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE NO = AR_TEMP_OT_ROW.NO;

                             END IF;

                    END IF;

                    END IF;
         /***************************************节假日加班390%时间计算*******************************************/

                END IF;
        /**********************************加班组的项目参考打卡******************************/
        ---  DBMS_OUTPUT.PUT_LINE('--------加班组的项目参考打卡-------');
        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('--------处理加班组数据开始-------');
          DBMS_OUTPUT.PUT_LINE('VAR_TEMP_INTIME: ' || TO_CHAR(VAR_TEMP_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
          DBMS_OUTPUT.PUT_LINE('VAR_TEMP_OUTTIME: ' || TO_CHAR(VAR_TEMP_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));

          DBMS_OUTPUT.PUT_LINE('VAR_INTIME: ' ||  TO_CHAR(VAR_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
          DBMS_OUTPUT.PUT_LINE('VAR_OUTTIME: ' ||  TO_CHAR(VAR_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));

          DBMS_OUTPUT.PUT_LINE('AR_TEMP_OT_ROW.CARD_FLAG: ' || AR_TEMP_OT_ROW.CARD_FLAG);
          DBMS_OUTPUT.PUT_LINE('AR_TEMP_OT_ROW.DATE_TYPE: ' ||AR_TEMP_OT_ROW.DATE_TYPE);
          DBMS_OUTPUT.PUT_LINE('AR_TEMP_OT_ROW.APPLY_CARD_PRIORITY: ' || AR_TEMP_OT_ROW.APPLY_CARD_PRIORITY);
          DBMS_OUTPUT.PUT_LINE('---申请项目扣除时间----AR_TEMP_OT_ROW.QUANTITY: ' ||AR_TEMP_OT_ROW.QUANTITY);
        END IF;

        --加班组项目是否参考打卡CARD_FLAG = 1参照打卡；CARD_FLAG = 0 不参照打卡
        /*******************************-1.********加班组的项目参考打卡************************************/
        IF AR_TEMP_OT_ROW.CARD_FLAG = 1 THEN
          /*如果实际的进出门时间都不存在，或者非平时加班缺少进出门时间，加班时间无效*/
          IF (VAR_INTIME IS NULL AND VAR_OUTTIME IS NULL) OR
             (AR_TEMP_OT_ROW.DATE_TYPE > 1 AND
             (VAR_INTIME IS NULL OR VAR_OUTTIME IS NULL)) THEN

            VAR_QUANTITY := 0;
          ELSE
            /**********************打卡优先**********************/
            IF AR_TEMP_OT_ROW.APPLY_CARD_PRIORITY = 0 THEN
              /*平日类型*/
              --IF AR_TEMP_OT_ROW.DATE_TYPE = 1
              IF AR_TEMP_OT_ROW.DATE_TYPE = 1440 THEN
                /*标准上班时间前的加班*/
                IF VAR_TEMP_INTIME < VAR_SHIFTFROMTIME AND
                   VAR_TEMP_OUTTIME < VAR_SHIFTFROMTIME THEN
                  /*无进门时间或者实际打卡时间大于申请的结束时间，加班时间无效*/
                  IF VAR_INTIME IS NULL OR VAR_INTIME > VAR_TEMP_OUTTIME THEN
                    VAR_QUANTITY := 0;
                  ELSE
                    VAR_QUANTITY := (VAR_TEMP_OUTTIME - VAR_INTIME) * 24 * 60;
                  END IF;

                  /*标准下班时间后的加班*/
                ELSE
                  /*无出门时间或者实际打卡时间小于申请的开始时间，加班时间无效*/
                  IF VAR_OUTTIME IS NULL OR VAR_OUTTIME < VAR_TEMP_INTIME THEN
                    VAR_QUANTITY := 0;
                  ELSE
                    VAR_OT_DEDUCT := GET_SHENGCHAN_PINGRI_OT_DEDUCT(VAR_TEMP_INTIME,
                                                                                                                    VAR_OUTTIME,
                                                                                                                    VAR_SHIFTNO,
                                                                                                                    IN_AR_DATE_STR);  
                  
                    VAR_QUANTITY := (VAR_OUTTIME - VAR_TEMP_INTIME) * 24 * 60 - VAR_OT_DEDUCT;
                  END IF;

                END IF;

                /*非平日类型*/
              ELSE
                /*如果缺失进出门时间，加班时间无效*/
                IF VAR_INTIME IS NULL OR VAR_OUTTIME IS NULL THEN
                  VAR_QUANTITY := 0;
                ELSE

                  OPEN CUR_SHIFTNORMAL;
                  LOOP
                    FETCH CUR_SHIFTNORMAL
                      INTO SHIFTNORMAL_ROW;

                    EXIT WHEN CUR_SHIFTNORMAL%NOTFOUND;

                    /*取得加班时间与标准上下班时间的交集*/
                    VAR_QUANTITY := VAR_QUANTITY +
                                    GET_AR_CROSSTIME(VAR_INTIME,
                                                     VAR_OUTTIME,
                                                     SHIFTNORMAL_ROW.SHIFT_START,
                                                     SHIFTNORMAL_ROW.SHIFT_END) * 24 * 60;
                  END LOOP;
                  CLOSE CUR_SHIFTNORMAL;

                  /*如果加班开始时间小于标准上班时间*/
                  IF VAR_INTIME < VAR_SHIFTFROMTIME THEN
                    VAR_QUANTITY := VAR_QUANTITY +
                                    (CASE
                                      WHEN VAR_SHIFTFROMTIME > VAR_OUTTIME THEN
                                       VAR_OUTTIME
                                      ELSE
                                       VAR_SHIFTFROMTIME
                                    END - VAR_INTIME) * 24 * 60;
                  END IF;

                  /*如果加班结束时间大于标准下班时间*/
                  IF VAR_OUTTIME > VAR_SHIFTTOTIME THEN
                    VAR_QUANTITY := VAR_QUANTITY + (VAR_OUTTIME - CASE
                                      WHEN VAR_SHIFTTOTIME < VAR_INTIME THEN
                                       VAR_INTIME
                                      ELSE
                                       VAR_SHIFTTOTIME
                                    END) * 24 * 60;
                  END IF;

                END IF;
                
                /*HTSV非平日加班类型 判断是否包含晚饭时间1700-1800 (lipeng-2017/11/13)*/
                /*IF (GET_AR_CROSSTIME(VAR_INTIME,VAR_OUTTIME,
                               TO_DATE(IN_AR_DATE_STR || ' ' || '17:00:00','YYYY/MM/DD HH24:MI:SS'),
                               TO_DATE(IN_AR_DATE_STR || ' ' || '18:00:00','YYYY/MM/DD HH24:MI:SS')) * 24 * 60) >= 30
                    AND AR_TEMP_OT_ROW.ITEM_NO IN (VAR_OT_SATURDAY_ITEM_ONE,VAR_OT_WEEKENDS_ITEM_ONE,VAR_OT_HOLIDAY_ITEM_ONE)
                  THEN VAR_QUANTITY := VAR_QUANTITY - 0.5*60;
                END IF;*/
                
              END IF;

            END IF;

            /*****************************申请优先**********************/
            IF AR_TEMP_OT_ROW.APPLY_CARD_PRIORITY = 1 THEN
              /*平日类型*/
              --IF AR_TEMP_OT_ROW.DATE_TYPE = 1
              IF AR_TEMP_OT_ROW.DATE_TYPE = 1440 THEN
                /*标准上班时间前的加班*/
                IF VAR_TEMP_INTIME < VAR_SHIFTFROMTIME AND
                   VAR_TEMP_OUTTIME < VAR_SHIFTFROMTIME THEN
                  /*无进门时间，加班时间无效*/
                  IF VAR_INTIME IS NULL THEN
                    VAR_QUANTITY := 0;
                  ELSE
                    VAR_QUANTITY := (VAR_TEMP_OUTTIME - VAR_TEMP_INTIME) * 24 * 60;
                  END IF;

                  /*标准下班时间后的加班*/
                ELSE
                  /*无出门时间，加班时间无效*/
                  IF VAR_OUTTIME IS NULL THEN
                    VAR_QUANTITY := 0;
                  ELSE
                    VAR_OT_DEDUCT := GET_SHENGCHAN_PINGRI_OT_DEDUCT(VAR_TEMP_INTIME, VAR_TEMP_OUTTIME,VAR_SHIFTNO, IN_AR_DATE_STR);  
                  
                    VAR_QUANTITY := (VAR_TEMP_OUTTIME - VAR_TEMP_INTIME) * 24 * 60 - VAR_OT_DEDUCT;
                  END IF;

                END IF;

                /*非平日类型*/
              ELSE
                /*如果缺式进出门时间，加班时间无效*/
                IF VAR_INTIME IS NULL OR VAR_OUTTIME IS NULL THEN

                  VAR_QUANTITY := 0;
                ELSE

                  OPEN CUR_SHIFTNORMAL;
                  LOOP
                    FETCH CUR_SHIFTNORMAL
                      INTO SHIFTNORMAL_ROW;

                    EXIT WHEN CUR_SHIFTNORMAL%NOTFOUND;

                    /*取得加班时间与标准上下班时间的交集*/
                    VAR_QUANTITY := VAR_QUANTITY +
                                    GET_AR_CROSSTIME(VAR_TEMP_INTIME,
                                                     VAR_TEMP_OUTTIME,
                                                     SHIFTNORMAL_ROW.SHIFT_START,
                                                     SHIFTNORMAL_ROW.SHIFT_END) * 24 * 60;
                  END LOOP;
                  CLOSE CUR_SHIFTNORMAL;

                  /*如果加班开始时间小于标准上班时间*/
                  IF VAR_TEMP_INTIME < VAR_SHIFTFROMTIME THEN
                    VAR_QUANTITY := VAR_QUANTITY +
                                    (CASE
                                      WHEN VAR_SHIFTFROMTIME > VAR_TEMP_OUTTIME THEN
                                       VAR_TEMP_OUTTIME
                                      ELSE
                                       VAR_SHIFTFROMTIME
                                    END - VAR_TEMP_INTIME) * 24 * 60;
                  END IF;

                  /*如果加班结束时间大于标准下班时间*/
                  IF VAR_TEMP_OUTTIME > VAR_SHIFTTOTIME THEN
                    VAR_QUANTITY := VAR_QUANTITY + (VAR_TEMP_OUTTIME - CASE
                                      WHEN VAR_SHIFTTOTIME < VAR_TEMP_INTIME THEN
                                       VAR_TEMP_INTIME
                                      ELSE
                                       VAR_SHIFTTOTIME
                                    END) * 24 * 60;
                  END IF;

                END IF;
                
                /*HTSV非平日加班类型 判断是否包含晚饭时间1700-1800 (lipeng-2017/11/13)*/
                /*IF (GET_AR_CROSSTIME(VAR_INTIME,VAR_OUTTIME,
                               TO_DATE(IN_AR_DATE_STR || ' ' || '17:00:00','YYYY/MM/DD HH24:MI:SS'),
                               TO_DATE(IN_AR_DATE_STR || ' ' || '18:00:00','YYYY/MM/DD HH24:MI:SS')) * 24 * 60) >= 30
                    AND AR_TEMP_OT_ROW.ITEM_NO IN (VAR_OT_SATURDAY_ITEM_ONE,VAR_OT_WEEKENDS_ITEM_ONE,VAR_OT_HOLIDAY_ITEM_ONE)
                  THEN VAR_QUANTITY := VAR_QUANTITY - 0.5*60;
                END IF;*/
                
              END IF;
            END IF;

            /***************************取打卡与申请的交集************************/
            IF AR_TEMP_OT_ROW.APPLY_CARD_PRIORITY = 2 THEN
              /*平日类型*/
              --IF AR_TEMP_OT_ROW.DATE_TYPE = 1

              IF AR_TEMP_OT_ROW.DATE_TYPE = 1440 THEN
                /*标准上班时间前的加班*/

                IF VAR_TEMP_INTIME < VAR_SHIFTFROMTIME AND
                   VAR_TEMP_OUTTIME < VAR_SHIFTFROMTIME THEN
                  /*无进门时间或者实际打卡时间大于申请的结束时间，加班时间无效*/
                  IF VAR_INTIME IS NULL OR VAR_INTIME > VAR_TEMP_OUTTIME THEN
                    VAR_QUANTITY := 0;
                  ELSE
                    VAR_QUANTITY := (VAR_TEMP_OUTTIME - CASE
                                      WHEN VAR_INTIME < VAR_TEMP_INTIME THEN
                                       VAR_TEMP_INTIME
                                      ELSE
                                       VAR_INTIME
                                    END) * 24 * 60;

                  END IF;

                  /*标准下班时间后的加班*/
                ELSE
                  /*无出门时间或者实际打卡时间小于申请的开始时间，加班时间无效*/
                  IF VAR_OUTTIME IS NULL OR VAR_OUTTIME < VAR_TEMP_INTIME THEN
                    VAR_QUANTITY := 0;

                  ELSE

                    VAR_OT_DEDUCT := GET_SHENGCHAN_PINGRI_OT_DEDUCT(VAR_TEMP_INTIME,
                                                                    CASE
                                                                      WHEN VAR_OUTTIME > VAR_TEMP_OUTTIME THEN
                                                                       VAR_TEMP_OUTTIME
                                                                      ELSE
                                                                       VAR_OUTTIME
                                                                    END,
                                                                    VAR_SHIFTNO,
                                                                    IN_AR_DATE_STR);

                    VAR_QUANTITY := (CASE
                                      WHEN VAR_OUTTIME > VAR_TEMP_OUTTIME THEN
                                       VAR_TEMP_OUTTIME
                                      ELSE
                                       VAR_OUTTIME
                                    END - VAR_TEMP_INTIME) * 24 * 60 - VAR_OT_DEDUCT;

                    /*  if VAR_CPNY_ID in ('LGEND','LGEHZ','LGETA' ) then
                      ---------加班明细维护显示打卡时间
                        VAR_OT_JJ_INTIME := VAR_TEMP_INTIME; --加班申请开始时间
                        VAR_OT_JJ_OUTTIME := VAR_OUTTIME ; --下班打卡时间

                         IF VAR_LOG_LEVEL > 0 THEN
                            DBMS_OUTPUT.PUT_LINE('平日加班打卡申请交际IN');
                            DBMS_OUTPUT.PUT_LINE('VAR_OT_JJ_INTIME: ' || to_char(VAR_OT_JJ_INTIME,'yyyy-mm-dd hh24:mi:ss'));
                            DBMS_OUTPUT.PUT_LINE('平日加班打卡OUT');
                            DBMS_OUTPUT.PUT_LINE('VAR_OT_JJ_OUTTIME: ' || to_char(VAR_OT_JJ_OUTTIME,'yyyy-mm-dd hh24:mi:ss'));
                          END IF;

                           UPDATE AR_DETAIL_TEMP
                             SET   FROM_TIME =VAR_OT_JJ_INTIME ,
                                   TO_TIME = VAR_OT_JJ_OUTTIME
                             WHERE NO = AR_TEMP_OT_ROW.NO;
                    end if;*/
                  END IF;

                  IF VAR_LOG_LEVEL > 0 THEN
                    DBMS_OUTPUT.PUT_LINE('--申请项目长度--没有出去扣除时间前的长度----VAR_QUANTITY_last: ' ||
                                         VAR_QUANTITY);
                    DBMS_OUTPUT.PUT_LINE('VAR_INTIME__last: ' ||
                                         to_char(VAR_INTIME,
                                                 'yyyy-mm-dd hh24:mi:ss'));
                    DBMS_OUTPUT.PUT_LINE('VAR_OUTTIME__last: ' ||
                                         to_char(VAR_OUTTIME,
                                                 'yyyy-mm-dd hh24:mi:ss'));
                    DBMS_OUTPUT.PUT_LINE('VAR_TEMP_INTIME__last: ' ||
                                         to_char(VAR_TEMP_INTIME,
                                                 'yyyy-mm-dd hh24:mi:ss'));
                    DBMS_OUTPUT.PUT_LINE('VAR_TEMP_OUTTIME__last: ' ||
                                         to_char(VAR_TEMP_OUTTIME,
                                                 'yyyy-mm-dd hh24:mi:ss'));
                  END IF;
                END IF;


                --HTSV平日加班 正常班 根据加班时长判断是否扣除0.5小时吃饭时间 (LIPENG-2017/11/13)
                /*IF VAR_QUANTITY > 0 AND VAR_QUANTITY < 2*60
                  AND GET_AR_SHIFTNO(IN_PERSON_ID,IN_AR_DATE_STR,VAR_CPNY_ID) = '14015888'
                  AND GET_AR_CROSSTIME(VAR_TEMP_INTIME,VAR_TEMP_OUTTIME,
                                      TO_DATE(IN_AR_DATE_STR ||' '|| '17:00:00','YYYY/MM/DD HH24:MI:SS'),
                                      TO_DATE(IN_AR_DATE_STR ||' '|| '17:30:00','YYYY/MM/DD HH24:MI:SS'))*24*60 >= 30 THEN

                      VAR_QUANTITY := VAR_QUANTITY - 0.5*60;

                END IF;*/

                /*非平日类型*/
              ELSE

                /*如果打卡时间与申请时间存在交集*/
                IF GET_AR_CROSSTIME(VAR_INTIME,
                                    VAR_OUTTIME,
                                    VAR_TEMP_INTIME,
                                    VAR_TEMP_OUTTIME) > 0 THEN


                  --加班明细维护显示打卡时间
                  VAR_OT_JJ_INTIME  := VAR_INTIME;
                  VAR_OT_JJ_OUTTIME := VAR_OUTTIME;
                  --后加防止开始时间大于结束时间MXQ
                  IF VAR_TEMP_INTIME > VAR_TEMP_OUTTIME THEN
                    VAR_TEMP_OUTTIME := VAR_TEMP_OUTTIME+1;
                  END IF;

                  /*取最大的开始时间*/
                  IF VAR_INTIME < VAR_TEMP_INTIME THEN
                    VAR_INTIME := VAR_TEMP_INTIME;
                  END IF;
                  /*取最小的结束时间*/
                  IF VAR_OUTTIME > VAR_TEMP_OUTTIME THEN
                    VAR_OUTTIME := VAR_TEMP_OUTTIME;
                  END IF;
                  /*
                  if VAR_CPNY_ID in
                     ('LGEND', 'LGEHZ', 'LGETA', 'LGEPN', 'LGEYT', 'LGEQH') then
                    ---------加班明细维护显示打卡时间
                    IF VAR_LOG_LEVEL > 0 THEN
                      DBMS_OUTPUT.PUT_LINE('周法加班打卡IN');
                      DBMS_OUTPUT.PUT_LINE('VAR_OT_JJ_INTIME: ' ||
                                           to_char(VAR_OT_JJ_INTIME,
                                                   'yyyy-mm-dd hh24:mi:ss'));
                      DBMS_OUTPUT.PUT_LINE('周法加班打卡OUT');
                      DBMS_OUTPUT.PUT_LINE('VAR_OT_JJ_OUTTIME: ' ||
                                           to_char(VAR_OT_JJ_OUTTIME,
                                                   'yyyy-mm-dd hh24:mi:ss'));
                    END IF;

                    UPDATE AR_DETAIL_TEMP
                       SET FROM_TIME = VAR_OT_JJ_INTIME,
                           TO_TIME   = VAR_OT_JJ_OUTTIME
                     WHERE NO = AR_TEMP_OT_ROW.NO;
                  end if;*/

                  IF VAR_CPNY_ID = 'SPC_DL' THEN
                    VAR_QUANTITY := VAR_QUANTITY +
                                    (VAR_OUTTIME - VAR_INTIME) * 24 * 60;
                  ELSE
                    OPEN CUR_SHIFTNORMAL;
                    LOOP
                      FETCH CUR_SHIFTNORMAL
                        INTO SHIFTNORMAL_ROW;

                      EXIT WHEN CUR_SHIFTNORMAL%NOTFOUND;

                      /*取得加班时间与标准上下班时间的交集*/
                      VAR_QUANTITY := VAR_QUANTITY +
                                      GET_AR_CROSSTIME(VAR_INTIME,
                                                       VAR_OUTTIME,
                                                       SHIFTNORMAL_ROW.SHIFT_START,
                                                       SHIFTNORMAL_ROW.SHIFT_END) * 24 * 60;
                    END LOOP;
                    CLOSE CUR_SHIFTNORMAL;

                    /*如果加班开始时间小于标准上班时间*/
                    IF VAR_INTIME < VAR_SHIFTFROMTIME THEN
                      VAR_QUANTITY := VAR_QUANTITY +
                                      (CASE
                                        WHEN VAR_SHIFTFROMTIME > VAR_OUTTIME THEN
                                         VAR_OUTTIME
                                        ELSE
                                         VAR_SHIFTFROMTIME
                                      END - VAR_INTIME) * 24 * 60;
                    END IF;

                    /*如果加班结束时间大于标准下班时间*/
                    IF VAR_OUTTIME > VAR_SHIFTTOTIME THEN
                      VAR_QUANTITY := VAR_QUANTITY + (VAR_OUTTIME - CASE
                                        WHEN VAR_SHIFTTOTIME < VAR_INTIME THEN
                                         VAR_INTIME
                                        ELSE
                                         VAR_SHIFTTOTIME
                                      END) * 24 * 60;
                    END IF;
                  END IF;
                ELSE
                  VAR_QUANTITY := 0;
                END IF;

                /*HTSV非平日加班类型 判断是否包含晚饭时间1700-1800 (lipeng-2017/11/13)*/
                /*IF (GET_AR_CROSSTIME(VAR_INTIME,VAR_OUTTIME,
                               TO_DATE(IN_AR_DATE_STR || ' ' || '17:00:00','YYYY/MM/DD HH24:MI:SS'),
                               TO_DATE(IN_AR_DATE_STR || ' ' || '18:00:00','YYYY/MM/DD HH24:MI:SS')) * 24 * 60) >= 30
                    AND AR_TEMP_OT_ROW.ITEM_NO IN (VAR_OT_SATURDAY_ITEM_ONE,VAR_OT_WEEKENDS_ITEM_ONE,VAR_OT_HOLIDAY_ITEM_ONE)
                  THEN VAR_QUANTITY := VAR_QUANTITY - 0.5*60;
                END IF;*/

              END IF;
            END IF;
          END IF;
          /******************************-2.*********加班组的项目不参考打卡************************************/
        ELSE
          /*平日类型*/
          --  IF AR_TEMP_OT_ROW.DATE_TYPE = 1
          IF AR_TEMP_OT_ROW.DATE_TYPE = 1440 THEN
            
            VAR_OT_DEDUCT := GET_SHENGCHAN_PINGRI_OT_DEDUCT(VAR_TEMP_INTIME,
                                                                                                            VAR_TEMP_OUTTIME,
                                                                                                            VAR_SHIFTNO,
                                                                                                            IN_AR_DATE_STR);  
          
            VAR_QUANTITY := (VAR_TEMP_OUTTIME - VAR_TEMP_INTIME) * 24 * 60 - VAR_OT_DEDUCT;
            ---  DBMS_OUTPUT.PUT_LINE(AR_TEMP_OT_ROW.ITEM_NO);
            /*非平日类型*/
          ELSE
            OPEN CUR_SHIFTNORMAL;
            LOOP
              FETCH CUR_SHIFTNORMAL
                INTO SHIFTNORMAL_ROW;

              EXIT WHEN CUR_SHIFTNORMAL%NOTFOUND;

              /*取得加班时间与标准上下班时间的交集*/
              VAR_QUANTITY := VAR_QUANTITY +
                              GET_AR_CROSSTIME(VAR_TEMP_INTIME,
                                               VAR_TEMP_OUTTIME,
                                               SHIFTNORMAL_ROW.SHIFT_START,
                                               SHIFTNORMAL_ROW.SHIFT_END) * 24 * 60;
            END LOOP;
            CLOSE CUR_SHIFTNORMAL;

            /*如果加班开始时间小于标准上班时间*/
            IF VAR_TEMP_INTIME < VAR_SHIFTFROMTIME THEN
              VAR_QUANTITY := VAR_QUANTITY +
                              (CASE
                                WHEN VAR_SHIFTFROMTIME > VAR_TEMP_OUTTIME THEN
                                 VAR_TEMP_OUTTIME
                                ELSE
                                 VAR_SHIFTFROMTIME
                              END - VAR_TEMP_INTIME) * 24 * 60;
            END IF;

            /*如果加班结束时间大于标准下班时间*/
            IF VAR_TEMP_OUTTIME > VAR_SHIFTTOTIME THEN
              VAR_QUANTITY := VAR_QUANTITY + (VAR_TEMP_OUTTIME - CASE
                                WHEN VAR_SHIFTTOTIME < VAR_TEMP_INTIME THEN
                                 VAR_TEMP_INTIME
                                ELSE
                                 VAR_SHIFTTOTIME
                              END) * 24 * 60;
            END IF;
            
            /*HTSV非平日加班类型 判断是否包含晚饭时间1700-1800 (lipeng-2017/11/13)*/
                /*IF (GET_AR_CROSSTIME(VAR_INTIME,VAR_OUTTIME,
                               TO_DATE(IN_AR_DATE_STR || ' ' || '17:00:00','YYYY/MM/DD HH24:MI:SS'),
                               TO_DATE(IN_AR_DATE_STR || ' ' || '18:00:00','YYYY/MM/DD HH24:MI:SS')) * 24 * 60) >= 30
                    AND AR_TEMP_OT_ROW.ITEM_NO IN (VAR_OT_SATURDAY_ITEM_ONE,VAR_OT_WEEKENDS_ITEM_ONE,VAR_OT_HOLIDAY_ITEM_ONE)
                  THEN VAR_QUANTITY := VAR_QUANTITY - 0.5*60;
                END IF;*/
            
          END IF;
          
        END IF;

        /*更新加班组项目的加班时间(保留真实的申请开始结束时间)；同时扣除"申请扣除时间"*/
        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('--------扣除前的申请长度 5889-------: ' || VAR_QUANTITY);
        END IF;
        UPDATE AR_DETAIL_TEMP
           SET QUANTITY = DECODE(SIGN(VAR_QUANTITY - QUANTITY),
                                 1,
                                 VAR_QUANTITY - QUANTITY,
                                 0)
         WHERE NO = AR_TEMP_OT_ROW.NO;
        --AND (QUANTITY = 0 OR QUANTITY IS NULL);
        ---扣除吃饭时间
        --加班组项目是否参考打卡CARD_FLAG = 1参照打卡；CARD_FLAG = 0 不参照打卡
        IF AR_TEMP_OT_ROW.DATE_TYPE <> 1440 THEN
          VAR_OT_DEDUCT   := 0;
          VAR_WORKSHIFTNO := GET_EMP_WORKSHIFTNO(IN_PERSON_ID,
                                                 IN_AR_DATE_STR,
                                                 VAR_CPNY_ID);
          --  DBMS_OUTPUT.PUT_LINE('VAR_WORKSHIFTNO ' ||  VAR_WORKSHIFTNO);
          IF AR_TEMP_OT_ROW.CARD_FLAG = 1 THEN
            ---     DBMS_OUTPUT.PUT_LINE('打卡时间in ' || TO_CHAR(VAR_OT_REAL_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
            ---    DBMS_OUTPUT.PUT_LINE('打卡时间out' || TO_CHAR(VAR_OT_REAL_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
            ---    DBMS_OUTPUT.PUT_LINE('申请时间in ' || TO_CHAR(VAR_TEMP_INTIME, 'YYYY-MM-DD HH24:MI:SS'));
            ----   DBMS_OUTPUT.PUT_LINE('申请时间out' || TO_CHAR(VAR_TEMP_OUTTIME, 'YYYY-MM-DD HH24:MI:SS'));
            if VAR_OT_REAL_INTIME is not null and
               VAR_TEMP_INTIME is not null and
               VAR_OT_REAL_OUTTIME is not null and
               VAR_TEMP_OUTTIME is not null then
              if VAR_OT_REAL_INTIME >= VAR_TEMP_INTIME then
                VAR_OT_TEMP_INTIME := VAR_OT_REAL_INTIME;
              else
                VAR_OT_TEMP_INTIME := VAR_TEMP_INTIME;
              end if;

              if VAR_OT_REAL_OUTTIME >= VAR_TEMP_OUTTIME then
                VAR_OT_TEMP_OUTTIME := VAR_TEMP_OUTTIME;
              else
                VAR_OT_TEMP_OUTTIME := VAR_OT_REAL_OUTTIME;
              end if;

            end if;
            VAR_OT_DEDUCT := GET_SHENGCHAN_OT_DEDUCT(VAR_OT_TEMP_INTIME,
                                                     VAR_OT_TEMP_OUTTIME,
                                                     VAR_WORKSHIFTNO,
                                                     IN_AR_DATE_STR);
            /*周末节假日加班之前已经扣除了中午和晚饭时间,再次不扣除*/
            IF VAR_CPNY_ID = 'HTSV' OR VAR_CPNY_ID = 'HAE' THEN

              VAR_OT_DEDUCT := 0;

            END IF;

            --  DBMS_OUTPUT.PUT_LINE('打卡计算出的扣除时间' ||VAR_OT_DEDUCT);
          else

              VAR_OT_DEDUCT := GET_SHENGCHAN_OT_DEDUCT(VAR_TEMP_INTIME,
                                                       VAR_TEMP_OUTTIME,
                                                       VAR_WORKSHIFTNO,
                                                       IN_AR_DATE_STR);

            IF VAR_CPNY_ID = 'HTSV' OR VAR_CPNY_ID = 'HAE' THEN

              VAR_OT_DEDUCT := 0;

            END IF;

              VAR_QUANTITY := (VAR_TEMP_OUTTIME - VAR_TEMP_INTIME) * 24 * 60;
          end if;
          ---  DBMS_OUTPUT.PUT_LINE('计算出的扣除时间' ||VAR_OT_DEDUCT);

          UPDATE AR_DETAIL_TEMP
             SET QUANTITY = QUANTITY - VAR_OT_DEDUCT
           WHERE NO = AR_TEMP_OT_ROW.NO;

        end if;
      END LOOP;
      --HAE HMS 自动计算2G3S班组加班
      DBMS_OUTPUT.PUT_LINE('--------HMS IS HERE-------');
      IF VAR_SHIFTNO = '90000764' AND GET_AR_OT_TOTAIL(IN_AR_DATE_STR ,VAR_CPNY_ID, IN_PERSON_ID, '30') <= 39 
           AND GET_AR_OT_TOTAIL(IN_AR_DATE_STR ,VAR_CPNY_ID, IN_PERSON_ID, '200') <= 299 THEN 
         IF VAR_OUTTIME >= TO_DATE(IN_AR_DATE_STR || '19:45:00','YYYY/MM/DD HH24:MI:SS') THEN 
           VAR_2G3S_OT_END_TIME := TO_DATE(IN_AR_DATE_STR || '19:45:00','YYYY/MM/DD HH24:MI:SS');
           ELSE VAR_2G3S_OT_END_TIME := VAR_OUTTIME;
           END IF;
        INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_ONE, --06/2019-04/2020 sử dụng VAR_OT_WORKDAY_ITEM_TWO
                                          TO_DATE(IN_AR_DATE_STR || '18:45:00','YYYY/MM/DD HH24:MI:SS'),
                                          VAR_2G3S_OT_END_TIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          (VAR_2G3S_OT_END_TIME - TO_DATE(IN_AR_DATE_STR || '18:45:00','YYYY/MM/DD HH24:MI:SS'))*1440,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE AR_DATE_STR = IN_AR_DATE_STR
                                      AND PERSON_ID = IN_PERSON_ID
                                      AND ITEM_NO = VAR_FINAL_ITEM_NORMAL
                                      AND NOT EXISTS (SELECT 1 FROM AR_DETAIL_TEMP B 
                                              WHERE A.PERSON_ID = B.PERSON_ID AND A.AR_DATE_STR = B.AR_DATE_STR
                                                AND B.ITEM_NO = VAR_OT_WORKDAY_ITEM_ONE
                                                AND B.FROM_TIME <= TO_DATE(IN_AR_DATE_STR || '19:00:00','YYYY/MM/DD HH24:MI:SS'));
           END IF;
           IF VAR_SHIFTNO = '90000837' AND GET_AR_OT_TOTAIL(IN_AR_DATE_STR ,VAR_CPNY_ID, IN_PERSON_ID, '30') <= 38.75 
           AND GET_AR_OT_TOTAIL(IN_AR_DATE_STR ,VAR_CPNY_ID, IN_PERSON_ID, '200') <= 299 THEN 
         IF VAR_OUTTIME >= TO_DATE(IN_AR_DATE_STR || '19:45:00','YYYY/MM/DD HH24:MI:SS') THEN 
           VAR_2G3S_OT_END_TIME := TO_DATE(IN_AR_DATE_STR || '19:45:00','YYYY/MM/DD HH24:MI:SS');
           ELSE VAR_2G3S_OT_END_TIME := VAR_OUTTIME;
           END IF;
        INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_ONE, --06/2019-04/2020 sử dụng VAR_OT_WORKDAY_ITEM_TWO
                                          TO_DATE(IN_AR_DATE_STR || '18:30:00','YYYY/MM/DD HH24:MI:SS'),
                                          VAR_2G3S_OT_END_TIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          (VAR_2G3S_OT_END_TIME - TO_DATE(IN_AR_DATE_STR || '18:30:00','YYYY/MM/DD HH24:MI:SS'))*1440,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE AR_DATE_STR = IN_AR_DATE_STR
                                      AND PERSON_ID = IN_PERSON_ID
                                      AND ITEM_NO = VAR_FINAL_ITEM_NORMAL
                                      AND NOT EXISTS (SELECT 1 FROM AR_DETAIL_TEMP B 
                                              WHERE A.PERSON_ID = B.PERSON_ID AND A.AR_DATE_STR = B.AR_DATE_STR
                                                AND B.ITEM_NO = VAR_OT_WORKDAY_ITEM_ONE
                                                AND B.FROM_TIME <= TO_DATE(IN_AR_DATE_STR || '19:45:00','YYYY/MM/DD HH24:MI:SS'));
           END IF;                           
        IF VAR_SHIFTNO = '90000765' AND GET_AR_OT_TOTAIL(IN_AR_DATE_STR ,VAR_CPNY_ID, IN_PERSON_ID, '30') <= 38 
           AND GET_AR_OT_TOTAIL(IN_AR_DATE_STR ,VAR_CPNY_ID, IN_PERSON_ID, '200') <= 298 THEN 
         IF VAR_OUTTIME >= TO_DATE(IN_AR_DATE_STR || '07:45:00','YYYY/MM/DD HH24:MI:SS') + 1 THEN 
           VAR_2G3S_OT_END_TIME := TO_DATE(IN_AR_DATE_STR || '07:45:00','YYYY/MM/DD HH24:MI:SS') + 1;
           ELSE VAR_2G3S_OT_END_TIME := VAR_OUTTIME;
           END IF;
        INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_TWO,
                                          --DECODE(VAR_NEXT_DATETYPE,'1441',VAR_OT_WEEKENDS_ITEM_ONE,'1442',VAR_OT_HOLIDAY_ITEM_ONE,VAR_OT_WORKDAY_ITEM_ONE), 
                                          TO_DATE(IN_AR_DATE_STR || '05:45:00','YYYY/MM/DD HH24:MI:SS')+1,
                                          TO_DATE(IN_AR_DATE_STR || '06:00:00','YYYY/MM/DD HH24:MI:SS')+1,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          (CASE WHEN VAR_2G3S_OT_END_TIME >= TO_DATE(IN_AR_DATE_STR || '06:00:00','YYYY/MM/DD HH24:MI:SS')+1 THEN 15
                                           ELSE 0 END),
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE AR_DATE_STR = IN_AR_DATE_STR
                                      AND PERSON_ID = IN_PERSON_ID
                                      AND ITEM_NO = VAR_FINAL_ITEM_NORMAL
                                      AND NOT EXISTS (SELECT 1 FROM AR_DETAIL_TEMP B 
                                              WHERE A.PERSON_ID = B.PERSON_ID AND A.AR_DATE_STR = B.AR_DATE_STR
                                                AND B.ITEM_NO = VAR_OT_WORKDAY_ITEM_TWO
                                                AND B.QUANTITY > 0
                                                AND B.FROM_TIME <= (TO_DATE(IN_AR_DATE_STR || '06:00:00','YYYY/MM/DD HH24:MI:SS')+1));
                                                
        INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                       SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_WORKDAY_ITEM_ONE,
                                          --DECODE(VAR_NEXT_DATETYPE,'1441',VAR_OT_WEEKENDS_ITEM_ONE,'1442',VAR_OT_HOLIDAY_ITEM_ONE,VAR_OT_WORKDAY_ITEM_ONE), 
                                          TO_DATE(IN_AR_DATE_STR || '06:00:00','YYYY/MM/DD HH24:MI:SS')+1,
                                          VAR_2G3S_OT_END_TIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          (VAR_2G3S_OT_END_TIME - (TO_DATE(IN_AR_DATE_STR || '06:00:00','YYYY/MM/DD HH24:MI:SS')+1))*1440,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE AR_DATE_STR = IN_AR_DATE_STR
                                      AND PERSON_ID = IN_PERSON_ID
                                      AND ITEM_NO = VAR_FINAL_ITEM_NORMAL
                                      AND NOT EXISTS (SELECT 1 FROM AR_DETAIL_TEMP B 
                                              WHERE A.PERSON_ID = B.PERSON_ID AND A.AR_DATE_STR = B.AR_DATE_STR
                                                AND B.ITEM_NO = VAR_OT_WORKDAY_ITEM_ONE
                                                AND B.QUANTITY > 0
                                                AND B.FROM_TIME <= (TO_DATE(IN_AR_DATE_STR || '07:45:00','YYYY/MM/DD HH24:MI:SS')+1));
                                      
        DBMS_OUTPUT.PUT_LINE('--------HMS IS HERE-------VAR_2G3S_OT_END_TIME' || TO_CHAR(VAR_2G3S_OT_END_TIME,'yyyy-mm-dd hh24:mi:ss'));
       DBMS_OUTPUT.PUT_LINE('--------HMS IS HERE-------' || VAR_RETURN_THUY);
        END IF;
        
        --31/12/2019 ca dêm ra lúc 3h
        /*IF VAR_SHIFTNO = '90000517' THEN 
         IF VAR_OUTTIME >= TO_DATE(IN_AR_DATE_STR || '05:00:00','YYYY/MM/DD HH24:MI:SS') + 1 THEN 
           VAR_2G3S_OT_END_TIME := TO_DATE(IN_AR_DATE_STR || '05:00:00','YYYY/MM/DD HH24:MI:SS') + 1;
           ELSE VAR_2G3S_OT_END_TIME := VAR_OUTTIME;
           END IF;
        INSERT INTO AR_DETAIL_TEMP
                                      (NO,
                                       PERSON_ID,
                                       ITEM_NO,
                                       FROM_TIME,
                                       TO_TIME,
                                        SHIFT_NO,
                                       AR_DATE_STR,
                                       AR_MONTH_STR,
                                       QUANTITY,
                                       LOCK_YN,
                                       DATE_TYPE,
                                       DATE_TYPE_REAL,
                                       CREATE_DATE,
                                       UNIT,
                                       ITEM_TYPE,
                                       TEMP_QUANTITY)
                                   SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                                          A.PERSON_ID,
                                          VAR_OT_HOLIDAY_ITEM_TWO,
                                          --DECODE(VAR_NEXT_DATETYPE,'1441',VAR_OT_WEEKENDS_ITEM_ONE,'1442',VAR_OT_HOLIDAY_ITEM_ONE,VAR_OT_WORKDAY_ITEM_ONE), 
                                          TO_DATE(IN_AR_DATE_STR || '03:00:00','YYYY/MM/DD HH24:MI:SS')+1,
                                          VAR_2G3S_OT_END_TIME,
                                          A.SHIFT_NO,
                                          A.AR_DATE_STR,
                                          A.AR_MONTH_STR,
                                          (VAR_2G3S_OT_END_TIME - (TO_DATE(IN_AR_DATE_STR || '03:00:00','YYYY/MM/DD HH24:MI:SS')+1))*1440,
                                          'N',
                                          A.DATE_TYPE,
                                          A.DATE_TYPE_REAL,
                                          SYSDATE,
                                          A.UNIT,
                                          A.ITEM_TYPE,
                                          0
                                     FROM AR_DETAIL_TEMP A
                                    WHERE AR_DATE_STR = IN_AR_DATE_STR
                                      AND PERSON_ID = IN_PERSON_ID
                                      AND ITEM_NO = VAR_FINAL_ITEM_NORMAL;
                                      
        --DBMS_OUTPUT.PUT_LINE('--------HMS IS HERE-------VAR_2G3S_OT_END_TIME' || TO_CHAR(VAR_2G3S_OT_END_TIME,'yyyy-mm-dd hh24:mi:ss'));
       -- DBMS_OUTPUT.PUT_LINE('--------HMS IS HERE-------' || VAR_RETURN_THUY);
        END IF; */
      
      ---加班折算,20160905
      /*IF VAR_CPNY_ID = 'HTSV' THEN
        UPDATE AR_DETAIL_TEMP
           SET QUANTITY = GET_OT_CONVERT(VAR_CPNY_ID, QUANTITY)
         WHERE PERSON_ID = IN_PERSON_ID
           AND AR_DATE_STR = IN_AR_DATE_STR
           and ITEM_NO IN (select B.Item_No
                             from AR_ITEM B
                            where B.ITEM_GROUP_CODE = '1433');
      ELSIF VAR_CPNY_ID = 'HAE' THEN
        UPDATE AR_DETAIL_TEMP
           SET QUANTITY = GET_OT_CONVERT_BY_FAMILY(VAR_CPNY_ID, VAR_POST_FAMILY, QUANTITY)
         WHERE PERSON_ID = IN_PERSON_ID
           AND AR_DATE_STR = IN_AR_DATE_STR
           and ITEM_NO IN (select B.Item_No
                             from AR_ITEM B
                            where B.ITEM_GROUP_CODE = '1433');
      END IF;*/
      
      
      IF VAR_LOG_LEVEL > 0 THEN
        DBMS_OUTPUT.PUT_LINE('--------处理加班组数据结束-------');
      END IF;
      /*加班项目组数据循环结束*/
      CLOSE CUR_AR_TEMP_OT;
      --insert into  AR_DETAIL_TEMP_TEMP  select * from ar_detail_temp;

--2023/05/06 --Khong dung doan nay nua 
 /* HMT_20230506 Start    DECLARE
        --循环 AR_APPLY_RESULT 表中加班记录
        CURSOR CUR_ES_OT_APPLY IS

          SELECT APP.APPLY_DATE,
                 nvl(APP.FROM_TIME, VAR_INTIME) FROM_TIME, --如果申请时间为空 插入实际刷卡时间
                 nvl(APP.TO_TIME, VAR_OUTTIME) TO_TIME, --如果申请时间为空 插入实际刷卡时间
                 nvl(APP.APPLY_DEDUCT, 0) APPLY_DEDUCT,
                 APP.APPLY_TYPE,
                 nvl(APP.QUANTITY, 0) TEMP_QUANTITY,
                 NVL(APP.DEDUCT_YN * 0.5,0) OT_MEAL_DEDUCT   --2018/01/31 判断是否扣除平日加班的0.5小时吃饭
            FROM AR_APPLY_RESULT APP, AR_ITEM AI, AR_ITEM_PARAM AIP
           WHERE APP.APPLY_TYPE = AIP.APPLY_TYPE
             AND AIP.ITEM_NO = AI.ITEM_NO
             AND APP.PERSON_ID = IN_PERSON_ID
             AND AIP.CPNY_ID = VAR_CPNY_ID
             AND APP.Activity = 1
             AND (AI.ITEM_GROUP_CODE = '1433' and
                 APP.APPLY_DATE = TO_DATE(IN_AR_DATE_STR, 'YYYY/MM/DD'))
             AND AIP.GROUP_NO =  'constant';

        ES_OT_APPLY_ROW CUR_ES_OT_APPLY%ROWTYPE;
      
      --下面为新的加班折算方式，仅适用于HAE
      BEGIN
      OPEN CUR_ES_OT_APPLY;
      
        LOOP
              FETCH CUR_ES_OT_APPLY
                INTO ES_OT_APPLY_ROW;

              EXIT WHEN CUR_ES_OT_APPLY%NOTFOUND;
              
              OPEN CUR_AR_TEMP_OT;
                LOOP
                   FETCH CUR_AR_TEMP_OT
                  INTO AR_TEMP_OT_ROW;
                EXIT WHEN CUR_AR_TEMP_OT%NOTFOUND;
                
                IF VAR_LOG_LEVEL > 0 THEN
                             DBMS_OUTPUT.PUT_LINE('---加班开始时间' || '--------' ||
                                                              TO_CHAR(AR_TEMP_OT_ROW.FROM_TIME,'yyyy-mm-dd hh24:mi:ss'));
                            DBMS_OUTPUT.PUT_LINE('---加班结束时间' || '--------' || 
                                                              TO_CHAR(AR_TEMP_OT_ROW.TO_TIME,'yyyy-mm-dd hh24:mi:ss'));
                            DBMS_OUTPUT.PUT_LINE('---申请加班开始时间' || '------' || 
                                                                TO_CHAR(ES_OT_APPLY_ROW.FROM_TIME,'yyyy-mm-dd hh24:mi:ss'));
                            DBMS_OUTPUT.PUT_LINE('---申请加班结束时间'  || '------' || 
                                                               TO_CHAR(ES_OT_APPLY_ROW.TO_TIME,'yyyy-mm-dd hh24:mi:ss'));
                END IF;    
                  IF AR_TEMP_OT_ROW.FROM_TIME >= ES_OT_APPLY_ROW.FROM_TIME 
                    AND AR_TEMP_OT_ROW.TO_TIME <= ES_OT_APPLY_ROW.TO_TIME THEN
                    --统计来自一条加班申请的加班明细之和
                    VAR_SINGLE_APPLY_OT_LENGTH :=  VAR_SINGLE_APPLY_OT_LENGTH + AR_TEMP_OT_ROW.QUANTITY;
                    
                  END IF;
                
                END LOOP;
              CLOSE CUR_AR_TEMP_OT;
              
              OPEN CUR_AR_TEMP_OT;
                LOOP
                   FETCH CUR_AR_TEMP_OT
                  INTO AR_TEMP_OT_ROW;
                EXIT WHEN CUR_AR_TEMP_OT%NOTFOUND;
                /*如果生产职，并且加班小于30分钟或者总时长不是30的倍数，需进行折算  2018/01/11 HAE 要求 全部30分钟 
                IF  (MOD(VAR_SINGLE_APPLY_OT_LENGTH,30) > 0 OR VAR_SINGLE_APPLY_OT_LENGTH < 30) THEN --VAR_POST_FAMILY = '14015815' AND
                   
                      IF AR_TEMP_OT_ROW.FROM_TIME >= ES_OT_APPLY_ROW.FROM_TIME 
                        AND AR_TEMP_OT_ROW.TO_TIME <= ES_OT_APPLY_ROW.TO_TIME THEN
                        
                        ---加班折算,20180705
                        IF VAR_CPNY_ID = 'HAE' THEN
                          UPDATE AR_DETAIL_TEMP
                             SET QUANTITY = GET_OT_CONVERT_BY_FAMILY(VAR_CPNY_ID, VAR_POST_FAMILY, QUANTITY)
                           WHERE PERSON_ID = IN_PERSON_ID
                             AND AR_DATE_STR = IN_AR_DATE_STR
                             AND NO = AR_TEMP_OT_ROW.NO;
                             /*and ITEM_NO IN (select B.Item_No
                                               from AR_ITEM B
                                              where B.ITEM_GROUP_CODE = '1433');/
                        
                        END IF;
                        
                      END IF;
                /*如果一般职，并且加班小于60分钟或者总时长不是60的倍数，需进行折算       2018/01/11 hms HAE 要求 30分钟 */
              /*  ELSIF VAR_POST_FAMILY <> '14015815' AND (MOD(VAR_SINGLE_APPLY_OT_LENGTH,60) > 0 OR VAR_SINGLE_APPLY_OT_LENGTH < 60) THEN
                
                      IF AR_TEMP_OT_ROW.FROM_TIME >= ES_OT_APPLY_ROW.FROM_TIME 
                        AND AR_TEMP_OT_ROW.TO_TIME <= ES_OT_APPLY_ROW.TO_TIME THEN
                        
                        ---加班折算,20180705
                        IF VAR_CPNY_ID = 'HAE' THEN
                          UPDATE AR_DETAIL_TEMP
                             SET QUANTITY = GET_OT_CONVERT_BY_FAMILY(VAR_CPNY_ID, VAR_POST_FAMILY, QUANTITY)
                           WHERE PERSON_ID = IN_PERSON_ID
                             AND AR_DATE_STR = IN_AR_DATE_STR
                             AND (TO_CHAR(FROM_TIME,'HH24:MI:SS') <> '22:00:00' OR TO_CHAR(FROM_TIME,'HH24:MI:SS') <> '00:00:00' OR TO_CHAR(FROM_TIME,'HH24:MI:SS') <> '06:00:00')
                             AND (TO_CHAR(TO_TIME,'HH24:MI:SS') <> '22:00:00' OR TO_CHAR(TO_TIME,'HH24:MI:SS') <> '00:00:00' OR TO_CHAR(TO_TIME,'HH24:MI:SS') <> '06:00:00')
                             AND NO = AR_TEMP_OT_ROW.NO;
                             /*and ITEM_NO IN (select B.Item_No
                                               from AR_ITEM B
                                              where B.ITEM_GROUP_CODE = '1433');*/
                      /*  END IF;
                        
                      END IF; /
                
                END IF; 
                
                END LOOP;
              CLOSE CUR_AR_TEMP_OT;  
                
        END LOOP;

      CLOSE CUR_ES_OT_APPLY;
      
      END;
      HMT_20230506 End*/
      
      /*IF VAR_DATETYPE = '1440' THEN
        IF VAR_OT_SUM >= 1.5*60 THEN  --因为之前包括时间段的已经扣除   所以这里用1.5排除

          OPEN CUR_AR_TEMP_OT;
              LOOP
                FETCH CUR_AR_TEMP_OT
                  INTO AR_TEMP_OT_ROW;
                EXIT WHEN CUR_AR_TEMP_OT%NOTFOUND;


                IF GET_AR_SHIFTNO(IN_PERSON_ID,IN_AR_DATE_STR,VAR_CPNY_ID) = '14015888'
                   AND CEIL(GET_AR_CROSSTIME(AR_TEMP_OT_ROW.FROM_TIME,AR_TEMP_OT_ROW.TO_TIME,
                                      TO_DATE(IN_AR_DATE_STR || '17:00:00','YYYY/MM/DD HH24:MI:SS'),
                                      TO_DATE(IN_AR_DATE_STR || '17:30:00','YYYY/MM/DD HH24:MI:SS'))*24*60) >= 30 THEN

                   UPDATE AR_DETAIL_TEMP
                      SET QUANTITY = QUANTITY + 0.5*60
                    WHERE NO = AR_TEMP_OT_ROW.NO;

                END IF;

              END LOOP;
          CLOSE CUR_AR_TEMP_OT;

        END IF;
      END IF;*/
      
       /*取当日加班总量,判断是否扣除吃饭时间*/
      /*SELECT SUM(QUANTITY)
        INTO VAR_OT_SUM
        FROM AR_DETAIL_TEMP AR_DETAIL
       WHERE PERSON_ID = IN_PERSON_ID
         AND AR_DATE_STR = IN_AR_DATE_STR
         and ITEM_NO IN (select B.Item_No
                           from AR_ITEM B
                          where B.ITEM_GROUP_CODE = '1433');
      
      IF VAR_DATETYPE <> '1440' THEN
        IF VAR_OT_SUM >= 9.5*60 THEN    --因为之前包括时间段的已经扣除   所以这里用9.5排除
              OPEN CUR_AR_TEMP_OT;
              LOOP
                FETCH CUR_AR_TEMP_OT
                  INTO AR_TEMP_OT_ROW;
                EXIT WHEN CUR_AR_TEMP_OT%NOTFOUND;


                IF CEIL(GET_AR_CROSSTIME(AR_TEMP_OT_ROW.FROM_TIME,AR_TEMP_OT_ROW.TO_TIME,
                                    TO_DATE(IN_AR_DATE_STR || '17:00:00','YYYY/MM/DD HH24:MI:SS'),
                                    TO_DATE(IN_AR_DATE_STR || '18:00:00','YYYY/MM/DD HH24:MI:SS'))*24*60) >= 30 THEN

                   UPDATE AR_DETAIL_TEMP
                      SET QUANTITY = QUANTITY + 0.5*60
                    WHERE NO = AR_TEMP_OT_ROW.NO;

                END IF;

              END LOOP;
          CLOSE CUR_AR_TEMP_OT;
        END IF;
      END IF;*/
    
 --Block 30'
 --insert into  AR_DETAIL_TEMP_TEMP  select * from ar_detail_temp;
 
  UPDATE AR_DETAIL_TEMP A
     SET A.QUANTITY = GET_OT_CONVERT_BY_FAMILY(VAR_CPNY_ID, VAR_POST_FAMILY, A.QUANTITY)
   WHERE A.PERSON_ID = IN_PERSON_ID
     AND A.AR_DATE_STR = IN_AR_DATE_STR
     AND TO_CHAR(A.FROM_TIME,'HH24:MI') >= '15:33'
     AND TO_CHAR(A.TO_TIME,'HH24:MI') <= '19:33'
     AND TO_CHAR(A.FROM_TIME,'YYYY/MM/DD') = TO_CHAR(A.TO_TIME,'YYYY/MM/DD')
     AND A.ITEM_NO IN (select B.Item_No
                   from AR_ITEM B
                  where B.ITEM_GROUP_CODE = '1433'); 
                  
  UPDATE AR_DETAIL_TEMP A
     SET A.QUANTITY = GET_OT_CONVERT_BY_FAMILY(VAR_CPNY_ID, VAR_POST_FAMILY, QUANTITY)
   WHERE A.PERSON_ID = IN_PERSON_ID
     AND A.AR_DATE_STR = IN_AR_DATE_STR
     AND TO_CHAR(A.FROM_TIME,'HH24:MI') >= '04:58'
     AND TO_CHAR(A.TO_TIME,'HH24:MI') < '07:28'
     AND TO_CHAR(A.TO_TIME,'HH24:MI') <> '06:00'
     AND TO_CHAR(A.FROM_TIME,'YYYY/MM/DD') = TO_CHAR(A.TO_TIME,'YYYY/MM/DD')
     AND A.ITEM_NO IN (select B.Item_No
                   from AR_ITEM B
                  where B.ITEM_GROUP_CODE = '1433'); 
                  
    UPDATE AR_DETAIL_TEMP A
     SET A.QUANTITY = GET_OT_CONVERT_BY_FAMILY('HAE_15', VAR_POST_FAMILY, A.QUANTITY)
   WHERE A.PERSON_ID = IN_PERSON_ID
     AND A.AR_DATE_STR = IN_AR_DATE_STR
     AND A.DATE_TYPE <> '1440'
     AND A.ITEM_NO IN (select B.Item_No
                   from AR_ITEM B
                  where B.ITEM_GROUP_CODE = '1433'); 
                  
--insert into  AR_DETAIL_TEMP_TEMP  select * from ar_detail_temp;                  
     --如果加班结束时间 < 班次结束时间 --> 时长 = 0 hms 2019/03/01
     DELETE FROM AR_DETAIL_TEMP
           WHERE PERSON_ID = IN_PERSON_ID
             AND AR_DATE_STR = IN_AR_DATE_STR
             AND TO_TIME <= VAR_SHIFTTOTIME AND FROM_TIME >= VAR_SHIFTFROMTIME
             AND DATE_TYPE = '1440' 
             and ITEM_NO IN (select B.Item_No
                   from AR_ITEM B
                  where B.ITEM_GROUP_CODE = '1433');
    --------加班0的清除
      DELETE FROM AR_DETAIL_TEMP AR_DETAIL
       WHERE QUANTITY = 0
         AND PERSON_ID = IN_PERSON_ID
         AND AR_DATE_STR = IN_AR_DATE_STR
         and ITEM_NO IN (select B.Item_No
                           from AR_ITEM B
                          where B.ITEM_GROUP_CODE = '1433');

      /* 加班项目循环结束后，清零*/
      VAR_QUANTITY := 0;

      /*  TR法人 周末加班特殊处理 LM注释2015-09-09 18:57
      IF VAR_CPNY_ID= 'LGETR' THEN

          AR_DETAIL_TR_OT_CAL(VAR_CPNY_ID,IN_PERSON_ID,IN_AR_DATE_STR,VAR_OT_REAL_INTIME,VAR_OT_REAL_OUTTIME);
      END IF ; */
      --insert into  AR_DETAIL_TEMP_TEMP  select * from ar_detail_temp;
      /*  PN 法人 周末加班特殊处理   LM注释2015-09-09 18:57
      IF VAR_CPNY_ID= 'LGEPN' THEN

          AR_DETAIL_PN_OT_CAL(VAR_CPNY_ID,IN_PERSON_ID,IN_AR_DATE_STR,VAR_OT_REAL_INTIME,VAR_OT_REAL_OUTTIME);
      END IF ;*/

      /*******************************************循环项目为休假组的数据***************************************/
      OPEN CUR_AR_TEMP_LEAVEL;
      IF VAR_LOG_LEVEL > 0 THEN
        DBMS_OUTPUT.PUT_LINE('-------------休假组循环开始--------------');
      END IF;
      LOOP
        FETCH CUR_AR_TEMP_LEAVEL
          INTO AR_TEMP_LEAVEL_ROW;

        EXIT WHEN CUR_AR_TEMP_LEAVEL%NOTFOUND;

        /*取休假组项目的开始结束时间*/
        VAR_TEMP_INTIME  := AR_TEMP_LEAVEL_ROW.FROM_TIME;
        VAR_TEMP_OUTTIME := AR_TEMP_LEAVEL_ROW.TO_TIME;
        VAR_QUANTITY     := 0;

        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('取休假组项目的开始结束时间:' || to_char(VAR_TEMP_INTIME,  'yyyy-mm-dd HH24:MI:SS'));
          DBMS_OUTPUT.PUT_LINE('取休假组项目的开始结束时间:' || to_char(VAR_TEMP_OUTTIME, 'yyyy-mm-dd HH24:MI:SS'));
        END IF;

        OPEN CUR_SHIFTNORMAL;
        LOOP

          FETCH CUR_SHIFTNORMAL
            INTO SHIFTNORMAL_ROW;

          EXIT WHEN CUR_SHIFTNORMAL%NOTFOUND;

          /*取得休假组项目的时间*/

          VAR_QUANTITY := VAR_QUANTITY +
                          GET_AR_CROSSTIME(VAR_TEMP_INTIME,
                                           VAR_TEMP_OUTTIME,
                                           SHIFTNORMAL_ROW.SHIFT_START,
                                           SHIFTNORMAL_ROW.SHIFT_END) * 24 * 60;
          IF VAR_LOG_LEVEL > 0 THEN
            DBMS_OUTPUT.PUT_LINE('取得休假组项目的时间---------1-----------' || VAR_QUANTITY);
            DBMS_OUTPUT.PUT_LINE('VAR_TEMP_INTIME---------1-----------' || to_char(VAR_TEMP_INTIME,  'yyyy-mm-dd HH24:MI:SS'));
            DBMS_OUTPUT.PUT_LINE('VAR_TEMP_OUTTIME---------1-----------' || to_char(VAR_TEMP_OUTTIME,  'yyyy-mm-dd HH24:MI:SS'));
            DBMS_OUTPUT.PUT_LINE('SHIFTNORMAL_ROW.SHIFT_START---------1-----------' || to_char(SHIFTNORMAL_ROW.SHIFT_START,  'yyyy-mm-dd HH24:MI:SS'));
            DBMS_OUTPUT.PUT_LINE('SHIFTNORMAL_ROW.SHIFT_END---------1-----------' || to_char(SHIFTNORMAL_ROW.SHIFT_END,  'yyyy-mm-dd HH24:MI:SS'));
          END IF;
        END LOOP;

        /*标准班次时间循环结束*/
        CLOSE CUR_SHIFTNORMAL;

        /*-------------------------休假组的项目参考打卡-------------------------*/
        IF AR_TEMP_LEAVEL_ROW.CARD_FLAG = 1 THEN
          /*打卡优先*/
          IF AR_TEMP_LEAVEL_ROW.APPLY_CARD_PRIORITY = 0 THEN

            /*进门时间或者出门时间不为空时*/
            IF VAR_INTIME IS NOT NULL AND VAR_OUTTIME IS NOT NULL THEN

              /*如果申请与打卡存在交集*/
              IF GET_AR_CROSSTIME(VAR_TEMP_INTIME,
                                  VAR_TEMP_OUTTIME,
                                  NVL(VAR_INTIME, VAR_SHIFTFROMTIME),
                                  NVL(VAR_OUTTIME, VAR_SHIFTTOTIME)) > 0 THEN

                /*取最大的开始时间*/
                IF VAR_TEMP_INTIME < NVL(VAR_INTIME, VAR_SHIFTFROMTIME) THEN
                  VAR_TEMP_INTIME := NVL(VAR_INTIME, VAR_SHIFTFROMTIME);
                END IF;

                /*取最小的结束时间*/
                IF VAR_TEMP_OUTTIME > NVL(VAR_OUTTIME, VAR_SHIFTTOTIME) THEN
                  VAR_TEMP_OUTTIME := NVL(VAR_OUTTIME, VAR_SHIFTTOTIME);
                END IF;

                OPEN CUR_SHIFTNORMAL;
                LOOP
                  FETCH CUR_SHIFTNORMAL
                    INTO SHIFTNORMAL_ROW;

                  EXIT WHEN CUR_SHIFTNORMAL%NOTFOUND;

                  /*取得休假时间：标准申请休假时间-申请时间与实际打卡时间的交集(扣除休息时间)*/
                  --2013-12-19 lufeng 修改 去掉此次计算出门打卡时间 与 休假开始时间的差异------2013-12-19---
                  VAR_QUANTITY := VAR_QUANTITY -
                                  GET_AR_CROSSTIME(VAR_TEMP_INTIME,
                                                   VAR_TEMP_OUTTIME,
                                                   SHIFTNORMAL_ROW.SHIFT_START,
                                                   SHIFTNORMAL_ROW.SHIFT_END) * 24 * 60;
                END LOOP;
                CLOSE CUR_SHIFTNORMAL;
                IF VAR_LOG_LEVEL > 0 THEN
                  DBMS_OUTPUT.PUT_LINE('取得休假组项目的时间---------2-----------' ||
                                       VAR_QUANTITY);
                END IF;
              END IF;

            END IF;

          END IF;

        END IF;

        /*更新休假组项目的休假时间(保留真实的申请开始结束时间)*/
        UPDATE AR_DETAIL_TEMP
           SET QUANTITY = VAR_QUANTITY --240 --(CASE WHEN AR_TEMP_LEAVEL_ROW.QUANTITY IS NULL THEN VAR_QUANTITY ELSE AR_TEMP_LEAVEL_ROW.QUANTITY END)
         WHERE NO = AR_TEMP_LEAVEL_ROW.NO
           AND (QUANTITY = 0 OR QUANTITY IS NULL);

        /*休假累积时间*/
        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('XIUJIALEIJI_VAR_TEMP_QUANTITY:' || VAR_TEMP_QUANTITY);
          DBMS_OUTPUT.PUT_LINE('XIUJIALEIJI_VAR_QUANTITY:' || VAR_QUANTITY);
          DBMS_OUTPUT.PUT_LINE('XIUJIA_VAR_ITEM_NO:' || AR_TEMP_LEAVEL_ROW.ITEM_NO);
        END IF;

        VAR_TEMP_QUANTITY := VAR_TEMP_QUANTITY + VAR_QUANTITY;

        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('XIUJIALEIJI_VAR_TEMP_QUANTITY:' || VAR_TEMP_QUANTITY);
          DBMS_OUTPUT.PUT_LINE('XIUJIALEIJI_VAR_QUANTITY:' || VAR_QUANTITY);
        END IF;

      END LOOP;
      IF VAR_LOG_LEVEL > 0 THEN
        DBMS_OUTPUT.PUT_LINE('-------------休假组循环结束--------------');
      END IF;
      /*休假项目组数据循环结束*/
      CLOSE CUR_AR_TEMP_LEAVEL;

      /*更新外层循环中的常规组项目的时间段(保留常规项目的真实开始结束时间)*/
      /*此处计算常规项目组数据 应根据具体ITEM_NO 重新计算时长*/

      UPDATE AR_DETAIL_TEMP
         SET QUANTITY = VAR_SHIFTHOUR * 60 - VAR_TEMP_QUANTITY --  应工作时间 - 休假累计时间
       WHERE NO = AR_TEMP_NORMAL_ROW.NO;

      SELECT QUANTITY
        INTO V_TEST_QUANTITY
        FROM AR_DETAIL_TEMP
       WHERE NO = AR_TEMP_NORMAL_ROW.NO;

      IF VAR_LOG_LEVEL > 0 THEN
        DBMS_OUTPUT.PUT_LINE('---常规项目扣除休假时间后的长度---:' || V_TEST_QUANTITY);
        DBMS_OUTPUT.PUT_LINE('AR_TEMP_NORMAL_ROW.NO:' || AR_TEMP_NORMAL_ROW.NO);
        DBMS_OUTPUT.PUT_LINE('AR_TEMP_NORMAL_ROW.ITEM_NO:' || AR_TEMP_NORMAL_ROW.ITEM_NO);
        DBMS_OUTPUT.PUT_LINE('AR_TEMP_NORMAL_ROW.FROM_TIME:' ||  TO_CHAR(AR_TEMP_NORMAL_ROW.FROM_TIME, 'YYY-MM-DD HH24:MI:SS'));
        DBMS_OUTPUT.PUT_LINE('AR_TEMP_NORMAL_ROW.TO_TIME:' || TO_CHAR(AR_TEMP_NORMAL_ROW.TO_TIME,  'YYY-MM-DD HH24:MI:SS'));
        DBMS_OUTPUT.PUT_LINE('------班次时间长度------:' || VAR_SHIFTHOUR);
        DBMS_OUTPUT.PUT_LINE('------休假累计时间长度---------:' || VAR_TEMP_QUANTITY);
        DBMS_OUTPUT.PUT_LINE('-----应工作时间 - 休假累计时间-----:' || TO_CHAR(VAR_SHIFTHOUR * 60 -  VAR_TEMP_QUANTITY));
      END IF;
    END LOOP;
    --- DBMS_OUTPUT.PUT_LINE('---9--- '||TRUNC((SYSDATE - VAR_TIME) * 24 * 60 * 60 * 1000 + 0.005, 2) ||  ' 秒. ');

    /*常规项目组循环结束*/
    CLOSE CUR_AR_TEMP_NORMAL;

    

    ----------------计算旷工开始----------------
    ---没卡 插入旷工
    UPDATE AR_DETAIL_TEMP
       SET ITEM_NO  = VAR_FINAL_ITEM_ABSENT,
           QUANTITY = GET_AR_SHIFT_LENGTH(VAR_SHIFTNO) * 60 -
                      VAR_TEMP_QUANTITY,
           UNIT    =
           (SELECT MAX(AR_ITEM_PARAM.UNIT)
              FROM AR_ITEM, AR_ITEM_PARAM
             WHERE AR_ITEM.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
               AND AR_ITEM.ITEM_NO = VAR_FINAL_ITEM_ABSENT
               AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID) --有的法人旷工，单位跟正常出勤不同,20160809,chenchao
     WHERE ITEM_NO = VAR_FINAL_ITEM_NORMAL
       AND (FROM_TIME IS NULL AND TO_TIME IS NULL);
DBMS_OUTPUT.PUT_LINE('------HaMinhThuy 7149------:' || VAR_SHIFTNO || '  ' || VAR_TEMP_QUANTITY);
    ---单个卡 插入漏卡
    UPDATE AR_DETAIL_TEMP
       SET ITEM_NO  = VAR_FINAL_ITEM_LOST_CARD,
           /*QUANTITY = GET_AR_SHIFT_LENGTH(VAR_SHIFTNO) * 60 -
                      VAR_TEMP_QUANTITY,*/
           QUANTITY = 1,
           UNIT    = 'DAY'
           /*(SELECT MAX(AR_ITEM_PARAM.UNIT)
              FROM AR_ITEM, AR_ITEM_PARAM
             WHERE AR_ITEM.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
               AND AR_ITEM.ITEM_NO = VAR_FINAL_ITEM_LOST_CARD
               AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID)*/ --漏卡 hms 2020/08/04
     WHERE ITEM_NO = VAR_FINAL_ITEM_NORMAL
       AND ((FROM_TIME IS NOT NULL AND TO_TIME IS NULL) OR
           (FROM_TIME IS NULL AND TO_TIME IS NOT NULL));

    /*if VAR_CPNY_ID in
       ('LGECH', 'LGETR', 'LGEHN', 'LGEHZ', 'LGEQA', 'LGEKS') then
      --1小时固定
      SELECT COUNT(1)
        INTO VAR_COUNT
        FROM AR_DETAIL_TEMP A, AR_ITEM B
       WHERE A.PERSON_ID = IN_PERSON_ID
         AND A.AR_DATE_STR = IN_AR_DATE_STR
         AND A.ITEM_NO = B.ITEM_NO
         AND B.ITEM_GROUP_CODE IN ('1431')
         AND A.ITEM_NO <> '141462';
    else
      SELECT COUNT(1) ----哺乳家和年假等方式同样处理
        INTO VAR_COUNT
        FROM AR_DETAIL_TEMP A, AR_ITEM B
       WHERE A.PERSON_ID = IN_PERSON_ID
         AND A.AR_DATE_STR = IN_AR_DATE_STR
         AND A.ITEM_NO = B.ITEM_NO
         AND B.ITEM_GROUP_CODE IN ('1431');

    end if;*/

    SELECT COUNT(1) ----哺乳家和年假等方式同样处理
      INTO VAR_COUNT
      FROM AR_DETAIL_TEMP A, AR_ITEM B
     WHERE A.PERSON_ID = IN_PERSON_ID
       AND A.AR_DATE_STR = IN_AR_DATE_STR
       AND A.ITEM_NO = B.ITEM_NO
       AND B.ITEM_GROUP_CODE IN ('1431');
       --AND A.ITEM_NO <> VAR_FINAL_ITEM_BURUJIA;

    -- DBMS_OUTPUT.PUT_LINE(' 旷工当天有没有休假 '||VAR_COUNT);
    IF VAR_COUNT = 0 THEN
      ---没有休假 插入旷工的方式
      ---有卡 根据是时段插入旷工
      --循环班次时间段 计算每段时间的旷工
      OPEN CUR_SHIFTNORMAL;
      LOOP
        FETCH CUR_SHIFTNORMAL
          INTO SHIFTNORMAL_ROW;

        EXIT WHEN CUR_SHIFTNORMAL%NOTFOUND;
           DBMS_OUTPUT.PUT_LINE('  循环班次时间段 计算每段时间的旷工 ');
           DBMS_OUTPUT.PUT_LINE('SHIFTNORMAL_ROW.SHIFT_START ' ||TO_CHAR(SHIFTNORMAL_ROW.SHIFT_START, 'YYYY-MM-DD HH24:MI'));
           DBMS_OUTPUT.PUT_LINE('SHIFTNORMAL_ROW.SHIFT_END ' || TO_CHAR(SHIFTNORMAL_ROW.SHIFT_END, 'YYYY-MM-DD HH24:MI'));

        INSERT INTO AR_DETAIL_TEMP
          (NO,
           PERSON_ID,
           ITEM_NO,
           FROM_TIME,
           TO_TIME,
           SHIFT_NO,
           AR_DATE_STR,
           AR_MONTH_STR,
           QUANTITY,
           LOCK_YN,
           DATE_TYPE,
           DATE_TYPE_REAL,
           CREATE_DATE,
           UNIT,
           ITEM_TYPE)
          SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                 A.PERSON_ID,
                 VAR_FINAL_ITEM_ABSENT,
                 SHIFTNORMAL_ROW.SHIFT_START,
                 SHIFTNORMAL_ROW.SHIFT_END,
                 A.SHIFT_NO,
                 A.AR_DATE_STR,
                 A.AR_MONTH_STR,
                 (SHIFTNORMAL_ROW.SHIFT_END - SHIFTNORMAL_ROW.SHIFT_START) * 24 * 60,

                 'N',
                 A.DATE_TYPE,
                 A.DATE_TYPE_REAL,
                 SYSDATE,
                 (SELECT MAX(AR_ITEM_PARAM.UNIT)
                    FROM AR_ITEM, AR_ITEM_PARAM
                   WHERE AR_ITEM.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
                     AND AR_ITEM.ITEM_NO = VAR_FINAL_ITEM_ABSENT
                     AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID) AS UNIT,
                 3
            FROM AR_DETAIL_TEMP A
           WHERE A.ITEM_NO = VAR_FINAL_ITEM_NORMAL
             AND A.FROM_TIME IS NOT NULL
             AND A.TO_TIME IS NOT NULL
             AND ((TO_DATE(TO_CHAR(A.FROM_TIME, 'YYYY-MM-DD HH24:MI'), 'YYYY-MM-DD HH24:MI') >=
                 TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_END, 'YYYY-MM-DD HH24:MI'), 'YYYY-MM-DD HH24:MI')) or
                 (TO_DATE(TO_CHAR(A.TO_TIME, 'YYYY-MM-DD HH24:MI'), 'YYYY-MM-DD HH24:MI') <=
                 TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_START, 'YYYY-MM-DD HH24:MI'), 'YYYY-MM-DD HH24:MI')));

      END LOOP;
      CLOSE CUR_SHIFTNORMAL;

    ELSE
      ---有休假 插入旷工的方式

      ----------

      /*if VAR_CPNY_ID in
         ('LGECH', 'LGETR', 'LGEHN', 'LGEHZ', 'LGEQA', 'LGEKS') then
        --1小时固定
        SELECT A.FROM_TIME, A.TO_TIME
          into VAR_XIUJIA_FROMTIME, VAR_XIUJIA_TOTIME
          FROM AR_DETAIL_TEMP A, AR_ITEM B
         WHERE A.ITEM_NO = B.ITEM_NO
           AND B.ITEM_GROUP_CODE IN ('1431')
           AND A.ITEM_NO <> '141462'
           AND A.PERSON_ID = IN_PERSON_ID
           AND A.AR_DATE_STR = IN_AR_DATE_STR
           and rownum = 1;
      else
        SELECT A.FROM_TIME, A.TO_TIME ----哺乳家和年假等方式同样处理
          into VAR_XIUJIA_FROMTIME, VAR_XIUJIA_TOTIME
          FROM AR_DETAIL_TEMP A, AR_ITEM B
         WHERE A.ITEM_NO = B.ITEM_NO
           AND B.ITEM_GROUP_CODE IN ('1431')
           AND A.PERSON_ID = IN_PERSON_ID
           AND A.AR_DATE_STR = IN_AR_DATE_STR
           and rownum = 1;
      end if;*/

      SELECT A.FROM_TIME, A.TO_TIME ----哺乳家和年假等方式同样处理
        into VAR_XIUJIA_FROMTIME, VAR_XIUJIA_TOTIME
        FROM AR_DETAIL_TEMP A, AR_ITEM B
       WHERE A.ITEM_NO = B.ITEM_NO
         AND B.ITEM_GROUP_CODE IN ('1431')
         AND A.PERSON_ID = IN_PERSON_ID
         AND A.AR_DATE_STR = IN_AR_DATE_STR
         --AND A.ITEM_NO <> VAR_FINAL_ITEM_BURUJIA
         and rownum = 1;
         
       IF TO_NUMBER(TO_CHAR(VAR_XIUJIA_FROMTIME, 'HH24')) = 08 AND TO_NUMBER(TO_CHAR(VAR_XIUJIA_TOTIME, 'HH24')) = 17 THEN 
         DELETE FROM AR_DETAIL_TEMP
           WHERE ITEM_NO IN (VAR_FINAL_ITEM_ABSENT,
                             VAR_FINAL_ITEM_LOUSHUAKA,
                             VAR_FINAL_ITEM_LOUSHUAKA_TWO,
                             VAR_FINAL_ITEM_LOST_CARD)
             AND PERSON_ID = IN_PERSON_ID
             AND AR_DATE_STR = IN_AR_DATE_STR
             AND TO_NUMBER(TO_CHAR(TO_TIME, 'HH24')) = 17;
       END IF;

      DBMS_OUTPUT.PUT_LINE('VAR_XIUJIA_FROMTIME ' ||TO_CHAR(VAR_XIUJIA_FROMTIME, 'YYYY-MM-DD HH24:MI'));
      DBMS_OUTPUT.PUT_LINE('VAR_XIUJIA_TOTIME ' ||TO_CHAR(VAR_XIUJIA_TOTIME, 'YYYY-MM-DD HH24:MI'));
      --  DBMS_OUTPUT.PUT_LINE('VAR_DEBUG ' ||VAR_DEBUG);

      SELECT MIN(END_DAY_OFFSET +
                 TO_DATE(IN_AR_DATE_STR || ' ' ||
                         TO_CHAR(TO_TIME, 'HH24:MI:SS'),
                         'YYYY/MM/DD HH24:MI:SS')),
             MAX(BEGIN_DAY_OFFSET +
                 TO_DATE(IN_AR_DATE_STR || ' ' ||
                         TO_CHAR(FROM_TIME, 'HH24:MI:SS'),
                         'YYYY/MM/DD HH24:MI:SS'))
        into VAR_WUXIU_FROMTIME, VAR_WUXIU_TOTIME
        FROM AR_SHIFT020
       WHERE SHIFT_NO = VAR_SHIFTNO; ---取得午休时间
      DBMS_OUTPUT.PUT_LINE('VAR_WUXIU_FROMTIME ---取得午休时间' ||TO_CHAR(VAR_WUXIU_FROMTIME, 'YYYY-MM-DD HH24:MI'));
      DBMS_OUTPUT.PUT_LINE('VAR_WUXIU_TOTIME ---取得午休时间' ||TO_CHAR(VAR_WUXIU_TOTIME, 'YYYY-MM-DD HH24:MI'));
      if VAR_XIUJIA_FROMTIME <= VAR_WUXIU_FROMTIME and
         VAR_XIUJIA_TOTIME >= VAR_WUXIU_TOTIME then
        --- DBMS_OUTPUT.PUT_LINE('跨中午的的休假');
        UPDATE AR_DETAIL_TEMP
           SET ITEM_NO  = VAR_FINAL_ITEM_ABSENT,
               QUANTITY = GET_AR_SHIFT_LENGTH(VAR_SHIFTNO) * 60 -
                          VAR_TEMP_QUANTITY
         WHERE ITEM_NO = VAR_FINAL_ITEM_NORMAL
           AND (FROM_TIME IS NULL OR TO_TIME IS NULL);
DBMS_OUTPUT.PUT_LINE('------HaMinhThuy 7334------:' || VAR_SHIFTNO || '  ' || VAR_TEMP_QUANTITY);
      else
        ------不跨中午的休假

        IF VAR_XIUJIA_TOTIME > VAR_SHIFTFROMTIME AND VAR_XIUJIA_TOTIME >= VAR_SHIFTTOTIME THEN
        DELETE FROM AR_DETAIL_TEMP P
         WHERE P.PERSON_ID = IN_PERSON_ID
           AND P.AR_DATE_STR = IN_AR_DATE_STR
           AND P.ITEM_NO = VAR_FINAL_ITEM_ABSENT;
           --AND p.to_time = VAR_XIUJIA_TOTIME;
           DBMS_OUTPUT.PUT_LINE('------HaMinhThuy 7343------:' || VAR_SHIFTNO || '  ' || VAR_TEMP_QUANTITY);
           DBMS_OUTPUT.PUT_LINE('------HaMinhThuy 7343 VAR_SHIFTFROMTIME------:' || TO_CHAR(VAR_SHIFTFROMTIME, 'YYYY-MM-DD HH24:MI'));
           DBMS_OUTPUT.PUT_LINE('------HaMinhThuy 7343 VAR_SHIFTFTOTIME------:' || TO_CHAR(VAR_SHIFTTOTIME, 'YYYY-MM-DD HH24:MI'));
         ELSE
        OPEN CUR_SHIFTNORMAL;
        LOOP
          FETCH CUR_SHIFTNORMAL
            INTO SHIFTNORMAL_ROW;

          EXIT WHEN CUR_SHIFTNORMAL%NOTFOUND;
          DBMS_OUTPUT.PUT_LINE('有休假 插入旷工SHIFTNORMAL_ROW.SHIFT_START ' ||TO_CHAR(SHIFTNORMAL_ROW.SHIFT_START, 'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('有休假 插入旷工SHIFTNORMAL_ROW.SHIFT_END ' || TO_CHAR(SHIFTNORMAL_ROW.SHIFT_END, 'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('VAR_XIUJIA_FROMTIME ' ||TO_CHAR(VAR_XIUJIA_FROMTIME, 'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('VAR_XIUJIA_TOTIME ' ||TO_CHAR(VAR_XIUJIA_TOTIME, 'YYYY-MM-DD HH24:MI'));

          IF (VAR_XIUJIA_FROMTIME > SHIFTNORMAL_ROW.SHIFT_START and
             VAR_XIUJIA_TOTIME <= SHIFTNORMAL_ROW.SHIFT_END) or
             (VAR_XIUJIA_FROMTIME >= SHIFTNORMAL_ROW.SHIFT_START and
             VAR_XIUJIA_TOTIME < SHIFTNORMAL_ROW.SHIFT_END)
          -- and  VAR_XIUJIA_FROMTIME between  SHIFTNORMAL_ROW.SHIFT_START and SHIFTNORMAL_ROW.SHIFT_END
          -- and  VAR_XIUJIA_TOTIME between  SHIFTNORMAL_ROW.SHIFT_START and SHIFTNORMAL_ROW.SHIFT_END
           then

          DBMS_OUTPUT.PUT_LINE('VAR_INTIME -VAR_FINAL_ITEM_ABSENT' ||TO_CHAR(VAR_INTIME, 'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('VAR_OUTTIME -VAR_FINAL_ITEM_ABSENT' ||TO_CHAR(VAR_OUTTIME, 'YYYY-MM-DD HH24:MI'));
            INSERT INTO AR_DETAIL_TEMP
              (NO,
               PERSON_ID,
               ITEM_NO,
               FROM_TIME,
               TO_TIME,
               SHIFT_NO,
               AR_DATE_STR,
               AR_MONTH_STR,
               QUANTITY,
               LOCK_YN,
               DATE_TYPE,
               DATE_TYPE_REAL,
               CREATE_DATE,
               UNIT,
               ITEM_TYPE)
              SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                     A.PERSON_ID,
                     VAR_FINAL_ITEM_ABSENT,
                     case
                       when VAR_XIUJIA_FROMTIME > SHIFTNORMAL_ROW.SHIFT_START then
                        SHIFTNORMAL_ROW.SHIFT_START
                       else
                        VAR_XIUJIA_FROMTIME
                     end,
                     case
                       when VAR_XIUJIA_TOTIME < SHIFTNORMAL_ROW.SHIFT_END then
                        SHIFTNORMAL_ROW.SHIFT_END
                       else
                        VAR_XIUJIA_FROMTIME
                     end,
                     A.SHIFT_NO,
                     A.AR_DATE_STR,
                     A.AR_MONTH_STR,
                     10,

                     'N',
                     A.DATE_TYPE,
                     A.DATE_TYPE_REAL,
                     SYSDATE,
                     (SELECT MAX(AR_ITEM_PARAM.UNIT)
                        FROM AR_ITEM, AR_ITEM_PARAM
                       WHERE AR_ITEM.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
                         AND AR_ITEM.ITEM_NO = VAR_FINAL_ITEM_ABSENT
                         AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID) AS UNIT,
                     3
                FROM AR_DETAIL_TEMP A, AR_ITEM B
               WHERE A.ITEM_NO = B.ITEM_NO
                 AND B.ITEM_GROUP_CODE IN ('1431')
                 AND A.ITEM_NO <> '141462'
                 AND (VAR_INTIME IS NULL OR VAR_OUTTIME IS NULL);

          else

            INSERT INTO AR_DETAIL_TEMP
              (NO,
               PERSON_ID,
               ITEM_NO,
               FROM_TIME,
               TO_TIME,
               SHIFT_NO,
               AR_DATE_STR,
               AR_MONTH_STR,
               QUANTITY,
               LOCK_YN,
               DATE_TYPE,
               DATE_TYPE_REAL,
               CREATE_DATE,
               UNIT,
               ITEM_TYPE)
              SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                     A.PERSON_ID,
                     VAR_FINAL_ITEM_ABSENT,
                     SHIFTNORMAL_ROW.SHIFT_START,
                     SHIFTNORMAL_ROW.SHIFT_END,
                     A.SHIFT_NO,
                     A.AR_DATE_STR,
                     A.AR_MONTH_STR,
                     10,

                     'N',
                     A.DATE_TYPE,
                     A.DATE_TYPE_REAL,
                     SYSDATE,
                     (SELECT MAX(AR_ITEM_PARAM.UNIT)
                        FROM AR_ITEM, AR_ITEM_PARAM
                       WHERE AR_ITEM.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
                         AND AR_ITEM.ITEM_NO = VAR_FINAL_ITEM_ABSENT
                         AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID) AS UNIT,
                     3
                FROM AR_DETAIL_TEMP A, AR_ITEM B
               WHERE A.ITEM_NO = B.ITEM_NO
                 AND B.ITEM_GROUP_CODE IN ('1431')
                 AND A.ITEM_NO <> '141462'
                 AND (VAR_INTIME IS NULL OR VAR_OUTTIME IS NULL)
                 AND ((TO_DATE(TO_CHAR(A.FROM_TIME, 'YYYY-MM-DD HH24:MI'),
                               'YYYY-MM-DD HH24:MI') >
                     TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_END,
                                       'YYYY-MM-DD HH24:MI'),
                               'YYYY-MM-DD HH24:MI')) OR
                     (TO_DATE(TO_CHAR(A.TO_TIME, 'YYYY-MM-DD HH24:MI'),
                               'YYYY-MM-DD HH24:MI') <
                     TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_START,
                                       'YYYY-MM-DD HH24:MI'),
                               'YYYY-MM-DD HH24:MI')))

                 AND (SELECT COUNT(C.PERSON_ID)
                        FROM AR_DETAIL_TEMP C, AR_ITEM D
                       WHERE C.ITEM_NO = D.ITEM_NO
                         AND C.PERSON_ID = IN_PERSON_ID
                         AND C.AR_DATE_STR = IN_AR_DATE_STR
                         AND D.ITEM_GROUP_CODE IN ('1431')
                         AND C.ITEM_NO <> '141462'
                         AND ((TO_DATE(TO_CHAR(C.FROM_TIME,
                                               'YYYY-MM-DD HH24:MI'),
                                       'YYYY-MM-DD HH24:MI') <=
                             TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_END,
                                               'YYYY-MM-DD HH24:MI'),
                                       'YYYY-MM-DD HH24:MI')) OR
                             (TO_DATE(TO_CHAR(C.TO_TIME,
                                               'YYYY-MM-DD HH24:MI'),
                                       'YYYY-MM-DD HH24:MI') >=
                             TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_START,
                                               'YYYY-MM-DD HH24:MI'),
                                       'YYYY-MM-DD HH24:MI')))

                      ) = 1;
          end if;
        END LOOP;
        CLOSE CUR_SHIFTNORMAL;
      end if;
END IF;
    END IF;

    /*循环班次最大最小时间CURSOR,删除根本不在班次里面的正常出勤*/
    DECLARE
    CURSOR CUR_AR_SHIFT IS
      SELECT MIN(BEGIN_DAY_OFFSET
                 + TO_DATE(IN_AR_DATE_STR || ' ' ||
                           TO_CHAR(FROM_TIME, 'HH24:mi:ss'),
                           'YYYY/MM/DD HH24:mi:ss')) FROM_TIME,
             MAX(END_DAY_OFFSET +
                 TO_DATE(IN_AR_DATE_STR || ' ' ||
                         TO_CHAR(TO_TIME, 'HH24:mi:ss'),
                         'YYYY/MM/DD HH24:mi:ss')) TO_TIME,
             ITEM_NO
        FROM AR_SHIFT020
       WHERE SHIFT_NO = VAR_SHIFTNO
       GROUP BY ITEM_NO;

    AR_SHIFT_ROW CUR_AR_SHIFT%ROWTYPE;
    BEGIN
        OPEN CUR_AR_SHIFT;
          LOOP
            FETCH CUR_AR_SHIFT
              INTO AR_SHIFT_ROW;

            EXIT WHEN CUR_AR_SHIFT%NOTFOUND;

            /*如果打卡时间根本不在班次最大最小时间内,删除此条正常出勤*/
               DELETE FROM AR_DETAIL_TEMP A
                WHERE A.ITEM_NO = VAR_FINAL_ITEM_NORMAL
                  AND A.FROM_TIME IS NOT NULL
                  AND A.TO_TIME IS NOT NULL
                  AND ((TO_DATE(TO_CHAR(A.FROM_TIME, 'YYYY-MM-DD HH24:MI'),
                                'YYYY-MM-DD HH24:MI') >=
                      TO_DATE(TO_CHAR(AR_SHIFT_ROW.TO_TIME,
                                        'YYYY-MM-DD HH24:MI'),
                                'YYYY-MM-DD HH24:MI')) OR
                      (TO_DATE(TO_CHAR(A.TO_TIME, 'YYYY-MM-DD HH24:MI'),
                                'YYYY-MM-DD HH24:MI') <=
                      TO_DATE(TO_CHAR(AR_SHIFT_ROW.FROM_TIME,
                                        'YYYY-MM-DD HH24:MI'),
                                'YYYY-MM-DD HH24:MI')));

            /*IF VAR_LOG_LEVEL > 0 THEN
              DBMS_OUTPUT.PUT_LINE('---删除的正常出勤进门时间---: ' || TO_CHAR(VAR_TEMP_DATE_ONE1,'YYYY/MM/DD HH24:MI:SS'));
              DBMS_OUTPUT.PUT_LINE('---删除的正常出勤出门时间---: ' || TO_CHAR(VAR_TEMP_DATE_ONE2,'YYYY/MM/DD HH24:MI:SS'));
              DBMS_OUTPUT.PUT_LINE('---班次进门时间---: ' || TO_CHAR(AR_SHIFT_ROW.FROM_TIME,'YYYY/MM/DD HH24:MI:SS'));
              DBMS_OUTPUT.PUT_LINE('---班次出门时间---: ' || TO_CHAR(AR_SHIFT_ROW.TO_TIME,'YYYY/MM/DD HH24:MI:SS'));
            END IF;*/

          END LOOP;
        CLOSE CUR_AR_SHIFT;
    END;
    ----DBMS_OUTPUT.PUT_LINE('---10--- '||TRUNC((SYSDATE - VAR_TIME) * 24 * 60 * 60 * 1000 + 0.005, 2) ||  ' 秒. ');

    ----------------计算旷工结束----------------
 -- insert into  AR_DETAIL_TEMP_TEMP  select * from ar_detail_temp;
    /*删除旷工时间为0的记录*/
    DELETE FROM AR_DETAIL_TEMP
     WHERE ITEM_NO IN (VAR_FINAL_ITEM_ABSENT,
                       VAR_FINAL_ITEM_LOUSHUAKA,
                       VAR_FINAL_ITEM_LOUSHUAKA_TWO)
       AND QUANTITY <= 0;

    /*更新所有开始结束时间为空的"休息"项目时间*/
    UPDATE AR_DETAIL_TEMP
       SET FROM_TIME = VAR_SHIFTFROMTIME, TO_TIME = VAR_SHIFTTOTIME
     WHERE ITEM_NO = VAR_FINAL_ITEM_HOLIDAY;

     /*处理一半旷工一半正常出勤的情况,用正常出勤 - 旷工时间*2018/12/06/
     SELECT COUNT(1) INTO VAR_TEMP_COUNT1 FROM AR_DETAIL_TEMP WHERE ITEM_NO = VAR_FINAL_ITEM_NORMAL;
     SELECT COUNT(1) INTO VAR_TEMP_COUNT2 FROM AR_DETAIL_TEMP WHERE ITEM_NO = VAR_FINAL_ITEM_ABSENT;

     IF VAR_TEMP_COUNT1 > 0 AND VAR_TEMP_COUNT2 > 0 THEN
       UPDATE AR_DETAIL_TEMP
          SET QUANTITY = QUANTITY -
                         (SELECT SUM(QUANTITY)
                            FROM AR_DETAIL_TEMP
                           WHERE ITEM_NO = VAR_FINAL_ITEM_ABSENT)
          WHERE ITEM_NO = VAR_FINAL_ITEM_NORMAL;
     END IF;

     /************************更新如果旷工或包括迟到早退情况的平日加班类型*****************************************/
     IF VAR_DATETYPE = 1440 THEN
         VAR_COUNT := 0;  --恢复计数初始
         VAR_TEMP_COUNT1 := 0;
         VAR_TEMP_COUNT2 := 0;

        SELECT COUNT(1) INTO VAR_TEMP_COUNT1 FROM AR_DETAIL_TEMP WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_TWO;
        SELECT COUNT(1) INTO VAR_TEMP_COUNT2 FROM AR_DETAIL_TEMP WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_THREE;
        SELECT COUNT(1) INTO VAR_TEMP_NUMBER3 FROM AR_DETAIL_TEMP WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_ONE;
        SELECT COUNT(1) INTO VAR_COUNT FROM AR_DETAIL_TEMP WHERE ITEM_NO = VAR_FINAL_ITEM_NORMAL;
        
        /* IF VAR_TEMP_NUMBER3 > 0 AND VAR_TEMP_COUNT1 > 0 AND VAR_SHIFTNO = 90000624 THEN --210% CA ÐẶC BIỆT
               UPDATE AR_DETAIL_TEMP
                        SET ITEM_NO = VAR_OT_WORKDAY_ITEM_THREE
                     WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_TWO; */
                     
       IF VAR_TEMP_COUNT1 > 0 AND VAR_TEMP_COUNT2 > 0  THEN
         
             --取平时加班200% 的数据
             SELECT NVL(QUANTITY,0), FROM_TIME, TO_TIME
               INTO VAR_TEMP_NUMBER1, VAR_TEMP_DATE_ONE1, VAR_TEMP_DATE_ONE2
               FROM AR_DETAIL_TEMP
              WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_TWO AND ROWNUM = 1;
             --取平时加班210% 的数据
             SELECT NVL(QUANTITY,0), FROM_TIME, TO_TIME
               INTO VAR_TEMP_NUMBER2, VAR_TEMP_DATE_TWO1, VAR_TEMP_DATE_TWO2
               FROM AR_DETAIL_TEMP
              WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_THREE  AND ROWNUM = 1;

             IF (VAR_COUNT = 0 AND VAR_TEMP_NUMBER1 > 0 AND VAR_TEMP_NUMBER2 > 0) OR VAR_TEMP_NUMBER3 = 0 THEN

                     UPDATE AR_DETAIL_TEMP
                        SET TO_TIME = VAR_TEMP_DATE_TWO2,
                            QUANTITY = QUANTITY + VAR_TEMP_NUMBER2
                     WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_TWO;

                     DELETE FROM AR_DETAIL_TEMP WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_THREE;

             END IF;
             IF VAR_COUNT >= 1 AND VAR_TEMP_NUMBER1 > 0 AND VAR_TEMP_NUMBER2 > 0 THEN

               SELECT NVL(QUANTITY,0) INTO VAR_TEMP_NUMBER FROM AR_DETAIL_TEMP WHERE ITEM_NO = VAR_FINAL_ITEM_NORMAL;

               IF (VAR_TEMP_NUMBER <= 7*60 OR VAR_TEMP_NUMBER > 8*60) THEN
                   IF VAR_TEMP_DATE_TWO2 - (8 - CEIL(VAR_TEMP_NUMBER/60))/24 <= VAR_TEMP_DATE_TWO1 THEN

                       UPDATE AR_DETAIL_TEMP
                          SET TO_TIME = VAR_TEMP_DATE_TWO2,
                              QUANTITY = QUANTITY + VAR_TEMP_NUMBER2
                       WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_TWO;

                       DELETE FROM AR_DETAIL_TEMP WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_THREE;

                   ELSIF VAR_TEMP_DATE_TWO2 - (8 - CEIL(VAR_TEMP_NUMBER/60))/24 > VAR_TEMP_DATE_TWO1 THEN

                       UPDATE AR_DETAIL_TEMP
                          SET TO_TIME = VAR_TEMP_DATE_ONE2 + (8 - CEIL(VAR_TEMP_NUMBER/60))/24,
                              QUANTITY = QUANTITY + ((8 - CEIL(VAR_TEMP_NUMBER/60))*60)
                       WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_TWO;

                       UPDATE AR_DETAIL_TEMP
                          SET FROM_TIME = VAR_TEMP_DATE_TWO1 + (8 - CEIL(VAR_TEMP_NUMBER/60))/24,
                               QUANTITY = QUANTITY - ((8 - CEIL(VAR_TEMP_NUMBER/60))*60)
                        WHERE ITEM_NO = VAR_OT_WORKDAY_ITEM_THREE;
                   END IF;
                END IF;
             END IF;

             IF VAR_LOG_LEVEL > 0 THEN
                DBMS_OUTPUT.PUT_LINE('---旷工迟到早退的平日加班处理---正常出勤次数: '|| VAR_COUNT);
                DBMS_OUTPUT.PUT_LINE('---平日加班200%---开始时间: '||TO_CHAR(VAR_TEMP_DATE_ONE1,'YYYY/MM/DD HH24:MI:SS'));
                DBMS_OUTPUT.PUT_LINE('---平日加班200%---结束时间: '||TO_CHAR(VAR_TEMP_DATE_ONE2,'YYYY/MM/DD HH24:MI:SS'));
                DBMS_OUTPUT.PUT_LINE('---平日加班210%---开始时间: '||TO_CHAR(VAR_TEMP_DATE_TWO1,'YYYY/MM/DD HH24:MI:SS'));
                DBMS_OUTPUT.PUT_LINE('---平日加班210%---结束时间: '||TO_CHAR(VAR_TEMP_DATE_TWO2,'YYYY/MM/DD HH24:MI:SS'));
             END IF;

         END IF;
     END IF;
    /******************************************************取得迟到、早退时间************************************/

    /*取得当前员工在临时表中的休假记录数*/
    SELECT COUNT(1), MIN(FROM_TIME), MAX(TO_TIME), SUM(QUANTITY)
      INTO VAR_COUNT, VAR_TEMP_INTIME, VAR_TEMP_OUTTIME, VAR_TEMP_QUANTITY
      FROM AR_DETAIL_TEMP A, AR_ITEM B
     WHERE A.PERSON_ID = IN_PERSON_ID
       AND A.AR_DATE_STR = IN_AR_DATE_STR
       AND A.ITEM_NO = B.ITEM_NO
       AND (B.ITEM_GROUP_CODE IN ('1431') or
           B.ITEM_NO IN (VAR_FINAL_ITEM_ABSENT));
       --AND A.ITEM_NO <> VAR_FINAL_ITEM_BURUJIA;

    IF VAR_LOG_LEVEL > 0 THEN
      DBMS_OUTPUT.PUT_LINE('循环班次时间段 计算每段时间的迟到早退前 临时表中休假记录数: ' ||
                           TO_CHAR(VAR_COUNT));
    END IF;

    /*循环班次时间段 计算每段时间的迟到早退*/
    OPEN CUR_SHIFTNORMAL;
    LOOP
      FETCH CUR_SHIFTNORMAL
        INTO SHIFTNORMAL_ROW;

      EXIT WHEN CUR_SHIFTNORMAL%NOTFOUND;

      /*存在休假记录*/
      IF VAR_COUNT > 0 THEN
        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('---迟到、早退存在休假记录---: ' || TO_CHAR(VAR_COUNT));
        END IF;
        /*取得迟到记录置于临时表中*/

        INSERT INTO AR_DETAIL_TEMP
          (NO,
           PERSON_ID,
           ITEM_NO,
           FROM_TIME,
           TO_TIME,
           SHIFT_NO,
           AR_DATE_STR,
           AR_MONTH_STR,
           QUANTITY,
           LOCK_YN,
           DATE_TYPE,
           DATE_TYPE_REAL,
           CREATE_DATE,
           UNIT,
           ITEM_TYPE)
          SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                 A.PERSON_ID,
                 VAR_FINAL_ITEM_TARDINESS,
                 SHIFTNORMAL_ROW.SHIFT_START,
                 A.FROM_TIME,
                 A.SHIFT_NO,
                 A.AR_DATE_STR,
                 A.AR_MONTH_STR,
                 GET_AR_CROSSTIME_BUJIMIAO(SHIFTNORMAL_ROW.SHIFT_START
                                          /* case
                                             when SHIFTNORMAL_ROW.SHIFT_START > VAR_TEMP_OUTTIME then
                                              SHIFTNORMAL_ROW.SHIFT_START
                                             else
                                              VAR_TEMP_OUTTIME
                                           end */-- VAR_TEMP_OUTTIME
                                          ,
                                           SHIFTNORMAL_ROW.SHIFT_END,
                                           VAR_SHIFTFROMTIME,
                                           A.FROM_TIME) * 24 * 60,
                 'N',
                 A.DATE_TYPE,
                 A.DATE_TYPE_REAL,
                 SYSDATE,
                 (SELECT AR_ITEM_PARAM.UNIT
                    FROM AR_ITEM, AR_ITEM_PARAM
                   WHERE AR_ITEM.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
                     AND AR_ITEM.ITEM_NO = VAR_FINAL_ITEM_TARDINESS
                     AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID) AS UNIT,
                 3
            FROM AR_DETAIL_TEMP A, AR_ITEM_PARAM B, AR_ITEM C
           WHERE A.ITEM_NO = VAR_FINAL_ITEM_NORMAL
             AND B.CPNY_ID = VAR_CPNY_ID
             AND A.ITEM_NO = B.ITEM_NO
             AND A.ITEM_NO = C.ITEM_NO
             AND B.GROUP_NO =
                 (SELECT DECODE(COUNT(1), 1, VAR_GROUPNO, 'constant')
                    FROM AR_ITEM_PARAM AIP
                   WHERE AIP.ITEM_NO = B.ITEM_NO
                     AND AIP.GROUP_NO = VAR_GROUPNO
                     AND AIP.CPNY_ID = VAR_CPNY_ID)

             AND (A.FROM_TIME > VAR_TEMP_OUTTIME OR
                 A.FROM_TIME > VAR_SHIFTFROMTIME)
             AND (A.FROM_TIME BETWEEN SHIFTNORMAL_ROW.SHIFT_START AND
                 SHIFTNORMAL_ROW.SHIFT_END)
             AND (A.FROM_TIME NOT BETWEEN VAR_TEMP_INTIME AND
                 VAR_TEMP_OUTTIME)
             AND (A.FROM_TIME <> SHIFTNORMAL_ROW.SHIFT_END) --此句适用于两端班次并且时间相连
             and A.Person_Id = IN_PERSON_ID
             and A.AR_DATE_STR = IN_AR_DATE_STR;
        /*进门刷卡时间大于  休假和应班次的开始时间
        刷卡时间当前上班时间段
        进门刷卡时间 不在休假时间段
        */
        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('~迟dao-标准上班时间SHIFTNORMAL_ROW.SHIFT_START ' ||
                               TO_CHAR(SHIFTNORMAL_ROW.SHIFT_START,
                                       'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('~迟dao-标准下班时间SHIFTNORMAL_ROW.SHIFT_END ' ||
                               TO_CHAR(SHIFTNORMAL_ROW.SHIFT_END,
                                       'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('~迟dao-VAR_SHIFTFROMTIME ' ||
                               TO_CHAR(VAR_SHIFTFROMTIME,
                                       'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('~迟dao-VAR_SHIFTTOTIME ' ||
                               TO_CHAR(VAR_SHIFTTOTIME,
                                       'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('~迟dao-VAR_TEMP_INTIME ' ||
                               TO_CHAR(VAR_TEMP_INTIME,
                                       'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('~迟dao-VAR_TEMP_OUTTIME ' ||
                               TO_CHAR(VAR_TEMP_OUTTIME,
                                       'YYYY-MM-DD HH24:MI'));

        END IF;
        /*取得早退记录置于临时表中*/
        INSERT INTO AR_DETAIL_TEMP
          (NO,
           PERSON_ID,
           ITEM_NO,
           FROM_TIME,
           TO_TIME,
           SHIFT_NO,
           AR_DATE_STR,
           AR_MONTH_STR,
           QUANTITY,
           LOCK_YN,
           DATE_TYPE,
           DATE_TYPE_REAL,
           CREATE_DATE,
           UNIT,
           ITEM_TYPE)
          SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                 A.PERSON_ID,
                 VAR_FINAL_ITEM_TRUANCY,
                 A.TO_TIME,
                 case
                   when SHIFTNORMAL_ROW.SHIFT_END = VAR_TEMP_OUTTIME then
                    VAR_TEMP_INTIME
                   else
                    SHIFTNORMAL_ROW.SHIFT_END
                 end,
                 A.SHIFT_NO,
                 A.AR_DATE_STR,
                 A.AR_MONTH_STR,
                 GET_AR_CROSSTIME_BUJIMIAO(SHIFTNORMAL_ROW.SHIFT_START,
                                           SHIFTNORMAL_ROW.SHIFT_END,
                                           A.TO_TIME,
                                           VAR_TEMP_INTIME ---  VAR_SHIFTTOTIME
                                           ) * 24 * 60,
                 'N',
                 A.DATE_TYPE,
                 A.DATE_TYPE_REAL,
                 SYSDATE,
                 (SELECT AR_ITEM_PARAM.UNIT
                    FROM AR_ITEM, AR_ITEM_PARAM
                   WHERE AR_ITEM.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
                     AND AR_ITEM.ITEM_NO = VAR_FINAL_ITEM_TRUANCY
                     AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID) AS UNIT,
                 3
            FROM AR_DETAIL_TEMP A, AR_ITEM_PARAM B, AR_ITEM C
           WHERE A.ITEM_NO = VAR_FINAL_ITEM_NORMAL
             AND B.CPNY_ID = VAR_CPNY_ID
             AND A.ITEM_NO = B.ITEM_NO
             AND A.ITEM_NO = C.ITEM_NO
             AND B.GROUP_NO =
                 (SELECT DECODE(COUNT(*), 1, VAR_GROUPNO, 'constant')
                    FROM AR_ITEM_PARAM AIP
                   WHERE AIP.ITEM_NO = B.ITEM_NO
                     AND AIP.GROUP_NO = VAR_GROUPNO
                     AND AIP.CPNY_ID = VAR_CPNY_ID)
             AND (A.TO_TIME < VAR_TEMP_OUTTIME OR
                 A.TO_TIME < VAR_SHIFTTOTIME)
             AND (A.TO_TIME BETWEEN SHIFTNORMAL_ROW.SHIFT_START AND
                 SHIFTNORMAL_ROW.SHIFT_END)
             AND (A.TO_TIME NOT BETWEEN VAR_TEMP_INTIME AND
                 VAR_TEMP_OUTTIME)
             AND (A.TO_TIME <> SHIFTNORMAL_ROW.SHIFT_START) --此句适用于两端班次并且时间相连
             and A.Person_Id = IN_PERSON_ID
             and A.AR_DATE_STR = IN_AR_DATE_STR;
        /* 出门刷卡时间小于  休假和应班次的结束时间
          刷卡时间当前上班时间段
          出门刷卡时间 不在休假时间段
        */
        /*无休假记录*/
      ELSE
        IF VAR_LOG_LEVEL > 0 THEN
          DBMS_OUTPUT.PUT_LINE('---迟到早退 无休假记录---: '   || TO_CHAR(VAR_COUNT));
          DBMS_OUTPUT.PUT_LINE('SHIFTNORMAL_ROW.SHIFT_START ' ||   TO_CHAR(SHIFTNORMAL_ROW.SHIFT_START, 'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('SHIFTNORMAL_ROW.SHIFT_END '   || TO_CHAR(SHIFTNORMAL_ROW.SHIFT_END, 'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('VAR_SHIFTFROMTIME '           || TO_CHAR(VAR_SHIFTFROMTIME, 'YYYY-MM-DD HH24:MI'));
          DBMS_OUTPUT.PUT_LINE('VAR_SHIFTTOTIME '             ||  TO_CHAR(VAR_SHIFTTOTIME,  'YYYY-MM-DD HH24:MI'));

        END IF;

        /*取得迟到记录置于临时表中*/
        INSERT INTO AR_DETAIL_TEMP
          (NO,
           PERSON_ID,
           ITEM_NO,
           FROM_TIME,
           TO_TIME,
           SHIFT_NO,
           AR_DATE_STR,
           AR_MONTH_STR,
           QUANTITY,
           LOCK_YN,
           DATE_TYPE,
           DATE_TYPE_REAL,
           CREATE_DATE,
           UNIT,
           ITEM_TYPE)
          SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                 A.PERSON_ID,
                 VAR_FINAL_ITEM_TARDINESS,
                 SHIFTNORMAL_ROW.SHIFT_START, --VAR_SHIFTFROMTIME
                 A.FROM_TIME,
                 A.SHIFT_NO,
                 A.AR_DATE_STR,
                 A.AR_MONTH_STR,
                 GET_AR_CROSSTIME_BUJIMIAO(SHIFTNORMAL_ROW.SHIFT_START,
                                           SHIFTNORMAL_ROW.SHIFT_END,
                                           SHIFTNORMAL_ROW.SHIFT_START, --- VAR_SHIFTFROMTIME
                                           A.FROM_TIME) * 24 * 60,
                 'N',
                 A.DATE_TYPE,
                 A.DATE_TYPE_REAL,
                 SYSDATE,
                 (SELECT MAX(AR_ITEM_PARAM.UNIT)
                    FROM AR_ITEM, AR_ITEM_PARAM
                   WHERE AR_ITEM.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
                     AND AR_ITEM.ITEM_NO = VAR_FINAL_ITEM_TARDINESS
                     AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID) AS UNIT,
                 3
            FROM AR_DETAIL_TEMP A
           WHERE A.ITEM_NO = VAR_FINAL_ITEM_NORMAL
             AND TO_DATE(TO_CHAR(A.FROM_TIME, 'YYYY-MM-DD HH24:MI'),
                         'YYYY-MM-DD HH24:MI') >
                 TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_START,
                                 'YYYY-MM-DD HH24:MI'),
                         'YYYY-MM-DD HH24:MI')
             AND (TO_DATE(TO_CHAR(A.FROM_TIME, 'YYYY-MM-DD HH24:MI'),
                          'YYYY-MM-DD HH24:MI') BETWEEN
                 TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_START,
                                  'YYYY-MM-DD HH24:MI'),
                          'YYYY-MM-DD HH24:MI') AND
                 TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_END,
                                  'YYYY-MM-DD HH24:MI'),
                          'YYYY-MM-DD HH24:MI'))
             and A.Person_Id = IN_PERSON_ID
             and A.AR_DATE_STR = IN_AR_DATE_STR

          ;

        /*取得早退记录置于临时表中*/
        INSERT INTO AR_DETAIL_TEMP
          (NO,
           PERSON_ID,
           ITEM_NO,
           FROM_TIME,
           TO_TIME,
           SHIFT_NO,
           AR_DATE_STR,
           AR_MONTH_STR,
           QUANTITY,
           LOCK_YN,
           DATE_TYPE,
           DATE_TYPE_REAL,
           CREATE_DATE,
           UNIT,
           ITEM_TYPE)
          SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                 A.PERSON_ID,
                 VAR_FINAL_ITEM_TRUANCY,
                 A.TO_TIME,
                 SHIFTNORMAL_ROW.SHIFT_END, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 A.SHIFT_NO,
                 A.AR_DATE_STR,
                 A.AR_MONTH_STR,
                 GET_AR_CROSSTIME_BUJIMIAO(SHIFTNORMAL_ROW.SHIFT_START,
                                           SHIFTNORMAL_ROW.SHIFT_END,
                                           A.TO_TIME,
                                           SHIFTNORMAL_ROW.SHIFT_END) * 24 * 60, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 'N',
                 A.DATE_TYPE,
                 A.DATE_TYPE_REAL,
                 SYSDATE,
                 (SELECT AR_ITEM_PARAM.UNIT
                    FROM AR_ITEM, AR_ITEM_PARAM
                   WHERE AR_ITEM.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
                     AND AR_ITEM.ITEM_NO = VAR_FINAL_ITEM_TRUANCY
                     AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID) AS UNIT,
                 3
            FROM AR_DETAIL_TEMP A
           WHERE A.ITEM_NO = VAR_FINAL_ITEM_NORMAL
             AND TO_DATE(TO_CHAR(A.TO_TIME, 'YYYY-MM-DD HH24:MI'),
                         'YYYY-MM-DD HH24:MI') <
                 TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_END, 'YYYY-MM-DD HH24:MI'), --VAR_SHIFTTOTIME
                         'YYYY-MM-DD HH24:MI')
             AND (TO_DATE(TO_CHAR(A.TO_TIME, 'YYYY-MM-DD HH24:MI'),
                          'YYYY-MM-DD HH24:MI') BETWEEN
                 TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_START, 'YYYY-MM-DD HH24:MI'), 'YYYY-MM-DD HH24:MI') AND
                 TO_DATE(TO_CHAR(SHIFTNORMAL_ROW.SHIFT_END, 'YYYY-MM-DD HH24:MI'), 'YYYY-MM-DD HH24:MI'))
             and A.Person_Id = IN_PERSON_ID
             and A.AR_DATE_STR = IN_AR_DATE_STR

          ;

      END IF;

    END LOOP;
    CLOSE CUR_SHIFTNORMAL;

  END;
  ----DBMS_OUTPUT.PUT_LINE('---11--- '||TRUNC((SYSDATE - VAR_TIME) * 24 * 60 * 60 * 1000 + 0.005, 2) ||  ' 秒. ');

  /*取得当前员工在记录处理后临时表中的记录数*/
  SELECT COUNT(1)
    INTO VAR_COUNT
    FROM AR_DETAIL_TEMP
   WHERE PERSON_ID = IN_PERSON_ID
     AND AR_DATE_STR = IN_AR_DATE_STR;

  IF VAR_LOG_LEVEL > 0 THEN
    DBMS_OUTPUT.PUT_LINE('处理后临时记录数: ' || TO_CHAR(VAR_COUNT));
  END IF;

  /**************************************处理临时表中记录结束****************************************/

  /***************************************汇总临时表中信息开始***************************************/

  /*汇总临时表数据插入临时表, LOCK_YN='Y' 为标示*/
  INSERT INTO AR_DETAIL_TEMP
    (NO,
     PERSON_ID,
     ITEM_NO,
     FROM_TIME,
     TO_TIME,
     SHIFT_NO,
     AR_DATE_STR,
     AR_MONTH_STR,
     QUANTITY,
     LOCK_YN,
     DATE_TYPE,
     DATE_TYPE_REAL,
     CREATE_DATE,
     UNIT)
    SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
           PERSON_ID,
           ITEM_NO,
           FROM_TIME,
           TO_TIME,
           SHIFT_NO,
           AR_DATE_STR,
           AR_MONTH_STR,
           QUANTITY,
           'Y',
           DATE_TYPE,
           DATE_TYPE_REAL,
           SYSDATE,
           UNIT
      FROM (SELECT PERSON_ID,
                   ITEM_NO,
                   MIN(FROM_TIME) FROM_TIME,
                   MAX(TO_TIME) TO_TIME,
                   MAX(SHIFT_NO) AS SHIFT_NO,
                   AR_DATE_STR,
                   MAX(AR_MONTH_STR) AS AR_MONTH_STR,
                   SUM(QUANTITY) QUANTITY,
                   MAX(DATE_TYPE) AS DATE_TYPE,
                   MAX(DATE_TYPE_REAL) AS DATE_TYPE_REAL,
                   MAX(UNIT) AS UNIT
              FROM AR_DETAIL_TEMP
             WHERE PERSON_ID = IN_PERSON_ID
               and AR_DATE_STR = IN_AR_DATE_STR
             GROUP BY PERSON_ID, ITEM_NO, AR_DATE_STR)
     where PERSON_ID = IN_PERSON_ID
       and AR_DATE_STR = IN_AR_DATE_STR;

  /*清除临时表的数据*/
  ---EXECUTE IMMEDIATE 'DELETE AR_DETAIL_TEMP WHERE LOCK_YN = ''N'' ';
  EXECUTE IMMEDIATE 'DELETE AR_DETAIL_TEMP WHERE LOCK_YN = ''N'' AND  PERSON_ID = :IN_PERSON_ID '
    USING IN_PERSON_ID;

    IF VAR_SHIFTNO = '90000764' THEN   --Day Shift
       INSERT INTO AR_DETAIL_TEMP
          (NO,
           PERSON_ID,
           ITEM_NO,
           FROM_TIME,
           TO_TIME,
           SHIFT_NO,
           AR_DATE_STR,
           AR_MONTH_STR,
           QUANTITY,
           LOCK_YN,
           DATE_TYPE,
           DATE_TYPE_REAL,
           CREATE_DATE,
           UNIT,
           ITEM_TYPE,
           TEMP_QUANTITY)
          SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                 A.PERSON_ID,
                 VAR_OT_2S3G_SUNDAY_ITEM_ONE, --Tăng ca chủ nhật 2S3G 100%
                 VAR_SHIFTFROMTIME,
                 VAR_SHIFTTOTIME, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 A.SHIFT_NO,
                 A.AR_DATE_STR,
                 A.AR_MONTH_STR,
                 10 * 60, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 'N',
                 A.DATE_TYPE,
                 A.DATE_TYPE_REAL,
                 SYSDATE,
                 A.UNIT,
                 A.ITEM_TYPE,
                 0
            FROM AR_DETAIL_TEMP A
           WHERE A.ITEM_NO = VAR_FINAL_ITEM_NORMAL
             and A.Person_Id = IN_PERSON_ID
             and A.AR_DATE_STR = IN_AR_DATE_STR
             AND (0 = (SELECT AC.IWEEK FROM AR_CALENDER AC WHERE AC.DDATE_STR = IN_AR_DATE_STR AND AC.CPNY_ID = 'HAE') OR IN_AR_DATE_STR IN ('2020/06/29','2020/06/30')) ;
             
    END  IF;
    IF VAR_SHIFTNO = '90000837' THEN   --Day Shift 28092026
       INSERT INTO AR_DETAIL_TEMP
          (NO,
           PERSON_ID,
           ITEM_NO,
           FROM_TIME,
           TO_TIME,
           SHIFT_NO,
           AR_DATE_STR,
           AR_MONTH_STR,
           QUANTITY,
           LOCK_YN,
           DATE_TYPE,
           DATE_TYPE_REAL,
           CREATE_DATE,
           UNIT,
           ITEM_TYPE,
           TEMP_QUANTITY)
          SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                 A.PERSON_ID,
                 VAR_OT_2S3G_SUNDAY_ITEM_ONE, --Tăng ca chủ nhật 2S3G 100%
                 VAR_SHIFTFROMTIME,
                 VAR_SHIFTTOTIME, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 A.SHIFT_NO,
                 A.AR_DATE_STR,
                 A.AR_MONTH_STR,
                 9.58 * 60, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 'N',
                 A.DATE_TYPE,
                 A.DATE_TYPE_REAL,
                 SYSDATE,
                 A.UNIT,
                 A.ITEM_TYPE,
                 0
            FROM AR_DETAIL_TEMP A
           WHERE A.ITEM_NO = VAR_FINAL_ITEM_NORMAL
             and A.Person_Id = IN_PERSON_ID
             and A.AR_DATE_STR = IN_AR_DATE_STR
             AND (0 = (SELECT AC.IWEEK FROM AR_CALENDER AC WHERE AC.DDATE_STR = IN_AR_DATE_STR AND AC.CPNY_ID = 'HAE') OR IN_AR_DATE_STR IN ('2020/06/29','2020/06/30')) ;
             
    END  IF;
    IF VAR_SHIFTNO = '90000765' THEN --Night shift
      INSERT INTO AR_DETAIL_TEMP
          (NO,
           PERSON_ID,
           ITEM_NO,
           FROM_TIME,
           TO_TIME,
           SHIFT_NO,
           AR_DATE_STR,
           AR_MONTH_STR,
           QUANTITY,
           LOCK_YN,
           DATE_TYPE,
           DATE_TYPE_REAL,
           CREATE_DATE,
           UNIT,
           ITEM_TYPE)
          SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                 A.PERSON_ID,
                 VAR_OT_2S3G_SUNDAY_ITEM_ONE, --Tăng ca chủ nhật 2S3G 130%
                 VAR_SHIFTFROMTIME,
                 VAR_SHIFTFROMTIME + 2.25/24, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 A.SHIFT_NO,
                 A.AR_DATE_STR,
                 A.AR_MONTH_STR,
                 2.25 * 60, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 'N',
                 A.DATE_TYPE,
                 A.DATE_TYPE_REAL,
                 SYSDATE,
                 A.UNIT,
                 A.ITEM_TYPE
            FROM AR_DETAIL_TEMP A
           WHERE A.ITEM_NO = VAR_FINAL_ITEM_NORMAL
             and A.Person_Id = IN_PERSON_ID
             and A.AR_DATE_STR = IN_AR_DATE_STR
             AND (0 = (SELECT AC.IWEEK FROM AR_CALENDER AC WHERE AC.DDATE_STR = IN_AR_DATE_STR AND AC.CPNY_ID = 'HAE') OR IN_AR_DATE_STR IN ('2020/06/29','2020/06/30')) ;
             
       INSERT INTO AR_DETAIL_TEMP
          (NO,
           PERSON_ID,
           ITEM_NO,
           FROM_TIME,
           TO_TIME,
           SHIFT_NO,
           AR_DATE_STR,
           AR_MONTH_STR,
           QUANTITY,
           LOCK_YN,
           DATE_TYPE,
           DATE_TYPE_REAL,
           CREATE_DATE,
           UNIT,
           ITEM_TYPE)
          SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                 A.PERSON_ID,
                 VAR_OT_2S3G_SUNDAY_ITEM_TWO, --Tăng ca chủ nhật 2S3G 130%
                 VAR_SHIFTFROMTIME + 2.25/24,
                 VAR_SHIFTTOTIME, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 A.SHIFT_NO,
                 A.AR_DATE_STR,
                 A.AR_MONTH_STR,
                 7.33 * 60, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 'N',
                 A.DATE_TYPE,
                 A.DATE_TYPE_REAL,
                 SYSDATE,
                 A.UNIT,
                 A.ITEM_TYPE
            FROM AR_DETAIL_TEMP A
           WHERE A.ITEM_NO = VAR_FINAL_ITEM_NORMAL
             and A.Person_Id = IN_PERSON_ID
             and A.AR_DATE_STR = IN_AR_DATE_STR
             AND (0 = (SELECT AC.IWEEK FROM AR_CALENDER AC WHERE AC.DDATE_STR = IN_AR_DATE_STR AND AC.CPNY_ID = 'HAE') OR IN_AR_DATE_STR IN ('2020/06/29','2020/06/30')) ;
    END  IF;
    
  


  ---------当天是否有休假  无休假 更新正常出勤 抛出旷工小时数 -20160809-
  SELECT COUNT(*)
    INTO VAR_COUNT
    FROM AR_DETAIL_TEMP A, AR_ITEM B
   WHERE A.PERSON_ID = IN_PERSON_ID
     AND A.AR_DATE_STR = IN_AR_DATE_STR
     AND A.ITEM_NO = B.ITEM_NO
     AND B.ITEM_GROUP_CODE IN ('1431')
     AND A.ITEM_NO <> '141462';

  IF VAR_COUNT = 0 THEN
    SELECT COUNT(*), SUM(QUANTITY), max(a.unit)
      INTO VAR_COUNT, VAR_QUANTITY, VAR_UNIT --20160809
      FROM AR_DETAIL_TEMP A
     WHERE A.PERSON_ID = IN_PERSON_ID
       AND A.AR_DATE_STR = IN_AR_DATE_STR
       AND A.ITEM_NO = VAR_FINAL_ITEM_ABSENT;
    IF VAR_COUNT > 0 THEN
      ---   DBMS_OUTPUT.PUT_LINE(' 旷工小时数： ' ||TO_CHAR(VAR_QUANTITY) );

      UPDATE AR_DETAIL_TEMP P
         SET P.QUANTITY =
             (P.QUANTITY - VAR_QUANTITY)
       WHERE P.PERSON_ID = IN_PERSON_ID
         AND P.AR_DATE_STR = IN_AR_DATE_STR
         AND P.ITEM_NO = VAR_FINAL_ITEM_NORMAL; --正常出勤
    END IF;
  END IF;
 -- insert into  AR_DETAIL_TEMP_TEMP  select * from ar_detail_temp;
  /*根据考勤项目的最小单位，数量值格式化*/
  UPDATE AR_DETAIL_TEMP AR_DETAIL
     SET AR_DETAIL.QUANTITY = NVL((SELECT CEIL(DECODE(AR_ITEM_PARAM.UNIT, 'DAY', AR_DETAIL.QUANTITY / 8 / 60, --TRUNC
                                                      'HOUR', AR_DETAIL.QUANTITY / 60,
                                                      'MINUTE', AR_DETAIL.QUANTITY) -- 非加班项目四舍五入，加班项目取整
                                               / AR_ITEM_PARAM.UNIT_VALUE ) *  AR_ITEM_PARAM.UNIT_VALUE
                                    FROM AR_ITEM_PARAM, AR_ITEM
                                   WHERE AR_DETAIL.ITEM_NO =
                                         AR_ITEM_PARAM.ITEM_NO
                                     AND AR_ITEM.ITEM_NO =
                                         AR_ITEM_PARAM.ITEM_NO
                                     AND AR_ITEM_PARAM.UNIT_VALUE IS NOT NULL
                                     AND AR_ITEM_PARAM.UNIT_VALUE <> 0
                                     AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID
                                     AND AR_ITEM_PARAM.GROUP_NO =
                                         (SELECT DECODE(COUNT(1),
                                                        1,
                                                        VAR_GROUPNO,
                                                        'constant')
                                            FROM AR_ITEM_PARAM AIP
                                           WHERE AIP.ITEM_NO =
                                                 AR_DETAIL.ITEM_NO
                                             AND AIP.GROUP_NO = VAR_GROUPNO
                                             AND AIP.CPNY_ID = VAR_CPNY_ID)

                                  ),
                                  AR_DETAIL.QUANTITY)
   WHERE AR_DETAIL.PERSON_ID = IN_PERSON_ID
     AND AR_DETAIL.AR_DATE_STR = IN_AR_DATE_STR
     AND AR_DETAIL.ITEM_NO IN ('141441','141442');
     
  UPDATE AR_DETAIL_TEMP AR_DETAIL
     SET AR_DETAIL.QUANTITY = NVL((SELECT TRUNC(DECODE(AR_ITEM_PARAM.UNIT, 'DAY', AR_DETAIL.QUANTITY / 8 / 60, 
                                                      'HOUR', AR_DETAIL.QUANTITY / 60,
                                                      'MINUTE', AR_DETAIL.QUANTITY) -- 非加班项目四舍五入，加班项目取整
                                               / AR_ITEM_PARAM.UNIT_VALUE +
                                               DECODE(AR_ITEM.ITEM_GROUP_CODE, '1433', 0, 0.5)) *
                                         AR_ITEM_PARAM.UNIT_VALUE
                                    FROM AR_ITEM_PARAM, AR_ITEM
                                   WHERE AR_DETAIL.ITEM_NO =
                                         AR_ITEM_PARAM.ITEM_NO
                                     AND AR_ITEM.ITEM_NO =
                                         AR_ITEM_PARAM.ITEM_NO
                                     AND AR_ITEM_PARAM.UNIT_VALUE IS NOT NULL
                                     AND AR_ITEM_PARAM.UNIT_VALUE <> 0
                                     AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID
                                     AND AR_ITEM_PARAM.GROUP_NO =
                                         (SELECT DECODE(COUNT(1),
                                                        1,
                                                        VAR_GROUPNO,
                                                        'constant')
                                            FROM AR_ITEM_PARAM AIP
                                           WHERE AIP.ITEM_NO =
                                                 AR_DETAIL.ITEM_NO
                                             AND AIP.GROUP_NO = VAR_GROUPNO
                                             AND AIP.CPNY_ID = VAR_CPNY_ID)

                                  ),
                                  AR_DETAIL.QUANTITY)
   WHERE AR_DETAIL.PERSON_ID = IN_PERSON_ID
     AND AR_DETAIL.AR_DATE_STR = IN_AR_DATE_STR
     AND AR_DETAIL.ITEM_NO NOT IN ('141441','141442');

  /*清除小于考勤项目的最小值参数的记录*/
  UPDATE AR_DETAIL_TEMP AR_DETAIL
     SET AR_DETAIL.QUANTITY = 0
   WHERE AR_DETAIL.QUANTITY <
         (SELECT AR_ITEM_PARAM.MIN_VALUE
            FROM AR_ITEM_PARAM
           WHERE AR_DETAIL.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
             AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID
             AND AR_ITEM_PARAM.GROUP_NO =
                 (SELECT DECODE(COUNT(1), 1, VAR_GROUPNO, 'constant')
                    FROM AR_ITEM_PARAM AIP
                   WHERE AIP.ITEM_NO = AR_DETAIL.ITEM_NO
                     AND AIP.GROUP_NO = VAR_GROUPNO
                     AND AIP.CPNY_ID = VAR_CPNY_ID)

          )
     AND AR_DATE_STR = IN_AR_DATE_STR
     AND PERSON_ID = IN_PERSON_ID;
     
UPDATE AR_DETAIL_TEMP
       SET QUANTITY = QUANTITY - 4
     WHERE ITEM_NO = VAR_FINAL_ITEM_NORMAL
       AND QUANTITY >= 4
       AND EXISTS (SELECT * FROM AR_DETAIL_TEMP A  WHERE A.QUANTITY >= 210 
                       AND A.ITEM_NO IN (VAR_FINAL_ITEM_TARDINESS, VAR_FINAL_ITEM_TRUANCY)
                       AND A.PERSON_ID = IN_PERSON_ID
                       AND A.AR_DATE_STR = IN_AR_DATE_STR);
 /*                      
  UPDATE AR_DETAIL_TEMP
       SET ITEM_NO  = VAR_FINAL_ITEM_ABSENT,
           QUANTITY = 0.5,
           UNIT    = 'DAY'
     WHERE QUANTITY >= 210 
       AND ITEM_NO IN (VAR_FINAL_ITEM_TARDINESS, VAR_FINAL_ITEM_TRUANCY)
     AND PERSON_ID = IN_PERSON_ID
     AND AR_DATE_STR = IN_AR_DATE_STR;*/
     
  /*删除不需要显示的“0值”记录*/
  DELETE FROM AR_DETAIL_TEMP AR_DETAIL
   WHERE QUANTITY = 0
     AND ITEM_NO IN (VAR_FINAL_ITEM_TARDINESS, VAR_FINAL_ITEM_TRUANCY)
     AND PERSON_ID = IN_PERSON_ID
     AND AR_DATE_STR = IN_AR_DATE_STR;
     
  DELETE FROM AR_DETAIL_TEMP AR_DETAIL
   WHERE ITEM_NO IN (VAR_FINAL_ITEM_TARDINESS, VAR_FINAL_ITEM_TRUANCY)
     AND PERSON_ID = IN_PERSON_ID
     AND AR_DATE_STR = IN_AR_DATE_STR
     AND EXISTS (SELECT 1 FROM AR_DETAIL_TEMP AD WHERE AR_DETAIL.PERSON_ID = AD.PERSON_ID
                   AND AR_DETAIL.AR_DATE_STR = AD.AR_DATE_STR
                   AND TO_CHAR(AD.FROM_TIME, 'YYYY/MM/DD HH24:MI') <= TO_CHAR(AR_DETAIL.FROM_TIME, 'YYYY/MM/DD HH24:MI')
                   AND TO_CHAR(AD.TO_TIME, 'YYYY/MM/DD HH24:MI') >= TO_CHAR(AR_DETAIL.TO_TIME, 'YYYY/MM/DD HH24:MI')
                   AND AD.ITEM_NO IN (select b.item_no from  AR_ITEM B WHERE B.ITEM_GROUP_CODE = '1431' and b.activity = 1));

  /*更新大于考勤项目的最大值参数的记录*/
  UPDATE AR_DETAIL_TEMP AR_DETAIL
     SET AR_DETAIL.QUANTITY =
         (SELECT AR_ITEM_PARAM.MAX_VALUE
            FROM AR_ITEM_PARAM
           WHERE AR_DETAIL.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
             AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID
             AND AR_ITEM_PARAM.GROUP_NO =
                 (SELECT DECODE(COUNT(1), 1, VAR_GROUPNO, 'constant')
                    FROM AR_ITEM_PARAM AIP
                   WHERE AIP.ITEM_NO = AR_DETAIL.ITEM_NO
                     AND AIP.GROUP_NO = VAR_GROUPNO
                     AND AIP.CPNY_ID = VAR_CPNY_ID)

          )
   WHERE AR_DETAIL.QUANTITY >
         (SELECT AR_ITEM_PARAM.MAX_VALUE
            FROM AR_ITEM_PARAM
           WHERE AR_DETAIL.ITEM_NO = AR_ITEM_PARAM.ITEM_NO
             AND AR_ITEM_PARAM.CPNY_ID = VAR_CPNY_ID
             AND AR_ITEM_PARAM.GROUP_NO =
                 (SELECT DECODE(COUNT(1), 1, VAR_GROUPNO, 'constant')
                    FROM AR_ITEM_PARAM AIP
                   WHERE AIP.ITEM_NO = AR_DETAIL.ITEM_NO
                     AND AIP.GROUP_NO = VAR_GROUPNO
                     AND AIP.CPNY_ID = VAR_CPNY_ID)

          )
     AND AR_DETAIL.AR_DATE_STR = IN_AR_DATE_STR
     AND AR_DETAIL.PERSON_ID = IN_PERSON_ID;

 -- insert into  AR_DETAIL_TEMP_TEMP  select * from ar_detail_temp;

  --休息为0的清除
  DELETE FROM AR_DETAIL_TEMP AR_DETAIL
   WHERE QUANTITY = 0
     AND ITEM_NO IN (VAR_FINAL_ITEM_HOLIDAY)
     AND PERSON_ID = IN_PERSON_ID
     AND AR_DATE_STR = IN_AR_DATE_STR;
     
  --删除漏卡如果有休假 
  DELETE FROM AR_DETAIL_TEMP AR
   WHERE AR.ITEM_NO  = VAR_FINAL_ITEM_LOST_CARD
     AND 8 <= (select NVL(SUM(CASE WHEN ARD.UNIT = 'DAY' THEN ARD.QUANTITY*8 
          WHEN ARD.UNIT = 'MINUTE' THEN ARD.QUANTITY/60 ELSE ARD.QUANTITY END),0) 
            from AR_DETAIL_TEMP ARD WHERE ARD.PERSON_ID = IN_PERSON_ID
                       AND ARD.AR_DATE_STR = IN_AR_DATE_STR
                       AND ARD.ITEM_NO IN ('141461','90000286','141464','90000287','90000289','90000292','90000291','141456','141454'))
     AND AR_DATE_STR = IN_AR_DATE_STR;
  ---特殊法人 特殊处理

  --AR_DETAIL_ZHENGCHANGCHUQIN_FMT(VAR_CPNY_ID,IN_PERSON_ID ,IN_AR_DATE_STR,VAR_SHIFTNO ) ;

  --哺乳假一小时处理
  --AR_DETAIL_SPECIAL(VAR_CPNY_ID, IN_PERSON_ID, IN_AR_DATE_STR, VAR_STAT_NO, VAR_PURUJIA_QUANTITY);

  ---实习生 没有班次 在实习生特殊处理时 清空班次
  --AR_DETAIL_SHIXI_JISUAN(VAR_CPNY_ID,IN_PERSON_ID,IN_AR_DATE_STR,VAR_STAT_NO);

  -- 为0的清除
  DELETE FROM AR_DETAIL_TEMP AR_DETAIL
   WHERE QUANTITY <= 0
     AND PERSON_ID = IN_PERSON_ID
     AND AR_DATE_STR = IN_AR_DATE_STR;
     
 DELETE FROM AR_DETAIL_TEMP A
   WHERE A.PERSON_ID = IN_PERSON_ID
     AND A.AR_DATE_STR = IN_AR_DATE_STR
     AND A.FROM_TIME = A.TO_TIME
     and ITEM_NO IN (select B.Item_No from AR_ITEM B where B.ITEM_GROUP_CODE = '1433');

 SELECT COUNT(1) INTO VAR_COUNT1
 FROM AR_DETAIL_TEMP
 WHERE PERSON_ID = IN_PERSON_ID
  AND AR_DATE_STR = IN_AR_DATE_STR;

  IF VAR_COUNT1 >  1 THEN
    DELETE FROM AR_DETAIL_TEMP WHERE PERSON_ID = IN_PERSON_ID AND AR_DATE_STR = IN_AR_DATE_STR AND ITEM_NO = '141440';
  END IF;

  ---------所有法人休息更新时间段为空
  UPDATE AR_DETAIL_TEMP
     SET FROM_TIME = NULL, TO_TIME = NULL
   WHERE PERSON_ID = IN_PERSON_ID
     AND AR_DATE_STR = IN_AR_DATE_STR
     AND ITEM_NO IN ( VAR_FINAL_ITEM_HOLIDAY);
  ---------旷工(不是漏卡情况的时间段为空)  2017/11/11 lipeng
 UPDATE AR_DETAIL_TEMP   --Ha Minh Thuy 2020/08/20
     SET FROM_TIME = NULL, TO_TIME = NULL
   WHERE PERSON_ID = IN_PERSON_ID
     AND AR_DATE_STR = IN_AR_DATE_STR
     AND ITEM_NO IN (VAR_FINAL_ITEM_ABSENT)
     AND FROM_TIME IS NOT NULL
     AND TO_TIME IS NOT NULL;
     
 ----2A, C 班没有210%加班
  DELETE FROM  AR_DETAIL_TEMP AR 
   WHERE AR.PERSON_ID = IN_PERSON_ID
     AND AR.AR_DATE_STR = IN_AR_DATE_STR
     AND AR.ITEM_NO  = VAR_OT_WORKDAY_ITEM_THREE
     AND AR.SHIFT_NO = '90000482'; 
  
  --Cập nhật 200% thành 210% nếu tong ngày hôm đó có 150%   
 UPDATE AR_DETAIL_TEMP A
     SET A.ITEM_NO = VAR_OT_WORKDAY_ITEM_THREE
   WHERE A.ITEM_NO = VAR_OT_WORKDAY_ITEM_TWO
     AND EXISTS (SELECT 1 FROM AR_DETAIL_TEMP B WHERE A.PERSON_ID = B.PERSON_ID 
                                                  AND A.AR_DATE_STR = B.AR_DATE_STR 
                                                  AND B.ITEM_NO = VAR_OT_WORKDAY_ITEM_ONE
                                                  AND B.FROM_TIME < A.FROM_TIME);
                                                  
  --Cập nhật 210% thành 200% nếu tong ngày hôm không có 150%                                                
  UPDATE AR_DETAIL_TEMP A
     SET A.ITEM_NO = VAR_OT_WORKDAY_ITEM_TWO
   WHERE A.ITEM_NO = VAR_OT_WORKDAY_ITEM_THREE
     AND NOT EXISTS (SELECT 1 FROM AR_DETAIL_TEMP B WHERE A.PERSON_ID = B.PERSON_ID 
                                                  AND A.AR_DATE_STR = B.AR_DATE_STR 
                                                  AND B.ITEM_NO = VAR_OT_WORKDAY_ITEM_ONE
                                                  AND B.FROM_TIME < A.FROM_TIME);  
                                                  
 --Tăng ca đêm thì bị trừ đi 30'
 update  AR_DETAIL_TEMP a set QUANTITY = QUANTITY - 0.5
 where a.ITEM_NO IN ('14015981','14016213','90000295','90000296','90000297','90000298','90000299','90000300','90000301')
   and a.PERSON_ID = IN_PERSON_ID
   AND a.AR_DATE_STR = IN_AR_DATE_STR
   and TO_CHAR(a.TO_TIME,'hh24:mi') <= '06:00'
   and QUANTITY >= 4;  
   
--Covid-19
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO =  '217876'
      WHERE P.PERSON_ID=IN_PERSON_ID
       AND P.AR_DATE_STR=IN_AR_DATE_STR
       AND P.ITEM_NO=  '141443'
       AND P.AR_DATE_STR IN ('2020/04/18','2020/04/25','2020/04/27','2020/04/28','2020/04/29','2020/05/16','2020/05/30',
                             '2020/06/13','2020/06/27','2020/07/11','2020/07/25','2020/08/08','2020/08/22',
                             '2020/09/05','2020/09/19','2020/10/03','2020/10/17','2020/10/31')  ; --Covid-19
--Ky su van phai di lam binh thuong       
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO =  '217876'
      WHERE P.PERSON_ID=IN_PERSON_ID
       AND P.AR_DATE_STR=IN_AR_DATE_STR
       AND P.ITEM_NO=  '141443'
       AND VAR_DEPT_NO <> 'D11BV617'
       --AND P.PERSON_ID <> '35451176'
       AND (VAR_POST_FAMILY <> '14015813' OR P.PERSON_ID = '35451611')
       AND P.AR_DATE_STR IN ('2020/06/05','2020/06/12','2020/06/19','2020/06/26','2020/07/03','2020/07/10','2020/07/17','2020/07/24','2020/07/31',
                            '2020/08/07','2020/08/14','2020/08/21','2020/08/28')  ; --Covid-19
       
--COvid-19 2021 Start    

UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '141439'
      WHERE P.PERSON_ID = IN_PERSON_ID
       AND P.ITEM_NO IN ('141443', '14015448')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND EXISTS (
          SELECT 1 FROM AR_TYPE_ATTENDANCE A
               WHERE  P.AR_DATE_STR BETWEEN A.START_DATE AND A.END_DATE
                 AND P.PERSON_ID = A.PERSON_ID
                 AND A.TYPE_ATTENDANCE = '14015979'
        );
        
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '9300'
      WHERE P.PERSON_ID = IN_PERSON_ID
       AND P.ITEM_NO IN ('141443', '14015448')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND EXISTS (
          SELECT 1 FROM AR_TYPE_ATTENDANCE A
               WHERE  P.AR_DATE_STR BETWEEN A.START_DATE AND A.END_DATE
                 AND P.PERSON_ID = A.PERSON_ID
                 AND A.TYPE_ATTENDANCE = '14015955'
        );
        
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '217876'
      WHERE P.PERSON_ID = IN_PERSON_ID
       AND P.ITEM_NO IN ('141443', '14015448')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND EXISTS (
          SELECT 1 FROM AR_TYPE_ATTENDANCE A
               WHERE  P.AR_DATE_STR BETWEEN A.START_DATE AND A.END_DATE
                 AND P.PERSON_ID = A.PERSON_ID
                 AND A.TYPE_ATTENDANCE = '14015954'
        );
        
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '141456', P.QUANTITY = 1, P.UNIT = 'DAY'
      WHERE P.PERSON_ID = IN_PERSON_ID
       AND P.ITEM_NO IN ('141443', '14015448')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND EXISTS (
          SELECT 1 FROM AR_TYPE_ATTENDANCE A
               WHERE  P.AR_DATE_STR BETWEEN A.START_DATE AND A.END_DATE
                 AND P.PERSON_ID = A.PERSON_ID
                 AND A.TYPE_ATTENDANCE = '26'
        );
        
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '141456', P.QUANTITY = 1, P.UNIT = 'DAY'
      WHERE P.PERSON_ID = IN_PERSON_ID
       AND P.ITEM_NO  = '141440'
       AND P.DATE_TYPE_REAL = 90000425
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND EXISTS (
          SELECT 1 FROM AR_TYPE_ATTENDANCE A
               WHERE  P.AR_DATE_STR BETWEEN A.START_DATE AND A.END_DATE
                 AND P.PERSON_ID = A.PERSON_ID
                 AND A.TYPE_ATTENDANCE = '26'
        );
        
DELETE  AR_DETAIL_TEMP P WHERE P.PERSON_ID = IN_PERSON_ID
       AND P.ITEM_NO IN ('141441','141442')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND EXISTS (
          SELECT 1 FROM AR_TYPE_ATTENDANCE A
               WHERE  P.AR_DATE_STR BETWEEN A.START_DATE AND A.END_DATE
                 AND P.PERSON_ID = A.PERSON_ID
                 AND A.TYPE_ATTENDANCE IN ('26','14015980')
        );
        
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '141454'
      WHERE P.PERSON_ID = IN_PERSON_ID
       AND P.ITEM_NO IN ('141443', '14015448')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND EXISTS (
          SELECT 1 FROM AR_TYPE_ATTENDANCE A
               WHERE  P.AR_DATE_STR BETWEEN A.START_DATE AND A.END_DATE
                 AND P.PERSON_ID = A.PERSON_ID
                 AND A.TYPE_ATTENDANCE = '18135'
        );
        
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '14013790'
      WHERE P.PERSON_ID = IN_PERSON_ID
       AND P.ITEM_NO IN ('141443', '14015448','141439')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND EXISTS (
          SELECT 1 FROM AR_TYPE_ATTENDANCE A
               WHERE  P.AR_DATE_STR BETWEEN A.START_DATE AND A.END_DATE
                 AND P.PERSON_ID = A.PERSON_ID
                 AND A.TYPE_ATTENDANCE = '14015980'
        );
   
--Nghỉ huởng 75% luong     
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '90000598'
      WHERE P.PERSON_ID = IN_PERSON_ID
       AND P.ITEM_NO IN ('141443', '14015448')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND EXISTS (
          SELECT 1 FROM AR_TYPE_ATTENDANCE A
               WHERE  P.AR_DATE_STR BETWEEN A.START_DATE AND A.END_DATE
                 AND P.PERSON_ID = A.PERSON_ID
                 AND A.TYPE_ATTENDANCE = '90000597'
        );

--2023/02/17
UPDATE  AR_DETAIL_TEMP P SET P.QUANTITY =  0.5
      WHERE P.PERSON_ID = IN_PERSON_ID
       AND P.ITEM_NO=  '141456'
       AND P.SHIFT_NO = '90000837'
       AND P.QUANTITY = '1'
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.FROM_TIME >= TO_DATE(IN_AR_DATE_STR || ' 12:00:00','YYYY.MM.DD HH24:MI:SS')
       AND P.TO_TIME   >= TO_DATE(IN_AR_DATE_STR || ' 18:30:00','YYYY.MM.DD HH24:MI:SS');
       
               
UPDATE  AR_DETAIL_TEMP P SET P.QUANTITY =  3
      WHERE P.PERSON_ID = '35449981'
       AND P.ITEM_NO=  '141439'
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR = '2021/08/05'  ;   

UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '9300', P.QUANTITY =  1,  P.UNIT =  'HOUR'
      WHERE P.PERSON_ID = '35449981'
       AND P.ITEM_NO IN ('141441','141442')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR = '2021/08/05'  ; 
       
UPDATE  AR_DETAIL_TEMP P SET P.QUANTITY =  6
      WHERE P.PERSON_ID = '35451456'
       AND P.ITEM_NO=  '141439'
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR = '2021/08/06'  ;   

UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '9300', P.QUANTITY =  2,  P.UNIT =  'HOUR'
      WHERE P.PERSON_ID = '35451456'
       AND P.ITEM_NO IN ('141441','141442')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR = '2021/08/06'  ; 
       
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '90000598', P.QUANTITY =  2.5,  P.UNIT =  'HOUR'
      WHERE P.PERSON_ID = '35452285'
       AND P.ITEM_NO IN ('141441','141442')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR = '2022/03/23'  ; 
       
UPDATE  AR_DETAIL_TEMP P SET P.QUANTITY =  5.5
      WHERE P.PERSON_ID = '35452285'
       AND P.ITEM_NO =  '141439'
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR = '2022/03/23'  ;
       
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '90000598', P.QUANTITY =  1
      WHERE P.PERSON_ID = '35452285'
       AND P.ITEM_NO =  '141443'
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR IN ('2022/03/15','2022/03/16','2022/03/17','2022/03/18')  ;
       
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '90000598', P.QUANTITY =  1
      WHERE P.PERSON_ID = '35451807'
       AND P.ITEM_NO =  '141443'
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR = '2022/03/17'  ;
       
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '90000598', P.QUANTITY =  1.5,  P.UNIT =  'HOUR'
      WHERE P.PERSON_ID = '35451807'
       AND P.ITEM_NO IN ('141441','141442')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR = '2022/03/18'  ;
       
UPDATE  AR_DETAIL_TEMP P SET P.QUANTITY =  6.5
      WHERE P.PERSON_ID = '35451807'
       AND P.ITEM_NO =  '141439'
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR = '2022/03/18'  ;
       
UPDATE  AR_DETAIL_TEMP P SET P.ITEM_NO = '9300', P.QUANTITY =  1.5,  P.UNIT =  'HOUR'
      WHERE P.PERSON_ID = '35450305'
       AND P.ITEM_NO IN ('141441','141442')
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR = '2022/03/23'  ;
       
UPDATE  AR_DETAIL_TEMP P SET P.QUANTITY =  6.5
      WHERE P.PERSON_ID = '35450305'
       AND P.ITEM_NO =  '141439'
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.AR_DATE_STR = '2022/03/23'  ; 
--COvid-19 2021 End       
       
       

DELETE FROM  AR_DETAIL_TEMP P  WHERE   P.ITEM_NO = '141439'
AND P.PERSON_ID IN (SELECT PERSON_ID FROM HR_EMPLOYEE WHERE EMPID IN ('45200026','45190113','45180040','45190291','45190052','45200025'))
       AND P.AR_DATE_STR = '2020/08/21'  ;

DELETE FROM  AR_DETAIL_TEMP P  WHERE   P.ITEM_NO IN ('141442','141439')
AND P.PERSON_ID = '35452285'
       AND P.AR_DATE_STR = '2022/03/15'  ;
       
DELETE FROM  AR_DETAIL_TEMP P  WHERE   P.ITEM_NO IN ('141442','141439')
AND P.PERSON_ID = '35451807'
       AND P.AR_DATE_STR = '2022/03/17'  ;
       
DELETE FROM  AR_DETAIL_TEMP P  WHERE P.QUANTITY IS NULL ;

DELETE FROM AR_DETAIL_TEMP
 WHERE (VAR_REAL_OUTTIME IS NULL OR VAR_REAL_INTIME IS NULL)
   AND PERSON_ID = IN_PERSON_ID
         AND AR_DATE_STR = IN_AR_DATE_STR
         and ITEM_NO IN (select B.Item_No
                           from AR_ITEM B
                          where B.ITEM_GROUP_CODE = '1433');

--DELETE FROM  AR_DETAIL_TEMP P  WHERE P.QUANTITY =  5.5 AND P.AR_DATE_STR >= '2022/08/22' AND PERSON_ID = '35449870'  ;

--QUANG20250514
-- CA NIGHTSHIFT MÀ CÓ CẢ TĂNG CA THƯỜNG VÀ TĂNG CA CUỐI TUẦN CÙNG 1 NGÀY THÌ SẼ XÓA TĂNG CA CUỐI TUẦN 
IF VAR_SHIFTNO = '90000765' THEN
  SELECT COUNT(1) INTO VAR_TEMP_COUNT1 FROM AR_DETAIL_TEMP A
  WHERE A.PERSON_ID = IN_PERSON_ID AND A.AR_DATE_STR = IN_AR_DATE_STR
  AND  a.item_no = '90000295'
  and exists ( select 1 from AR_DETAIL_TEMP b where  b.ar_date_str = a.ar_date_str
  and a.person_id = b.person_id and a.from_time = b.from_time
  and b.item_no in ('90000298'));
  IF VAR_TEMP_COUNT1 >= 1 THEN 
    DELETE FROM AR_DETAIL_TEMP WHERE PERSON_ID = IN_PERSON_ID AND AR_DATE_STR = IN_AR_DATE_STR AND ITEM_NO IN ('90000298','90000299');
  END IF;
END IF;             
 DELETE  AR_DETAIL_TEMP P 
      WHERE P.ITEM_NO = '141442'
       AND P.AR_DATE_STR = '2023/12/29' --2021/12/31
       AND to_char(p.from_time, 'HH24:MI') > '14:00';
       
UPDATE AR_DETAIL_TEMP a SET a.QUANTITY =  8
 WHERE A.ITEM_NO = '141439'
   AND a.QUANTITY >= 4
   AND A.UNIT = 'HOUR'  
       and A.AR_DATE_STR = '2023/12/29'
       AND EXISTS (SELECT 1 FROM AR_DETAIL_TEMP B 
                          WHERE B.PERSON_ID = A.PERSON_ID 
                            AND B.AR_DATE_STR = A.AR_DATE_STR
                            AND B.QUANTITY = 0.5
                            AND B.ITEM_NO = '141443');
                            
 DELETE FROM AR_DETAIL_TEMP B 
  WHERE B.QUANTITY = 0.5
    AND B.ITEM_NO = '141443'
    AND B.AR_DATE_STR = '2023/12/29';
       
 --Ca ngày veeflucs 16:30 thì không bị tính về sớm
 DELETE  AR_DETAIL_TEMP P 
      WHERE P.ITEM_NO = '141442'
       AND P.AR_DATE_STR = '2025/11/22' 
       AND to_char(p.from_time, 'HH24:MI') >= '16:30';
             
UPDATE AR_DETAIL_TEMP a SET a.ITEM_NO = '141442', a.QUANTITY =  1.5, 
       a.from_time = TO_DATE(IN_AR_DATE_STR || ' 13:00:00', 'YYYY/MM/DD HH24:MI:SS'), 
       a.to_time = TO_DATE(IN_AR_DATE_STR || ' 14:30:00', 'YYYY/MM/DD HH24:MI:SS')
       WHERE A.ITEM_NO = '141439'
             and to_char(a.from_time, 'HH24:MI') = '14:30'
             and A.Person_Id = '35449870'
             and A.AR_DATE_STR = '2022/08/22';
--Block khi mà tăng ca không quá 7:28 đối với ca 2A             
UPDATE AR_DETAIL_TEMP A
     SET A.QUANTITY = (CASE WHEN TO_CHAR(A.TO_TIME,'HH24:MI') < '06:58' THEN 0.47
                            WHEN TO_CHAR(A.TO_TIME,'HH24:MI') < '07:28' THEN 0.97 END)
   WHERE A.PERSON_ID = IN_PERSON_ID
     AND A.AR_DATE_STR = IN_AR_DATE_STR
     AND TO_CHAR(A.FROM_TIME,'HH24:MI') = '06:00'
     AND TO_CHAR(A.TO_TIME,'HH24:MI') < '07:28'
     AND A.SHIFT_NO = '90000766'
     AND TO_CHAR(A.FROM_TIME,'YYYY/MM/DD') = TO_CHAR(A.TO_TIME,'YYYY/MM/DD')
     AND A.ITEM_NO IN (select B.Item_No
                   from AR_ITEM B
                  where B.ITEM_GROUP_CODE = '1433');

--QUANG20250514                  
--CẬP NHẬT LẠI THỜI GIAN BẮT ĐẦU VÀ THỜI LƯỢNG TĂNG CA 200% ĐỐI VỚI TRƯỜNG HỢP XIN TĂNG CA TỪ 19:45       
UPDATE AR_DETAIL_TEMP A
     SET A.QUANTITY = 1, 
       a.from_time = TO_DATE(TO_CHAR(A.TO_TIME,'YYYY/MM/DD') || ' 05:00:00', 'YYYY/MM/DD HH24:MI:SS')
   WHERE A.PERSON_ID = IN_PERSON_ID
     AND A.AR_DATE_STR = IN_AR_DATE_STR
     AND TO_CHAR(A.FROM_TIME,'HH24:MI') = '21:00'
     AND TO_CHAR(A.TO_TIME,'HH24:MI') = '06:00'
     AND A.SHIFT_NO = '90000766'
     AND A.ITEM_NO IN ('90000296');                        

-- TANG CA NIGHSHIFT TINH 0.75                 
UPDATE  AR_DETAIL_TEMP P SET P.QUANTITY = 0.75
      WHERE P.PERSON_ID = IN_PERSON_ID
       AND P.AR_DATE_STR = IN_AR_DATE_STR
       AND P.shift_no = '90000765' 
       AND P.item_no = '90000295'
       AND P.quantity = '0.5'
       AND P.TO_TIME >= TO_DATE(IN_AR_DATE_STR || ' 06:45:00', 'YYYY/MM/DD HH24:MI:SS')+1
       AND P.TO_TIME < TO_DATE(IN_AR_DATE_STR || ' 07:00:00', 'YYYY/MM/DD HH24:MI:SS')+1; 
       
    INSERT INTO AR_DETAIL_TEMP
          (NO,
           PERSON_ID,
           ITEM_NO,
           FROM_TIME,
           TO_TIME,
           SHIFT_NO,
           AR_DATE_STR,
           AR_MONTH_STR,
           QUANTITY,
           LOCK_YN,
           DATE_TYPE,
           DATE_TYPE_REAL,
           CREATE_DATE,
           UNIT,
           ITEM_TYPE)
          SELECT AR_DETAIL_TEMP_SEQ.NEXTVAL,
                 A.PERSON_ID,
                 VAR_OT_WORKDAY_ITEM_ONE, --Tăng ca chủ nhật 2S3G 130%
                 VAR_SHIFTFROMTIME,
                 VAR_SHIFTTOTIME, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 A.SHIFT_NO,
                 A.AR_DATE_STR,
                 A.AR_MONTH_STR,
                 1, --VAR_SHIFTTOTIME  SHIFTNORMAL_ROW.SHIFT_END
                 'N',
                 A.DATE_TYPE,
                 A.DATE_TYPE_REAL,
                 SYSDATE,
                 A.UNIT,
                 A.ITEM_TYPE
            FROM AR_DETAIL_TEMP A
           WHERE A.ITEM_NO = VAR_FINAL_ITEM_NORMAL
             and A.Person_Id = '35451132'
             and A.AR_DATE_STR = IN_AR_DATE_STR
             AND  IN_AR_DATE_STR IN ('2025/10/27','2025/10/28','2025/10/29','2025/10/30','2025/10/24','2025/10/21','2025/10/22','2025/10/23','2025/10/20') ;                 
----- 2018/08/31 添加30分钟加班  2018/01/11 hms HAE 要求 30分钟 
/* UPDATE AR_DETAIL_TEMP TEMP
SET TEMP.QUANTITY = (CASE WHEN TO_CHAR(TEMP.TO_TIME, 'MI:SS') = '30:00' THEN TEMP.QUANTITY + 0.5 
                          WHEN TO_CHAR(TEMP.TO_TIME, 'MI:SS') = '00:00' AND TEMP.QUANTITY > 2 THEN TEMP.QUANTITY - 0.5 ELSE TEMP.QUANTITY END)
WHERE TEMP.ITEM_NO IN ('90000295','14015981', '90000298', '90000300')
AND (SELECT HR.POST_FAMILY FROM HR_EMPLOYEE HR WHERE HR.PERSON_ID = TEMP.PERSON_ID) <> '14015815'
AND TO_DATE(IN_AR_DATE_STR || ' 17:00:00', 'YYYY/MM/DD HH24:MI:SS') >= TEMP.FROM_TIME
AND TO_DATE(IN_AR_DATE_STR || ' 17:30:00','YYYY.MM.DD HH24:MI:SS') <= TEMP.TO_TIME; */


  --END IF;*/
  

     -------------------------------------------------------------------------------------------------

  /*汇总临时表数据插入日考勤明晰表*/
  EXECUTE IMMEDIATE 'INSERT INTO AR_DETAIL_' || VAR_CPNY_ID ||
                    ' (PK_NO, PERSON_ID, ITEM_NO, FROM_TIME, TO_TIME, SHIFT_NO, AR_DATE_STR,  AR_MONTH_STR, QUANTITY, LOCK_YN,' ||
                    ' DATE_TYPE, DATE_TYPE_REAL, UNIT, CREATE_DATE,POST_GRADE_NO,DEPT_NO,STATUS_CODE, STATUS_NAME, POST_FAMILY, POSITION_NO ,GROUP_ID) ' ||
                    ' SELECT AR_DETAIL_SEQ.NEXTVAL, PERSON_ID, ITEM_NO, FROM_TIME, TO_TIME, SHIFT_NO, ' ||
                    ' AR_DATE_STR, AR_MONTH_STR, QUANTITY, ''N'', DATE_TYPE, DATE_TYPE_REAL, NVL(UNIT,''HOUR''), CREATE_DATE,''' ||
                    VAR_POST_GRADE_NO || ''', ''' || VAR_DEPT_NO || ''',''' ||
                    VAR_STATUS_CODE || ''',''' || VAR_STATUS_NAME || ''',''' ||
                    VAR_POST_FAMILY || ''',''' || VAR_POSITION_NO || ''',''' ||
                    VAR_SHIFT_GROUP ||
                    ''' FROM AR_DETAIL_TEMP WHERE  PERSON_ID = :IN_PERSON_ID '
    USING IN_PERSON_ID;

  COMMIT;
  /***************************************汇总临时表中信息结束********************************/
  OUT_STR := '员工 ' || IN_PERSON_ID || ' 在 ' || IN_AR_DATE_STR || ' 日考勤计算成功';
  EXECUTE IMMEDIATE 'alter session set cursor_sharing = exact';
END;
/
