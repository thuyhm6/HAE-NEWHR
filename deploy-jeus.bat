@echo off
:: KHONG dung "chcp 65001": voi code page UTF-8, cmd co the dung doc file .bat sau khi chay npm/node
:: (file nay chi co ky tu ASCII nen khong can UTF-8)
setlocal EnableDelayedExpansion

:: ====================================================
::   HR-11 Build & Deploy Script
::   Ho tro: Tomcat 9.x va JEUS 7.0
::   Spring Boot 2.7.18 / JDK 11 / javax.* namespace
::
::   Cach dung:
::     deploy-jeus.bat               -> Chi build, khong deploy
::     deploy-jeus.bat tomcat        -> Build + deploy len Tomcat 9.x
::     deploy-jeus.bat jeus          -> Build + deploy len JEUS 7.0
:: ====================================================



:: ====================================================
::   [CAU HINH] - SUA CAC GIA TRI NAY TRUOC KHI DUNG
:: ====================================================

:: --- JDK 11 (pom.xml compile target Java 8, build/chay bang JDK 11) ---
set JAVA_HOME_JDK11=C:\Program Files\Java\jdk-11.0.30

:: --- Database ---
set DB_URL=jdbc:oracle:thin:@//10.44.7.18:1521/HAEHR
set DB_USERNAME=HAE_HR
set DB_PASSWORD=`1qaz2wsx
set PHOTO_UPLOAD_PATH=D:/JEUS7.0/resource/HAE_VHR/resources/photo/HAE
set SESSION_COOKIE_SECURE=false

:: --- Tomcat 9.x (KHONG dung Tomcat 10+ vi Spring Boot 2.7.x dung javax.* namespace) ---
set TOMCAT_HOME=C:\apache-tomcat-9.0.98
set TOMCAT_APP_NAME=ROOT
:: Port HTTP cua Tomcat - script tu sua <Connector port="..." protocol="HTTP/1.1"> trong conf\server.xml
set TOMCAT_HTTP_PORT=8086
:: Heap JVM (MB). Export Excel lon ton RAM, server that nen 2048 / 4096
set TOMCAT_JVM_MS=1024
set TOMCAT_JVM_MX=2048
:: URL goc cua he thong (dung trong link gui mail) - doi thanh IP/ten mien server that
set SERVER_IP=http://localhost:%TOMCAT_HTTP_PORT%
:: JVM option bo sung (cach nhau bang dau cach) - giong HVV-VHR
::   user.language/country=en/US: giu Locale mac dinh co dinh (anh huong i18n/dinh dang)
::   https.protocols=TLSv1.2   : ket noi SOAP Cleverse
::   sun.stdout/stderr.encoding=UTF-8: System.out / printStackTrace ra console cung UTF-8 (tranh loi font tieng Viet)
set EXTRA_JAVA_OPTS=-Dsun.jnu.encoding=UTF-8 -Dsun.stdout.encoding=UTF-8 -Dsun.stderr.encoding=UTF-8-Duser.language=en -Duser.country=US -Dhttps.protocols=TLSv1.2 -Dspring.devtools.restart.enabled=false -Dspring.devtools.livereload.enabled=false -Djava.awt.headless=true

:: --- Cleverse (SOAP dong bo nghi phep) ---
:: Dev : https://epdev.cleverse.kr/soap/org/neoHrWs
:: Prod: https://ep.cleverse.hanwha.com/soap/org/neoHrWs
set CLEVERSE_ENDPOINT=https://epdev.cleverse.kr/soap/org/neoHrWs
:: true = dung TLS12SocketFactory (TLSv1.2 + bo qua kiem tra chung chi, fix loi PKIX)
set CLEVERSE_TRUST_ALL=true
:: Dong bo trang thai phe duyet tu Cleverse (SendEmailScheduler)
::   true chi khi server da duoc Cleverse whitelist (IP/systemId HAE_VHR), neu chua se nhan loi 401
set APPROVAL_SYNC_ENABLED=true
:: Lich dong bo (cron Spring 6 truong): 10 phut/lan
set APPROVAL_SYNC_CRON=0 0/10 * * * *
:: Gui don sang hop phe duyet Cleverse: 1 = gui that, 0 = khong gui
::   MAY DEV/TEST PHAI DAT 0 de khong gui don that sang Cleverse PRODUCTION
set CLEVERSE_APPROVAL_SEND_FLAG=1
set CLEVERSE_APPROVAL_ENDPOINT=https://ep.cleverse.hanwha.com/soap/approval/axis/services/ApprovalService
set CLEVERSE_ORG_ENDPOINT=https://ep.cleverse.hanwha.com/soap/org/neoOrgWs?wsdl
:: Job gui lai don con SEND_EMAIL_FLAG=0 (luc luu don mat ket noi Cleverse): 30 phut/lan, don trong 7 ngay gan day
set APPROVAL_RESEND_ENABLED=true
set APPROVAL_RESEND_DAYS=7
:: API test gui cham cong len Cleverse tren man hinh tra cuu cong - production de false
set CLEVERSE_TEST_API_ENABLED=false
:: Gui email qua MailService Cleverse (email bao bao ve khi dong bo...): 1 = gui, 0 = khong gui
set MAIL_SEND_FLAG=1
set WEBSERVICE_URL=https://ep.cleverse.hanwha.com/soap/mail/axis/services/MailService
:: LUU Y: application.properties da mac dinh BAT tat ca cac co tren (sync/resend/send-flag/mail),
::        nen JEUS van dong bo duoc ke ca khi chua khai bao JVM Option. Muon TAT thi dat ro =false / =0.

:: --- Frontend Angular ---
:: 1 = chay "npm ci" + "npm run build" trong frontend\ truoc khi build Maven (can Node.js 22+ tren may build)
:: 0 = bo qua, dung ban build Angular co san trong src\main\webapp\WEB-INF\classes\static\ng
set BUILD_FRONTEND=1

:: --- JEUS 7.0 ---
set JEUS_HOME=D:\JEUS7.0
set JEUS_APP_NAME=HAE_VHR
set JEUS_CONTEXT_PATH=/HAE_VHR
set JEUS_SERVER_HOST=localhost
set JEUS_ADMIN_PORT=9736
set JEUS_SERVER_NAME=server1

:: ====================================================
::   [NOI DUNG SCRIPT] - KHONG SUA TU DAY TRO XUONG
:: ====================================================

set PROJECT_DIR=%~dp0
set MVN=%PROJECT_DIR%mvnw.cmd
set WAR_FILE=%PROJECT_DIR%target\HR-11.war
set EXPLODED_WAR=%PROJECT_DIR%target\exploded-war
set DEPLOY_MODE=%~1
if "%DEPLOY_MODE%"=="" set DEPLOY_MODE=build

echo.
echo  ================================================
echo    HR-11 Build ^& Deploy  [%DEPLOY_MODE%]
echo    Spring Boot 2.7.18 / JDK 11
echo  ================================================
echo.

:: Kiem tra tham so hop le
if /i "%DEPLOY_MODE%"=="build"  goto :CHECK_JDK
if /i "%DEPLOY_MODE%"=="tomcat" goto :CHECK_JDK
if /i "%DEPLOY_MODE%"=="jeus"   goto :CHECK_JDK

echo  [LOI] Tham so khong hop le: "%~1"
echo.
echo  Cach dung:
echo    deploy-jeus.bat               -^> Chi build
echo    deploy-jeus.bat tomcat        -^> Build + deploy len Tomcat 9.x
echo    deploy-jeus.bat jeus          -^> Build + deploy len JEUS 7.0
echo.
pause
exit /b 1


:: ====================================================
::   BUOC 1: Kiem tra JDK 11
:: ====================================================
:CHECK_JDK
echo  [1/3] Kiem tra JDK 11...
if not exist "%JAVA_HOME_JDK11%\bin\java.exe" (
    echo.
    echo  [LOI] Khong tim thay JDK 11 tai:
    echo        %JAVA_HOME_JDK11%
    echo.
    echo  Sua bien JAVA_HOME_JDK11 trong phan [CAU HINH] cua file nay.
    pause
    exit /b 1
)
set JAVA_HOME=%JAVA_HOME_JDK11%
set PATH=%JAVA_HOME%\bin;%PATH%
for /f "tokens=*" %%v in ('java -version 2^>^&1') do (
    echo        %%v
    goto :JDK_DONE
)
:JDK_DONE
echo  [OK] JDK 11 san sang.
echo.


:: ====================================================
::   BUOC 2: Don dep WEB-INF/lib cu truoc khi build
::   (tranh conflict jar tu cac lan build truoc)
:: ====================================================
:CLEAN_LIB
echo  [2/3] Don dep WEB-INF/lib cu...
set LIB_DIR=%PROJECT_DIR%src\main\webapp\WEB-INF\lib
if exist "%LIB_DIR%\" (
    del /f /q "%LIB_DIR%\*.jar" >nul 2>&1
    echo  [OK] Da xoa jar cu trong: %LIB_DIR%
) else (
    mkdir "%LIB_DIR%"
    echo  [OK] Tao moi: %LIB_DIR%
)
echo.


:: ====================================================
::   BUOC 2b: Build Angular (output: src\main\webapp\WEB-INF\classes\static\ng)
::   Thu muc output nam trong .gitignore -> source lay tu git KHONG co san giao dien,
::   phai build o day thi Maven moi dong goi vao WAR.
:: ====================================================
:BUILD_FE
set NG_INDEX=%PROJECT_DIR%src\main\webapp\WEB-INF\classes\static\ng\index.html
if not "%BUILD_FRONTEND%"=="1" goto :CHECK_FE

:: mvn clean PHAI chay TRUOC build Angular: pom.xml dat outputDirectory = src\main\webapp\WEB-INF\classes,
:: nen "mvn clean" xoa ca thu muc static\ng. Buoc 3 chi chay "package" (khong clean) de giu giao dien.
echo  [2b] Maven clean (xoa target va WEB-INF\classes cu)...
call "%MVN%" -q clean
if errorlevel 1 (
    echo.
    echo  [LOI] mvn clean THAT BAI - co chuong trinh dang giu file trong WEB-INF\classes.
    echo        Dong: Tomcat/JEUS dang chay tu thu muc nay, "npm start"/"npm run watch",
    echo        cua so Explorer dang mo thu muc static, IDE dang chay app... roi chay lai.
    pause
    exit /b 1
)
echo  [2b] Build Angular (npm ci + npm run build)...
where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo  [LOI] Khong tim thay npm. Cai Node.js 22+ hoac dat BUILD_FRONTEND=0
    echo        va copy san thu muc static\ng da build tu may khac.
    pause
    exit /b 1
)
:: Tat cac cau hoi tuong tac cua Angular CLI (analytics, autocompletion) - neu hoi, script se treo cho tra loi
set NG_CLI_ANALYTICS=false
set CI=true
pushd "%PROJECT_DIR%frontend"
if not exist node_modules\ (
    cmd /c "npm ci < nul"
    if errorlevel 1 (
        popd
        echo  [LOI] npm ci THAT BAI.
        pause
        exit /b 1
    )
)
:: Chay trong cmd /c rieng (khong dung call): npm.cmd/node co the lam cmd cha mat dong lenh tiep theo
:: "< nul": khong cho npm/ng cho nhap ban phim (neu co cau hoi se tu bo qua thay vi treo)
echo        Dang build, mat khoang 1-3 phut - vui long doi den dong "Output location"...
cmd /c "npm run build < nul"
if errorlevel 1 (
    popd
    echo  [LOI] Build Angular THAT BAI. Xem log loi o tren.
    pause
    exit /b 1
)
popd
echo  [OK] npm run build xong.

:CHECK_FE
if not exist "%NG_INDEX%" (
    echo  [LOI] Khong co giao dien Angular: %NG_INDEX%
    echo        Dat BUILD_FRONTEND=1 hoac chay "npm run build" trong frontend\ truoc.
    pause
    exit /b 1
)
echo  [OK] Angular da build: %NG_INDEX%
echo.


:: ====================================================
::   BUOC 3: Maven Build
:: ====================================================
:BUILD
:: KHONG dung "clean" o day: se xoa ban build Angular trong WEB-INF\classes\static\ng (da clean o buoc 2b)
:: Khi BUILD_FRONTEND=0 cung khong clean de giu static\ng copy san.
echo  [3/3] Dang build (mvn package -DskipTests)...
echo.
if exist "%PROJECT_DIR%target\" rmdir /s /q "%PROJECT_DIR%target"
call "%MVN%" package -DskipTests
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo  [LOI] Maven build THAT BAI. Xem log loi o tren.
    pause
    exit /b 1
)
echo.
if not exist "%EXPLODED_WAR%\WEB-INF\classes\static\ng\index.html" (
    echo  [LOI] Exploded WAR thieu giao dien Angular: WEB-INF\classes\static\ng\index.html
    pause
    exit /b 1
)
echo  [OK] Build thanh cong!
echo        WAR     : %WAR_FILE%
echo        Exploded: %EXPLODED_WAR%
echo.

if /i "%DEPLOY_MODE%"=="build"  goto :BUILD_ONLY_DONE
if /i "%DEPLOY_MODE%"=="tomcat" goto :DEPLOY_TOMCAT
if /i "%DEPLOY_MODE%"=="jeus"   goto :DEPLOY_JEUS


:: ====================================================
::   DEPLOY: TOMCAT 9.x (dung exploded-war)
::   LUU Y: Phai dung Tomcat 9.x, KHONG dung Tomcat 10+
::   Spring Boot 2.7.x dung javax.* namespace (Servlet 4.0)
::   Tomcat 10+ da chuyen sang jakarta.* (khong tuong thich)
:: ====================================================
:DEPLOY_TOMCAT
echo  [DEPLOY] Deploy len Tomcat 9.x (exploded-war)...
echo.

:: Kiem tra thu muc Tomcat
if not exist "%TOMCAT_HOME%" (
    echo  [LOI] Khong tim thay Tomcat tai: %TOMCAT_HOME%
    echo        Sua bien TOMCAT_HOME trong phan [CAU HINH] cua file nay.
    pause
    exit /b 1
)

:: Chan Tomcat 10+ (jakarta.*) - ung dung dung javax.* nen chi chay tren Tomcat 9.x
findstr /C:"Apache Tomcat Version 9." "%TOMCAT_HOME%\RELEASE-NOTES" >nul 2>&1
if errorlevel 1 (
    echo  [LOI] %TOMCAT_HOME% khong phai Tomcat 9.x.
    echo        Tomcat 10+ dung jakarta.* - KHONG tuong thich Spring Boot 2.7 ^(javax.*^).
    echo        Cai Tomcat 9.0.x va sua bien TOMCAT_HOME.
    pause
    exit /b 1
)

:: Kiem tra exploded-war
if not exist "%EXPLODED_WAR%\WEB-INF" (
    echo  [LOI] Khong tim thay exploded-war: %EXPLODED_WAR%
    echo        WEB-INF khong ton tai - kiem tra lai ket qua build.
    pause
    exit /b 1
)

:: Ghi setenv.bat cho Tomcat (bien moi truong) - GHI DE moi lan deploy, KHONG sua tay file nay
:: JAVA_HOME dat trong setenv.bat de chay tay startup.bat van dung JDK 11
echo  -- Ghi bien moi truong vao setenv.bat...
(
    echo @echo off
    echo rem File nay duoc sinh tu dong boi deploy-jeus.bat - sua cau hinh trong deploy-jeus.bat
    echo set "JAVA_HOME=%JAVA_HOME_JDK11%"
    echo set "DB_URL=%DB_URL%"
    echo set "DB_USERNAME=%DB_USERNAME%"
    echo set "DB_PASSWORD=%DB_PASSWORD%"
    echo set "PHOTO_UPLOAD_PATH=%PHOTO_UPLOAD_PATH%"
    echo set "SESSION_COOKIE_SECURE=%SESSION_COOKIE_SECURE%"
    echo set "SERVER_IP=%SERVER_IP%"
    echo set "CLEVERSE_ENDPOINT=%CLEVERSE_ENDPOINT%"
    echo set "CLEVERSE_TRUST_ALL=%CLEVERSE_TRUST_ALL%"
    echo set "APPROVAL_SYNC_ENABLED=%APPROVAL_SYNC_ENABLED%"
    echo set "APPROVAL_SYNC_CRON=%APPROVAL_SYNC_CRON%"
    echo set "CLEVERSE_APPROVAL_SEND_FLAG=%CLEVERSE_APPROVAL_SEND_FLAG%"
    echo set "CLEVERSE_APPROVAL_ENDPOINT=%CLEVERSE_APPROVAL_ENDPOINT%"
    echo set "CLEVERSE_ORG_ENDPOINT=%CLEVERSE_ORG_ENDPOINT%"
    echo set "APPROVAL_RESEND_ENABLED=%APPROVAL_RESEND_ENABLED%"
    echo set "APPROVAL_RESEND_DAYS=%APPROVAL_RESEND_DAYS%"
    echo set "CLEVERSE_TEST_API_ENABLED=%CLEVERSE_TEST_API_ENABLED%"
    echo set "MAIL_SEND_FLAG=%MAIL_SEND_FLAG%"
    echo set "WEBSERVICE_URL=%WEBSERVICE_URL%"
    echo set "JAVA_OPTS=-Xms%TOMCAT_JVM_MS%m -Xmx%TOMCAT_JVM_MX%m -Dfile.encoding=UTF-8 -Duser.timezone=Asia/Ho_Chi_Minh %EXTRA_JAVA_OPTS%"
    echo set "JAVA_OPTS=%%JAVA_OPTS%% --add-opens java.base/java.lang=ALL-UNNAMED --add-opens java.base/java.util=ALL-UNNAMED"
) > "%TOMCAT_HOME%\bin\setenv.bat"
echo  [OK] Ghi xong: %TOMCAT_HOME%\bin\setenv.bat

:: Loi font tieng Viet tren console Tomcat: log ghi UTF-8 nhung cua so console mac dinh code page 437/850.
:: startup.bat mo cua so moi bang: start "Tomcat" ... => cua so nay KHONG ke thua chcp cua cmd hien tai,
:: ma doc cau hinh theo tieu de trong HKCU\Console\Tomcat. Dat CodePage=65001 (UTF-8) + font Consolas.
:: (Ap dung cho user Windows dang chay script nay - user nay cung phai la user chay startup.bat)
reg add "HKCU\Console\Tomcat" /v CodePage /t REG_DWORD /d 65001 /f >nul 2>&1
reg add "HKCU\Console\Tomcat" /v FaceName /t REG_SZ /d "Consolas" /f >nul 2>&1
reg add "HKCU\Console\Tomcat" /v FontFamily /t REG_DWORD /d 54 /f >nul 2>&1
echo  [OK] Console "Tomcat" dung code page UTF-8 (65001) + font Consolas
echo.

:: Dung Tomcat neu dang chay
echo  -- Dang dung Tomcat (neu dang chay)...
call "%TOMCAT_HOME%\bin\shutdown.bat" >nul 2>&1
timeout /t 4 /nobreak >nul
echo  [OK] Da gui lenh shutdown.
echo.

:: Doi port HTTP trong conf\server.xml (backup server.xml.bak o lan dau)
:: Regex dung dau . thay cho dau nhay kep va bo dau < de cmd khong hieu nham la redirect
echo  -- Cau hinh port HTTP %TOMCAT_HTTP_PORT% trong server.xml...
if not exist "%TOMCAT_HOME%\conf\server.xml.bak" copy /y "%TOMCAT_HOME%\conf\server.xml" "%TOMCAT_HOME%\conf\server.xml.bak" >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "$f='%TOMCAT_HOME%\conf\server.xml'; $c=[IO.File]::ReadAllText($f); $n=[regex]::Replace($c,'(Connector\s+port=.)\d+(.\s+protocol=.HTTP/1\.1.)','${1}%TOMCAT_HTTP_PORT%${2}'); if ($n -ne $c) { [IO.File]::WriteAllText($f,$n); Write-Host '  [OK] Da doi port HTTP thanh %TOMCAT_HTTP_PORT%' } elseif ($c -match 'Connector\s+port=.%TOMCAT_HTTP_PORT%.\s+protocol=.HTTP/1\.1') { Write-Host '  [OK] Port HTTP da la %TOMCAT_HTTP_PORT%' } else { Write-Host '  [CANH BAO] Khong tim thay HTTP Connector - sua tay port trong conf\server.xml' }"
echo.

:: Xoa ban deploy cu
echo  -- Xoa ban deploy cu...
if exist "%TOMCAT_HOME%\webapps\%TOMCAT_APP_NAME%\" (
    rmdir /s /q "%TOMCAT_HOME%\webapps\%TOMCAT_APP_NAME%"
    echo        Xoa OK: webapps\%TOMCAT_APP_NAME%\
)
if exist "%TOMCAT_HOME%\webapps\%TOMCAT_APP_NAME%.war" (
    del /f /q "%TOMCAT_HOME%\webapps\%TOMCAT_APP_NAME%.war"
    echo        Xoa OK: webapps\%TOMCAT_APP_NAME%.war
)
echo  [OK] Da xoa ban cu.
echo.

:: Copy exploded-war vao webapps/ROOT/ (hoac ten app)
echo  -- Dang copy exploded-war vao webapps\%TOMCAT_APP_NAME%\...
robocopy "%EXPLODED_WAR%" "%TOMCAT_HOME%\webapps\%TOMCAT_APP_NAME%" /E /IS /IT /NFL /NDL /NJH /NJS
if %ERRORLEVEL% GEQ 8 (
    echo.
    echo  [LOI] Robocopy that bai! ERRORLEVEL=%ERRORLEVEL%
    pause
    exit /b 1
)
echo  [OK] Copy thanh cong: %TOMCAT_HOME%\webapps\%TOMCAT_APP_NAME%\
echo.

:: Khoi dong Tomcat
echo  -- Khoi dong Tomcat...
start "" "%TOMCAT_HOME%\bin\startup.bat"
echo.
echo  ================================================
echo    DEPLOY TOMCAT 9.x THANH CONG!
echo  ================================================
echo.
echo    URL truy cap : http://localhost:%TOMCAT_HTTP_PORT%/
echo.
echo    Theo doi log ung dung (PowerShell):
echo      Get-Content "%TOMCAT_HOME%\logs\hr-application.log" -Wait -Tail 50
echo    Log Tomcat: %TOMCAT_HOME%\logs\catalina.YYYY-MM-DD.log
echo.
echo    Doi den khi thay dong:
echo      "Started Hr11Application in X.XXX seconds"
echo  ================================================
echo.
pause
exit /b 0


:: ====================================================
::   DEPLOY: JEUS 7.0 (dung exploded-war)
::   LUU Y: JEUS 7.0 ho tro Servlet 3.1 (javax.*)
::   Tuong thich voi Spring Boot 2.7.x
:: ====================================================
:DEPLOY_JEUS
echo  [DEPLOY] Deploy len JEUS 7.0...
echo.

:: Kiem tra thu muc JEUS
if not exist "%JEUS_HOME%" (
    echo  [LOI] Khong tim thay JEUS tai: %JEUS_HOME%
    echo        Sua bien JEUS_HOME trong phan [CAU HINH] cua file nay.
    pause
    exit /b 1
)

:: Kiem tra exploded-war
if not exist "%EXPLODED_WAR%\WEB-INF" (
    echo  [LOI] Khong tim thay exploded-war: %EXPLODED_WAR%
    echo        WEB-INF khong ton tai trong thu muc exploded-war.
    pause
    exit /b 1
)

set JEUS_DEPLOY_TARGET=%JEUS_HOME%\resource\%JEUS_APP_NAME%

:: Tao thu muc deploy neu chua co
if not exist "%JEUS_DEPLOY_TARGET%" (
    mkdir "%JEUS_DEPLOY_TARGET%"
    echo  [OK] Tao moi: %JEUS_DEPLOY_TARGET%
)

:: Copy exploded-war vao JEUS deploy dir
echo  -- Dang copy exploded-war vao: %JEUS_DEPLOY_TARGET%
robocopy "%EXPLODED_WAR%" "%JEUS_DEPLOY_TARGET%" /E /IS /IT /NFL /NDL /NJH /NJS
if %ERRORLEVEL% GEQ 8 (
    echo.
    echo  [LOI] Robocopy that bai! ERRORLEVEL=%ERRORLEVEL%
    pause
    exit /b 1
)
echo  [OK] Copy thanh cong: %JEUS_DEPLOY_TARGET%
echo.

echo  ================================================
echo    DEPLOY JEUS 7.0 - BUOC TIEP THEO (MANUAL)
echo  ================================================
echo.
echo  [A] Them JVM Options vao JEUS 7.0:
echo.
echo      Mo WebAdmin: http://%JEUS_SERVER_HOST%:%JEUS_ADMIN_PORT%/webadmin
echo      -^> Servers -^> %JEUS_SERVER_NAME% -^> JVM Config -^> JVM Option
echo.
echo      Them cac dong sau:
echo        -DDB_URL=%DB_URL%
echo        -DDB_USERNAME=%DB_USERNAME%
echo        -DDB_PASSWORD=%DB_PASSWORD%
echo        -DPHOTO_UPLOAD_PATH=%PHOTO_UPLOAD_PATH%
echo        -DSESSION_COOKIE_SECURE=%SESSION_COOKIE_SECURE%
echo        -DCLEVERSE_ENDPOINT=%CLEVERSE_ENDPOINT%
echo        -DCLEVERSE_TRUST_ALL=%CLEVERSE_TRUST_ALL%
echo        -DAPPROVAL_SYNC_ENABLED=%APPROVAL_SYNC_ENABLED%
echo        "-DAPPROVAL_SYNC_CRON=%APPROVAL_SYNC_CRON%"
echo        -DCLEVERSE_APPROVAL_SEND_FLAG=%CLEVERSE_APPROVAL_SEND_FLAG%
echo        -DCLEVERSE_APPROVAL_ENDPOINT=%CLEVERSE_APPROVAL_ENDPOINT%
echo        -DCLEVERSE_ORG_ENDPOINT=%CLEVERSE_ORG_ENDPOINT%
echo        -DAPPROVAL_RESEND_ENABLED=%APPROVAL_RESEND_ENABLED%
echo        -DAPPROVAL_RESEND_DAYS=%APPROVAL_RESEND_DAYS%
echo        -DCLEVERSE_TEST_API_ENABLED=%CLEVERSE_TEST_API_ENABLED%
echo        -DMAIL_SEND_FLAG=%MAIL_SEND_FLAG%
echo        -DWEBSERVICE_URL=%WEBSERVICE_URL%
echo        -Dfile.encoding=UTF-8
echo        -Duser.timezone=Asia/Ho_Chi_Minh
echo        %EXTRA_JAVA_OPTS%
echo        --add-opens java.base/java.lang=ALL-UNNAMED
echo        --add-opens java.base/java.util=ALL-UNNAMED
echo.
echo  [B] Dang ky ung dung (LAN DAU trien khai):
echo.
echo      Tren JEUS 7.0 WebAdmin:
echo        App Name    : %JEUS_APP_NAME%
echo        Deploy Path : %JEUS_DEPLOY_TARGET%
echo        Context Root: %JEUS_CONTEXT_PATH%
echo        Target      : %JEUS_SERVER_NAME%
echo.
echo      Hoac qua jeusadmin CLI (JEUS 7.0):
echo        deploy -id %JEUS_APP_NAME% -path "%JEUS_DEPLOY_TARGET%" -contextpath %JEUS_CONTEXT_PATH%
echo.
echo  [C] Da dang ky roi (REDEPLOY):
echo.
echo      Qua jeusadmin CLI:
echo        redeploy -id %JEUS_APP_NAME%
echo.
echo      Hoac WebAdmin: Applications -^> %JEUS_APP_NAME% -^> Redeploy
echo.
echo  [D] URL truy cap:
echo        http://%JEUS_SERVER_HOST%:PORT%JEUS_CONTEXT_PATH%
echo        (Kiem tra port HTTP trong JEUS WebAdmin -^> Servers -^> Listeners)
echo  ================================================
echo.
pause
exit /b 0


:: ====================================================
:BUILD_ONLY_DONE
echo  ================================================
echo    BUILD THANH CONG - Khong deploy
echo  ================================================
echo.
echo    Exploded WAR (dung cho ca Tomcat 9.x va JEUS 7.0):
echo      %EXPLODED_WAR%
echo.
echo    WAR file:
echo      %WAR_FILE%
echo.
echo    De deploy:
echo      deploy-jeus.bat tomcat   -^> Deploy len Tomcat 9.x
echo      deploy-jeus.bat jeus     -^> Deploy len JEUS 7.0
echo  ================================================
echo.
pause
exit /b 0
