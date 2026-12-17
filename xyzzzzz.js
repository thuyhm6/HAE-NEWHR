build dụ án để đưa vào JEUS 7
deploy-jeus.bat
mã màu: #f4731f

destroy: true,
columnDefs: [
	{ "width": "2%", "targets": 0 },
],

CONVERTTOUNSIGN(UPPER(t2.LOCAL_NAME)) LIKE '%' || CONVERTTOUNSIGN(UPPER(#{localName})) || '%'

<select class="form-select" id="arItemItemGroupCode" name="itemGroupCode"
	data-parent-code="1429" data-default-text="-- Chọn mã nhóm --">
</select>
Nhóm nhân viên - POST_FAMILY (dữ liệu lấy lấy thông qua data-parent-code="14015812")
Trạng thái làm việc - EMP_OFFICE (dữ liệu lấy lấy thông qua data-parent-code="15118" không có data-default-text)
Học vị - vrl_edu_deg_ (dữ liệu lấy lấy thông qua data-parent-code="13769")
Quan hệ - vrl_f_type_ (dữ liệu lấy lấy thông qua data-parent-code="950")
Giới tính - vrl_f_gen_ (dữ liệu lấy lấy thông qua data-parent-code="13768")

vrl_postFamily là Nhóm nhân viên -POST_FAMILY (dữ liệu lấy lấy thông qua data-parent-code="14015812" không có data-default-text). khi chọn value của Nhóm nhân viên thì đồng thời load lại cấp bậc - vrl_postGradeNo với data-parent-code chính là value vừa chọn của Nhóm nhân viên

<input type="text" class="form-control js-daterangepicker" data-drp-format="YYYY-MM-DD">

sử dụng processingModal.html để hiển thị khi đang xử lý, tham khảo cách sử dụng ở viewPiciOtAffirmLBatchList.html


url: '/ar/attendanceSettings/api/shift',
url: '/sys/api/code/list?parentCodeNo=400223',

sử dụng onclick="openEmployeeSearchPopup()"> như của educationSearch.html để tìm nhân viên. $('#esm_empOffice').val('15119'); để truyền giá trị tìm kiếm mặc định

sử dụng cách tìm kiếm Họ tên / Mã NV như của viewPaInputItemData.html để tìm nhân viên.

sử dụng vppoOpenEmpSearch như của viewPaPayObj.html để tìm 1 nhân viên.

sử dụng veas_deptSearch như của viewEvsAffirmorSetup.html để lấy ra cây phòng ban để làm điều kiện tìm kiếm phòng ban.

sử dụng vpid_deptSearch như của viewPaInputItemData.html để lấy ra cây phòng ban để làm điều kiện tìm kiếm phòng ban.

phần vrl_deptNo lựa chọn phòng ban, tham khảo veas_deptSearch của viewEvsAffirmorSetup.html để lấy ra cây phòng ban để làm điều kiện tìm kiếm phòng ban (chỉ được phép chọn 1 phòng ban). khi hiện ra thì hiện Tên phòng ban, khi chọn xong thì lưu giá trị vào trường DEPTNO. vrl_costCenter cũng làm tương tự nhưng lưu giá trị vào trường COST_CENTER. khi chọn được phòng ban thì vrl_costCenter cũng được tuwej động chọn đúng mã đó.

bạn là người hiểu rất rõ về dự án này. căn cứ vào file viewNOContractInfo.html - ký kết hợp đồng,  hãy tạo cho tôi một file viewContractInfoForSearch.html - Tra cứu hợp đồng, dữ liệu lấy ra là tất cả các hợp đồng trong bảng HR_CONTRACT

Tạo cho tôi 1 file viewResumeList.html - Tổng hợp thay đổi nằm trong module org, dữ liệu lấy ra là tất cả các lần có thay đổi liên quan đến bộ phận. Dữ liệu này được lưu trong bảng org_resume_info với các trường tham khảo từ hình ảnh. Có đầy đủ chức năng tìm kiếm, thêm mới, sửa, xóa, phân trang, xuất excel. lưu ý trường SEQ khi tạo mới là tự động tăng với giá trị ORG_RESUME_INFO_SEQ.NEXTVAL, trường NO là duy nhất trong bảng org_resume_info, được tạo nên dựa trên ngày hiện tại với định dạng YYYYMMDDXXXX (XXXX là số thứ tự tăng dần)

Tạo cho tôi một file viewResumeProcess.html - Quy trình thay đổi nằm trong module org, với giao diện tham khảo từ hình ảnh. ở mục "Tên phiên bản" là tên của phiên bản thay đổi, chính là dữ liệu từ cột RESUME_NAME trong bảng org_resume_info

@viewResumeProcess.html#L21-23, khi người dùng tick vào Sao chép tổ chức cũ, Tự động tạo ra quyết định, Tạo ra nội dung thay đổi ,Hình thành tổ chức mới và bấm nút "Thực hiện" thì sẽ gọi đến một procedure PKG_RESUME_PROCESS.PR_PROCESS_EXECUTE(
						#RESUME_NO:VARCHAR#,
						#adminID:VARCHAR#,
						#adminIP:VARCHAR#,
						#cpnyId:VARCHAR#,
						#type:VARCHAR#,
						#message,jdbcType=VARCHAR,mode=OUT#). việc tick vào và bấm nút "Thực hiện" thì sẽ gọi đến procedure trên phải thực hiện theo thứ tự: Sao chép tổ chức cũ -> Tự động tạo ra quyết định -> Tạo ra nội dung thay đổi -> Hình thành tổ chức mới. giá trị tham số type tương ứng như sau: Sao chép tổ chức cũ - copyOrg, Tự động tạo ra quyết định - scfl, Tạo ra nội dung thay đổi - sczz, Hình thành tổ chức mới - qdzz


Tạo cho tôi một file viewComposeOrg.html - Thiết lập tổ chức nằm trong module org, với giao diện tham khảo từ hình ảnh. phần danh sách các tổ chức bên trái là dữ liệu lấy từ bảng ORG_INFO, phần bên phải là dữ liệu lấy từ bảng ORG_EMPLOYEE. với các trường của bảng ORG_INFO và ORG_EMPLOYEE tham khảo từ hình ảnh


Giống như viewSSTOtApplyInfo.html. hãy tạo cho tôi file viewSSTOtApplyInfoTx.html - Xin tăng ca vượt nằm trong module ess/infoApply. tất cả chức năng đều giống hệt như viewSSTOtApplyInfo.html. chỉ khác là với viewSSTOtApplyInfo thì tác động vào bảng ess_apply_ot, còn viewSSTOtApplyInfoTx thì tác động vào bảng ess_apply_ot_over, và otTypeNo = '310' thay vì 31 như của viewSSTOtApplyInfo. bảng ess_apply_ot_over có các trường giống hệt các trường của ess_apply_ot.

Giống như viewPOtApplyInfoList.html. hãy tạo cho tôi file viewPiciOtAffirmPBatchList.html - Chi tiết xin tăng ca vượt nằm trong module ess/infoApply. tất cả chức năng đều giống hệt như viewSSTOtApplyInfo.html. chỉ khác là với viewPOtApplyInfoList thì tác động vào bảng ess_apply_ot, còn viewPiciOtAffirmPBatchList thì tác động vào bảng ess_apply_ot_over, và otTypeNo = '310' thay vì 31 như của viewSSTOtApplyInfo. bảng ess_apply_ot_over có các trường giống hệt các trường của ess_apply_ot.


Giống như viewApplyOtLBatchByAnyApproverList.html. hãy tạo cho tôi file viewApplyOTBatchInfoHAE.html - Xin tăng ca vượt nằm trong module ess/infoApply. tất cả chức năng đều giống hệt như viewApplyOtLBatchByAnyApproverList.html. chỉ khác là với viewApplyOtLBatchByAnyApproverList thì tác động vào bảng ess_apply_ot, còn viewApplyOTBatchInfoHAE thì tác động vào bảng ess_apply_ot_over, và otTypeNo = '310' thay vì 31 như của viewSSTOtApplyInfo. bảng ess_apply_ot_over có các trường giống hệt các trường của ess_apply_ot.



Giống như viewCoordApplyOtInfoList.html. hãy tạo cho tôi file viewApplyOTBatchInfoHAEList.html - Chi tiết xin tăng ca vượt nằm trong module ess/infoApply. tất cả chức năng đều giống hệt như viewCoordApplyOtInfoList.html. chỉ khác là với viewCoordApplyOtInfoList thì tác động vào bảng AR_DETAIL_HAE, còn viewApplyOTBatchInfoHAEList thì tác động vào bảng AR_DETAIL_HAE_ot.

căn cứ vào viewDeptPersonalInfoManageList.html. hãy tạo cho tôi 1 file viewPersonalInfoEss.html - Hồ sơ nhân viên năm trong module /ess/viewDept/. Giao diện tham khảo hình ảnh. Dữ liệu lấy từ các bảng HR_EMPLOYEE, HR_PERSONAL_INFO, HR_EDUCATION, hr_emergency_address, hr_address_matters, hr_family, ...

Giống như viewPersonalInfoEss.html. hãy tạo cho tôi 1 file viewPersonalInfo.html - Hồ sơ nhân viên nằm trong module /hrm/empinfo/

Thêm cho tôi các điểu kiện sau trước khi bấm Xin phép:
1. Nếu người dùng chọn Loại nghỉ phép là Nghỉ phụ nữ - value = 141474 thì Thời lượng phải nhỏ hơn 3 tiếng (180 phút)
2. Nếu chọn Loại nghỉ phép là Nghỉ phép năm - value = 26 thì Thời lượng phải nhỏ hơn Số ngày còn lại - vacRemain, và thời lượng phải là bội số của nửa ngày (0.5 ngày, 1 ngày, 1,5 ngày, ...)
3. Thời lượng - sa_duration luôn phỉa lớn hơn 0
4. Chỉ phụ nữ (SEXCODE ở bảng hr_personal_info là 1325) thì mới được phép chọn Loại nghỉ phép là Nghỉ phụ nữ - value = 141474, và Nghỉ thai sản - value = 27


Tương tự những điều kiện này hãy áp dụng cho 2 giao diện viewApplyAttBatchByAnyApproverList và viewApplyAttManagentByAnyApproverList, đây là 2 giao diện dành cho người quản lý, xin nghỉ phép cho nhân viên của mình

Ở giao diện viewSSTOtApplyInfo này hãy Thêm cho tôi các điểu kiện sau trước khi bấm Xin phép:
1. Bắt buộc phải điền Lý do
2. Người xin tăng ca, nếu nhóm nhân viên - Post_Family = 14015813 hoặc 14015814, thì thời lượng tăng ca phải trên 1 tiếng (60 phút), nếu nhóm nhân viên - Post_Family = 14015815, thì thời lượng tăng ca phải trên 0.5 tiếng (30 phút)
3. Hình thức tăng ca nếu là Ngày thường (soa_dateTypeCode = 32) thì thời lượng không được quá 3 tiếng (180 phút), nếu không phải ngày thường thì thời lượng không được quá 12 tiếng (720 phút)
4. Nếu thời gian lúc bấm Xin phép mà sau SHIFT_END_TIME (sau khi kết thúc ca làm việc trong ngày) thì line phê duyệt phải thêm Trưởng bộ phận nhân sự ( có Person_id chính là giá trị MANAGER_EMP_ID của bảng hr_department với DEPTNO = 'D11BV602')

Tương tự những điều kiện này hãy áp dụng cho 2 giao diện viewApplyOtManagentByAnyApproverList và viewApplyOtLBatchByAnyApproverList, đây là 2 giao diện dành cho người quản lý, xin tăng ca cho nhân viên của mình

Tương tự những điều kiện này hãy áp dụng cho 2 giao diện viewApplyOTBatchInfoHAEList và viewApplyOTBatchInfoHAE, mặc dù là tăn ca vượt nhưng điều kiện cũng tương tư như tăng ca bình thường.

Ở đây tôi đã có chức năng thêm mới đối tượng đánh giá, nhưng tôi muốn thêm chức năng thêm mới đối tượng đánh giá theo file excel tải lên, cụ thể là khi bấm vào nút Import Excel thì sẽ hiện ra modal để người dùng upload file excel lên, sau khi upload xong thì đọc dữ liệu từ file excel đó và lưu vào bảng evs_object_temp với các trường tham khảo hình ảnh (Tham khảo phương pháp upload file excel của vpidOpenImportModal trong viewPaInputItemData.html). Khi upload từ file excel thì cột A là EMPID, cột B là AFFIRM_ID_1, cột C là AFFIRM_NAME_1, cột D là AFFIRM_ID_2, cột E là AFFIRM_NAME_2 (file excel như hình ảnh). Khi upload xong thì thực hiện việc thêm mới giống với chức năng thêm mới hiện tại, chỉ là chức năng hiện tại thì nhập từng đối tượng từ giao diện, còn chức năng này là upload đối tượng từ file excel.

Thay đổi lại giao diện của viewRegPersonalTarget.html. Objective Confirm chia thành 2 phần "Mục tiêu chiến lược" và "Mục tiêu vận hành", trong đó Mục tiêu chiến lược sẽ lấy ra những mục tiêu có ITEM_TYPE = 1, còn Mục tiêu vận hành sẽ lấy ra những mục tiêu có ITEM_TYPE IS NULL. Phần "Mục tiêu chiến lược" có thể có hoặc không, nhưng tổng số điểm không được vượt quá 40 điểm. và tổng của cả 2 phần không được vượt quá 100 điểm. khi lưu dữ liệu thì vẫn giữ lại logic cũ chỉ là những hạng mục liên quan đến "Mục tiêu chiến lược" thì lưu với ITEM_TYPE = 1 còn những hạng mục liên quan đến "Mục tiêu vận hành" thì lưu với ITEM_TYPE IS NULL, nhưng khi hiển thị ra giao diện thì sẽ hiển thị ra 2 phần riêng biệt.


ở đây Loại tổ chức - deptType đang là code, hãy lấy theo name thông qua get_global_name(code, #{lang}).  ngoài ra chỗ Trưởng phòng thì managerEmpId đang hiển thị là personId, hãy chuyển sang empid thông qua get_empid(managerEmpId)

Tôi muốn thêm chức năng cho phép người dùng ngay từ giao diện login có thể gửi những góp ý, phản hồi về hệ thống, cụ thể là khi người dùng bấm vào nút Góp ý ở giao diện login thì sẽ hiện ra modal để người dùng nhập nội dung góp ý, sau đó bấm Gửi thì sẽ lưu vào bảng SY_FEEDBACK với các trường tham khảo hình ảnh (Khi thêm mới thì trường FEEDBACK_ID căn cứ vào SY_FEEDBACK_SEQ.NEXTVAL). Tiếp theo ở phần <!-- Notification --> của topbar.html, thêm 1 link /sys/viewFeedback - Thông tin góp ý, để khi người quản lý bấm vào đấy, sẽ hiện ra giao diện xem được những thông tin người dùng đã gửi.


bạn là người hiểu rõ về dự án này của tôi. hãy chuyển đổi dự án này từ thymeleaf (Frontend) sang Angular + NG-ZORRO. hãy build/nhúng Angular vào project Spring Boot của dự án. để khi tôi bấm vào Run and Debug thì sẽ tự động sử dụng đến Angular chứ khoogn dùng đến Thymeleaf cũ nữa, và khi đăng nhập thành công thì cũng điều hướng đến dashboard có Angular

Tôi đang trong quá trình chuyển đổi dự án từ thymeleaf (Frontend) sangAngular + NG-ZORRO. Khi đăng nhập tôi thấy dashboard.html vẫn đang sử dụng thymeleaf, tôi muốn khi đăng nhập thành công thì điều hướng đến dashboard có Angular. Hãy build/nhúng Angular vào project Spring Boot của dự án. để khi tôi bấm vào Run and Debug thì sẽ tự động sử dụng đến Angular chứ không dùng đến Thymeleaf cũ nữa.


hãy chuyển giao diện /ess/empinfo/viewEssApplyInfo.html này về dạng Angular + NG-ZORRO dữ liệu hiển thị ra không dùng dataTables nữa mà dùng nz-table (tham khảo manage-emp-position-info). sau khi hoàn thành thì có thể xóa file /ess/empinfo/viewEssApplyInfo.html cũ đi.

hãy chuyển giao diện /ess/viewDept/ManageEmpPositionInfoList.html này về dạng Angular + NG-ZORRO dữ liệu hiển thị ra không dùng dataTables nữa mà dùng nz-table. sau khi hoàn thành thì có thể xóa file /ess/viewDept/ManageEmpPositionInfoList.html cũ đi.


hãy chuyển giao diện /ess/viewDept/viewPersonalInfoEss.html này về dạng Angular + NG-ZORRO. sau khi hoàn thành thì có thể xóa file /ess/viewDept/viewPersonalInfoEss.html cũ đi.

bạn đã loại bỏ mất những thành phần trong topbar.html. hãy đưa những thành phần của topbar.html vào theo dạng Angular + NG-ZORRO. và sau đó có thể xóa topbar.html đi nếu nó khoogn cần thiết nữa.


ở phần menu bên trái nz-sider hãy chuyển thành nền #ee7f47 giúp tôi, chữ sẽ chuyển sang màu trắng đậm để nổi bật lên. Ngoài ra những menu cha ban đầu khi hiển thị hãy căn đều sang bên trái giúp tôi, các menu con sẽ thụt vào để thể hiện rõ sự phân cấp. có thêm icon cho menu cha và menu con.

chỉ show ra menu con của 1 menu cha duy nhất, khi bấm vào menu con của menu cha khác, thì menu con của menu cha kia sẽ bị thu lại, tức là 1 lần chỉ hiển thị danh sách menu con của 1 menu cha

vì giờ đã chuyển sang Angular + NG-ZORRO, vì vậy hãy xóa tất cả những gì liên quan đến thymeleaf đi, bao gồm cả thư việc và cấu hình. chỉ giữ lại những file giao diện html để làm dữ liệu tham khảo để làm giao diện dạng Angular sau này. 
hãy loại bỏ tất cả những gì liên quan đến Thymeleaf khi chạy. chỉ giữ lại những file .html cũ, để tôi chuyển dần sang angular


ở giao diện manage-emp-position-info phần phân trang hãy đưa ra lựa chọn 25, 50, 100, 200, 500. và thêm Tổng số dòng dữ liệu nữa

khi bấm vào menu thì mở các tab mới, không hiển thị tên của tab đó lên ô địa chỉ chỉ trình duyệt, ngoài ra khi bấm chuột phải vào tab, hãy hiện cho tôi các lựa chọn: Đóng tab, Đóng tất cả tab, Đóng tất cả tab bên trái, Đóng tấ cả tab bên phải.

Vẫn xóa topbar.html, khi bấm vào link HR Management System vẫn điều hướng bình thường sang hrm.html. nhưng bây giờ hãy chuyển sang dạng Angular + NG-ZORRO / PrimeNG (Frontend) cho hrm.html, và khi bấm vào link HR Management System thì vẫn điều hướng sang hrm.html nhưng không hiển thị tên của tab đó lên ô địa chỉ chỉ trình duyệt nữa. sau khi chuyển sang Angular + NG-ZORRO cho hrm.html thì có thể xóa hrm.html cũ đi.

hãy chuyển giao diện /login/login.html này về dạng Angular + NG-ZORRO. sau khi hoàn thành thì có thể xóa file /login/login.html cũ đi.

tôi thấy các giao diện đều có  phần search-card, hãy cố định nó, thanh cuộn chỉ cuộn phần dữ liệu hiển thị ra thôi, nếu được hãy cố định luôn cho tôi phần tiêu đề (th) của bảng, chỉ cuộn dữ liệu (td) thôi.
tôi thấy vẫn không được, bạn hãy tham khảo view-pa-pay-schedule của D:\Java\WorkSpace\New_HR\HVV-VHR\frontend-ng\src\app. ở dụ án HVV-VHR làm rất tốt việc này

tương tự như /ess/arConfirm/viewLeaveConfirmList - Xác nhận nghỉ phép, hãy tạo cho tôi giao diện /ess/arConfirm/viewPOtApplyInfoConfirmList - Xác nhận tăng ca. Dữ liệu và sso lượng cần xác nhận lấy từ câu lệnh SQL: SELECT ESS.APPLY_NO,

tương tự như /ess/empinfo/viewQualificationInfo - Thông tin chứng chỉ. hãy tạo cho tôi giao diện /evs/manage/viewEvsResultEmp - Kết quả đánh giá nhân viên, Tham khảo hình ảnh. Dữ liệu và sso lượng cần xác nhận lấy từ câu lệnh SQL: SELECT EVS_YEAR,

tạo mới giao diện /ar/countAttendance/arCountInfoList - Hiện trạng chấm công của nhân viên với dạng Angular + NG-ZORRO  (Frontend). giao diện tham khảo hình ảnh. bên trong giao diện có 2 tab là "Nghỉ phép" và tăng ca, 
Dữ liệu tab Nghỉ phép lấy từ selectSummaryList trong ArPersonalListMapper.xml, hiển thị ra tương tự như ở giao diện ar-personal-list,
Dữ liệu tab Tăng ca lấy từ câu lệnh SQL: SELECT H.EMPID EMPID_ID,
        H.LOCAL_NAME,
.

Thêm cho tôi giao diện /sys/notice/viewPersonalDataConfirmList - Danh sách xác nhận đồng ý xử lý dữ liệu cá nhân, với các cột: STT, Họ và tên, ID, Chức vụ, Team, Part, Cell, Ngày xác nhận, Địa chỉ IP. Dữ liệu lấy từ bảng sy_user và bảng HR_EMPLOYEE. Khi người dùng bấm vào 1 dòng trong danh sách sẽ hiển thị ra cái nội dung giống với Popup bắt buộc xác nhận đồng ý xử lý dữ liệu cá nhân.

Thêm cho tôi giao diện /disc/autoExcel/viewRetrieveSqlMasterList - Quản lý truy vấn SQL tự động xuất excel, với các cột: STT, Tên truy vấn, Mô tả, Ngày tạo, Người tạo. Dữ liệu lấy từ bảng sys_sql_master (với các trường tham khảo hình ảnh, khi thêm mới thì trường SQL_SEQ sẽ tăng lên dựa vào câu lệnh SQL: SELECT case when MAX(to_number(SQL_SEQ))  is null  or MAX(to_number(SQL_SEQ))='' then 1 else  MAX(to_number(SQL_SEQ))+1 end from sys_sql_master ), có đầy đủ chức năng: Thêm, Sửa, Xóa, Tìm kiếm. Mục đích của giao diện này là để người quản lý có thể tạo ra các truy vấn SQL, và khi bấm vào 1 dòng trong danh sách sẽ hiển thị ra giao diện Chi tiết truy vấn SQL tự động xuất excel, nơi người quản lý có thể nhập câu lệnh SQL, và khi bấm Lưu thì sẽ lưu vào bảng sys_sql_master, với các params truyền vào câu lệnh SQL sẽ là các giá trị mà người dùng nhập vào, rồi lưu vào bảng sys_param_by_sql (với các trường tham khảo hình ảnh). Khi người dùng chọn vào 1 dòng trong danh sách và bấm vào nút Xuất excel thì sẽ thực hiện câu lệnh SQL đó và xuất ra file excel. 

Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Tạo mới cho tôi giao diện /pa/workManagement/detailmonthCountInfoLeft - Hệ thống đào tạo với dạng Angular + NG-ZORRO  (Frontend). chức năng giống như /pa/workManagement/detailmonthCountInfoLeft ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này. với modal, khi bấm chuột ra ngoài phạm vi modal thì sẽ đóng modal.

Tương tự Tạo mới cho tôi giao diện /edu/traineducation/courseSubjects, /edu/traineducation/trainBasicInformation, /edu/traineducation/studentEvaluate, /edu/traineducation/teacherEvaluate, /edu/traineducation/trainResult và /edu/traineducation/trainCostManager với dạng Angular + NG-ZORRO  (Frontend). chức năng giống như các giao diện tương ứng ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.



Tương tự Tạo mới cho tôi giao diện /edu/trainfile/trainCalendar, /report/ar/viewTrainReport và /edu/traineducation/trainArchives với dạng Angular + NG-ZORRO  (Frontend). chức năng giống như các giao diện tương ứng ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.

Tương tự Tạo mới cho tôi giao diện /edu/traineducation/courseApply, /edu/traineducation/courseMaker, /edu/traineducation/courseConfirm, /edu/traineducation/makerSituation và /edu/traineducation/makerSituationHUB với dạng Angular + NG-ZORRO  (Frontend). chức năng giống như các giao diện tương ứng ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.

Tương tự Tạo mới cho tôi giao diện /edu/trainfile/personalTrainCalendar và /edu/traineducation/viewRegisterForTraining với dạng Angular + NG-ZORRO  (Frontend). chức năng giống như các giao diện tương ứng ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.


Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /hrm/recruitManage/viewRecruitIndex, /hrm/recruitManage/viewRecruitList, /hrm/recruitManage/viewRecruitBatchList, /hrm/empinfo/viewStartPoint, /hrm/recruitManage/viewExperienceBatchList, /hrm/recruitManage/viewResumeList và /hrm/recruitManage/viewExperienceList  với dạng Angular + NG-ZORRO  (Frontend).                                                                                                    chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.

Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /ess/infoApplyAttendance/viewApplyAttBatchByAnyApproverList, /ess/infoApply/viewApplyOTBatchInfoHAE, /ess/infoApply/viewApplyOtLBatchByAnyApproverList và /ess/infoApplyAttendance/viewAttendanceExForBatchInfoList với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.


Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Tạo mới cho tôi giao diện /ar/attendanceMintenance/viewArCardRecordCompany với dạng Angular + NG-ZORRO  (Frontend). chức năng giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.


Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Tạo mới cho tôi giao diện /pa/workManagement/monthPersonCountInfoList, /pa/paView/viewPaMonthChain, /pa/workManagement/viewVerificationList, /pa/workManagement/detailPersonCountInfo, /pa/workManagement/detailPersonCountInfoLeft, /pa/workManagement/detailItemCountInfo, /pa/workManagement/detailItemDifCountInfo và /pa/workManagement/viewResultConfirmList  với dạng Angular + NG-ZORRO  (Frontend). chức năng giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.


Ở giao diện pa-work-flow - Quy trình tính lương này, khi tick vào Tính lương và bấm thực hiện thì hệ thống sẽ gọi đến package PKG_PA_WORK_FLOW và sau đó gọi đến parocedure PA_MONTH_CAL_P để thực hiện tính lương. nội dung 2 package và procedure tôi đang để trong đường dẫn D:\Java\WorkSpace\New_HR\HAE-VHR\oracle. hiện tại hệ thống đang tính lương theo tháng, tức là lấy dữ liệu từ bảng PA_PARAM_DATA và Pa_Param_Data_Other dựa theo START_MONTH và END_MONTH với định dạng là MMYYYY, giờ tôi muốn chuyển đổi thành START_DATE và END_DATE thì làm thế nào. vì lương nhân viên có nhiều trường hợp giữa tháng thay đổi, nên phải tính theo ngày, không thể tính theo tháng được



Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /hrm/contractInfo/viewNOContractInfo, /hrm/contractInfo/viewExpiredContract, /hrm/contractInfo/viewContractChangeList, /hrm/contractInfo/viewContractInfoForSearch, /hrm/empinfo/viewHAECardInfoList với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.


Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /report/ar/viewArReportsList với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.



Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /ar/attendanceMintenance/viewApplyAttManagentByAnyApproverList, /ar/attendanceMintenance/viewAttendanceManagentForSerchInfoList, /ar/attendanceSettings/viewVacEmpList, /ar/attendanceSettings/viewAttendanceEmpSpecial, /ar/attendanceMintenance/viewArDetailCalculate, /ess/infoApplyAttendance/viewCoordApplyAttendanceInfoList, /ar/attendanceMintenance/viewApplyOtManagentByAnyApproverList, /ar/attendanceMintenance/viewSearchApplyOtInfoList, /ar/attendanceMintenance/viewArCardRecordDay, /ar/attendanceMintenance/viewArCardRecordMeal, /ar/attendanceMintenance/viewArCardRecordCompany, /ar/attendanceMintenance/viewArCardTemporary, /ess/arConfirm/viewAttendanceExConfirm, /ess/arConfirm/viewPOtApplyInfoConfirmList, /ess/arConfirm/viewLeaveConfirmList, /ess/arConfirm/viewSickLeaveProofConfirmList  với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.


Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /ar/attendanceSettings/viewCycleParameter, /ar/attendanceSettings/viewCycle, /ar/attendanceSettings/viewItem, /ar/attendanceSettings/viewItemParamList, /ar/attendanceSettings/viewShift, /ar/attendanceSettings/viewItemParameter, /ar/attendanceSettings/viewStatutoryHolidays, /ar/attendanceSettings/viewCompanyCalendar, /ar/attendanceSettings/viewSummaryParamItem, /ar/attendanceSettings/viewSummaryItem, /ar/attendanceSettings/viewSummaryFormula, /ar/attendanceSettings/viewAttendanceKeeper, /ar/attendanceSettings/viewDepartManagerList  với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.

hãy tạo cho tôi giao diện /hrm/empinfo/employeeSearch dựa vào giao diện và chức năng của giao diện /ess/viewDept/ManageCountInfoList. làm cho giống với /ess/viewDept/ManageCountInfoList. để người phụ trách HR có thể xem được toàn công ty, và lưu ý Nếu ngày nghỉ việc của nhân viên là ngày hôm nay, thì thống kê vào hôm nay sẽ không có nhân viên đó. Và kiểm tra cho tôi tất cả những giao diện có thông kê nhân viên thì áp dụng điều kiện này



Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /org/orgManage/viewResumeList, /org/orgManage/viewResumeProcess,  /org/orgManage/viewComposeOrg, /org/orgManage/viewDeptManagerCheck, /org/orgManage/viewOrgExperirnceInsideList, /org/orgManage/viewOrgPreExperirnceInsideList, /org/orgManage/viewEmpChangeInfoList, /org/orgManage/viewOrgChangeInfoList, /org/orgManage/viewCommonOrgTreeInfo, /org/orgManage/viewCurrentOrgInfo, /org/orgManage/viewOrgInfo, /org/orgManage/viewHistoryOrgInfo và /org/orgManage/viewCommonOrgTreeInfo với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này, lưu ý chức năng cần được làm giống, còn giao diện có thể thay đổi một chút cho thân thiện hơn thì tốt.

Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /ess/infoApplyAttendance/viewAttendancePersonalInfoList, /ess/infoApply/viewPersonOtApplyInfoList, /ess/infoApplyAttendance/viewSSTApplyAttendance, /ess/infoApply/viewPiciOtAffirmPBatchList, /ess/infoApplyAttendance/viewApplyAttendanceInfoList, /ess/infoApplyAttendance/viewSSTApplyBussiness, /ess/infoApply/viewSSTOtApplyInfo, /ess/infoApply/viewPOtApplyInfoList, /ess/infoApply/viewSSTOtApplyInfoTx, /ess/infoApply/viewShowCwaAbnormalApply, /ess/infoApply/viewSSTOtApplyInfoList, /ess/infoApply/viewAbnormalApplyByAnyApprover, /ess/infoApplyLeave/viewApplyLeaveInfoList, /ess/viewDept/viewArPersonalSelfList, /ess/viewDept/viewOtApplyPersonalSelfList, /ess/workgroup/viewWorkGroupExperList, /ess/workgroup/viewPersonShiftList, /ess/viewDept/viewEmpCalendar và /ess/viewDept/yearUseInfo với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này, lưu ý chức năng cần được làm giống, còn giao diện có thể thay đổi một chút cho thân thiện hơn thì tốt.


Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /ar/attendanceMintenance/addEmpShiftView, /ess/infoApply/viewCoordApplyOtInfoList, /ar/attendanceMintenance/viewEmpCalendar, /ess/tempEmp/viewMonthDetailList và /ess/viewDept/viewUseOfAnnualLeaveList với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.

Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /pa/salaryCanShu/viewHaoFengSetList, /pa/workManagement/viewPaParamDownloud, /pa/workManagement/detailYearCountInfoLeft, /pa/workManagement/viewPaResultList, /pa/workManagement/viewDeptPaResultList, /report/ar/viewArReportsList và /pa/salary/viewPaResult    với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.

Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /sys/notice/viewNoticeInfo, /sys/notice/viewFeedbackComplaints, /sys/notice/viewPersonalDataConfirmList và /sys/notice/viewFeedbackComplaintsList   với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.

Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /hrm/recruit/addRecPageHub, /hrm/recruit/resumeSelection, /hrm/recruit/resumeSearch, /hrm/recruit/interviewSchedule, /hrm/recruit/interviewProcess, /hrm/recruit/recHrConfirm,   với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.


Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi các giao diện ở module đánh giá /evs/manage/viewEvsFormulaList, /evs/manage/viewResumeList, /evs/manage/viewEvsSchedulePanel, /evs/manage/viewEvsParamPanel, /evs/manage/viewEvsDistributionRatePanel, /evs/manage/viewEvsItemPanel, /evs/manage/viewEvsAffirmorSetup, /evs/manage/viewEvsConfirmSetupList, /evs/manage/viewEvsTargetInfoList, /evs/manage/viewEvsResult, /evs/manage/viewAffirmTarget1, /evs/manage/viewAffirmTarget1Ability, /evs/manage/viewAffirmTarget2, /evs/manage/viewAffirmTarget2Ability, /evs/manage/viewConfirmTarget1, /evs/manage/viewConfirmTarget2, /evs/manage/viewEvsBySelfHTSV, /evs/manage/viewEvsBySelfSSTAbility, /evs/manage/viewRegPersonalTarget và /evs/manage/viewEvsResultEmp với dạng Angular + NG-ZORRO  (Frontend). chức năng và giao diện hiển thị giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.

tương tự như /ess/viewDept/monthCountInfoList hãy tạo cho tôi giao diện menu /hrm/approve/hrCountInfoList, chỉ là giao diện anfy giảnh cho người quản lý HR có thể xem được toàn công ty.

Thêm cho tôi giao diện /sys/rightsManagement/viewLoginInfo - Quản lý thông tin đăng nhập của nhân viên, để hiển thị ra thông tin đăng nhập của nhân viên, khi bấm vào phiên đăng nhập đó thì hiện ra thao tác của nhân viên đó ở từng giao diện.
Thêm cho tôi giao diện /sys/essParam/viewEssParamList - Quản lý Tham số hệ thống. Lưu các thông số liên quan đến đồng bộ Cleverse, đọc dữ liệu quẹt thẻ. khi tôi thay đổi cấu hình ở đây thì khi khởi động lại hệ thống thì các cấu hình này sẽ được áp dụng.

Rà soát lại tất cả các giao diện có điều kiện tìm kiếm liên quan đến Mã nhân viên và Tên nhân viên. hãy gộp lại thành Mã nhân viên/Họ tên sử dụng script (UPPER(EMPID) LIKE '%' || UPPER('Key') || '%' OR CONVERTTOUNSIGN(UPPER(LOCAL_NAME)) LIKE '%' || CONVERTTOUNSIGN(UPPER('Key')) || '%') để tìm kiếm, bên cạnh ô nhập từ khóa sẽ có 1 nút tìm kiếm (biểu tượng kính lúp), khi nhập từ khóa bấm vào thì sẽ hiện ra popup danh sách nhân viên tìm được, popup này có điều kiện tìm kiếm gồm Mã nhân viên/Họ tên, Bộ phận, Trạng thái (Đang làm, nghỉ việc), neus popup chỉ tìm được 1 nhân viên, thì áp ụng luôn nhân viên đó vào ô nhập từ khóa. Ở tất cả cá giao diện đều áp dụng kiểu này. tiếp theo, ở tất cả các module đều bỏ EMPID like '1111' (vì đây là tài khoản admin). chỉ module liên quan đến Cài đặt hệ thống thì giữ lại việc tìm ra admin.

Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /hrm/empinfo/viewPersonalInfo, /hrm/empinfo/viewTempEmpInfoList  với dạng Angular + NG-ZORRO  (Frontend). chức năng giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.

-----



Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /hrm/empinfo/viewWorkInformation, /hrm/empinfo/emergencyAddressSearch, /hrm/empinfo/addressSearch, /hrm/empinfo/familySearch, /hrm/empinfo/experienceSearch, /hrm/empinfo/retireSearch, /hrm/empinfo/educationSearch, /hrm/empinfo/gradeSearch,/hrm/empinfo/recognitionSearch, /hrm/empinfo/punishmentSearch và /hrm/empinfo/bidSearch với dạng Angular + NG-ZORRO  (Frontend). chức năng giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.




Tôi đang thực hiện việc chuyển đổi dự án HR ở dự án D:\Java\WorkSpace\Hanwha_HAE sang dự án này. Chỉnh sửa lại cho tôi giao diện /hrm/empinfo/ComplianceSearch và /hrm/empinfo/ForeignLanguageSearch với dạng Angular + NG-ZORRO  (Frontend). chức năng giống như ở dự án D:\Java\WorkSpace\Hanwha_HAE. chỉ là giao diện được chuyển sang Angular + NG-ZORRO  (Frontend) và tương thích với dự án mới này.


Chỉnh sửa lại cho tôi giao diện /hrm/empinfo/viewWorkInformation, /hrm/empinfo/emergencyAddressSearch, /hrm/empinfo/addressSearch, /hrm/empinfo/familySearch, /hrm/empinfo/experienceSearch, /hrm/empinfo/retireSearch, /hrm/empinfo/educationSearch, /hrm/empinfo/gradeSearch,/hrm/empinfo/recognitionSearch, /hrm/empinfo/punishmentSearch, /hrm/empinfo/ComplianceSearch, /hrm/empinfo/ForeignLanguageSearch và /hrm/empinfo/bidSearch. thêm chức năng thêm mới, sửa, xóa, tìm kiếm, phân trang, xuất excel vào các giao diện này. muốn sửa thì bấm vào 1 dòng trong danh sách, khi bấm vào thì hiện ra modal để sửa, muốn xóa thì tick vào 1 dòng trong danh sách, sau đó bấm nút xóa, muốn thêm mới thì bấm nút thêm mới.

ở giao diện /hrm/empinfo/viewPersonalInfo, thêm chức năng sửa cho tôi ở từng phần. Phần Thông tin cơ bản và Thông tin cá nhân thì có nút Sửa để sửa dữ liệu, khi bấm vào thì hiện ra modal để sửa dữ liệu, sau khi sửa xong thì bấm Lưu để lưu lại, Phần Thoogn tin cơ bản thì thêm cho tôi trường "Ngày thăng chức tiêu chuẩn", trường này chính là PROMOTION_DAY của bảng hr_employee, nó đang ở dang VARCHAR2, và định dang đang là DD/MM/YYYY. các phần khác thì hieenjt hoogn tin theo dòng, khi bấm vào 1 dòng thì hiện ra modal để sửa dữ liệu, sau khi sửa xong thì bấm Lưu để lưu lại.


khi vào gfiao diện /hrm/empinfo/viewPersonalInfo thì có lỗi 19:04:06.528 ERROR [c.a.config.SqlOnlyInterceptor] SQL Failed  | mapper=com.ait.ess.viewDept.mapper.PersonalInfoEssMapper.selectBasicInfo | caller=com.ait.ess.viewDept.service.impl.PersonalInfoEssServiceImpl.getDetail(PersonalInfoEssServiceImpl.java:34) | command=SELECT | took=327 ms | params=[lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', lang='vi', personId='11111112', cpnyId='HAE'] | sql=SELECT H.PERSON_ID, H.EMPID, H.LOCAL_NAME, H.ENGLISH_NAME, D.ORG_NAME_LOCAL DEPTNO_NAME, GET_GLOBAL_NAME(H.POST_GRADE_NO, 'vi') POST_GRADE_NO_NAME, GET_GLOBAL_NAME(H.MAIN_BUSINESS, 'vi') MAIN_BUSINESS_NAME, GET_GLOBAL_NAME(H.POSITION_NO, 'vi') POSITION_NO_NAME, GET_GLOBAL_NAME(H.COST_CENTER, 'vi') COST_CENTER_NAME, GET_GLOBAL_NAME(H.PAY_STEP_NO, 'vi') PAY_STEP_NO_NAME, GET_GLOBAL_NAME(H.EMP_TYPE_CODE, 'vi') EMP_TYPE_NAME, GET_UPDATED_INFO(D.MANAGER_EMP_ID) HEAD_DEPARTMENT, TO_CHAR(H.DATE_STARTED, 'DD/MM/YYYY') DATE_STARTED, GET_GLOBAL_NAME(H.EMP_OFFICE, 'vi') EMP_OFFICE_NAME, H.EXPERIENCE, TRUNC(MONTHS_BETWEEN(NVL(H.DATE_LEFT, SYSDATE), H.DATE_STARTED) / 12) WORK_TIME, TRUNC(MOD(MONTHS_BETWEEN(NVL(H.DATE_LEFT, SYSDATE), H.DATE_STARTED), 12)) WORK_TIME_MONTH, NVL(P.PHOTO_PATH, '/resources/photo/default.jpg') PHOTO_PATH, P.IDCARD_NO, P.IDCARD_START_DATE AS IDCARD_START_DATE, P.ISSUING_AUTHORITY, P.REG_PLACE, TO_CHAR(P.DOB, 'DD/MM/YYYY') DOB, TRUNC(MONTHS_BETWEEN(NVL(H.DATE_LEFT, SYSDATE), P.DOB) / 12) AGE, TRUNC(MOD(MONTHS_BETWEEN(NVL(H.DATE_LEFT, SYSDATE), P.DOB), 12)) AGE_MONTH, P.ORIGIN, GET_GLOBAL_NAME(P.SEXCODE, 'vi') SEXCODE_NAME, (SELECT A.INSTITUTION_NAME FROM (SELECT E.INSTITUTION_NAME FROM HR_EDUCATION E WHERE E.PERSON_ID = H.PERSON_ID AND E.ACTIVITY = 1 ORDER BY E.END_DATE DESC) A WHERE ROWNUM = 1) INSTITUTION_NAME, GET_GLOBAL_NAME((SELECT MAX(HE.DEGREE_CODE) FROM HR_EDUCATION HE WHERE HE.PERSON_ID = H.PERSON_ID), 'vi') DEGREE_CODE, GET_GLOBAL_NAME(P.NATIONALITY_CODE, 'vi') NATIONALITY_NAME, GET_GLOBAL_NAME(P.NATION_CODE, 'vi') NATION_NAME, P.CELLPHONE, P.EMAIL_SECOND, GET_GLOBAL_NAME(P.MARITAL_STATUS_CODE, 'vi') MARITAL_STATUS_NAME, TO_CHAR(P.WEDDING_DATE, 'DD/MM/YYYY') WEDDING_DATE, GET_GLOBAL_NAME(P.EXIST_SINGLE, 'vi') EXIST_SINGLE_NAME, P.SING_ID, P.OFFICE_PHONE, P.EMAIL, P.HOME_PHONE, P.HEIGHT, P.WEIGHT, GET_GLOBAL_NAME(P.RESIDENTIAL_DISTINCTION, 'vi') RESIDENTIAL_DISTINCTION_NAME, H.TAX_CODE, GET_GLOBAL_NAME(H.WORK_SHIFT, 'vi') WORK_SHIFT_NAME, GET_GLOBAL_NAME(H.WORK_AS, 'vi') WORK_AS_NAME FROM HR_EMPLOYEE H, HR_PERSONAL_INFO P, HR_DEPARTMENT D WHERE H.PERSON_ID = P.PERSON_ID(+) AND H.PERSON_ID = '11111112' AND H.ACTIVITY = '1' AND H.CPNY_ID = 'HAE' AND H.CPNY_ID = D.CPNY_ID AND H.DEPTNO = D.DEPTNO | errorType=java.lang.reflect.InvocationTargetException | error=null
Caused by: oracle.jdbc.OracleDatabaseException: ORA-00904: "H"."PERSON_ID": invalid identifier

	at at oracle.jdbc.driver.T4CTTIoer11.processError(T4CTTIoer11.java:636)
T4CTTIoer11.java:636
Caused by: java.sql.SQLSyntaxErrorException: ORA-00904: "H"."PERSON_ID": invalid identifier

	at at oracle.jdbc.driver.T4CTTIoer11.processError(T4CTTIoer11.java:629)
T4CTTIoer11.java:629
java.lang.reflect.InvocationTargetException
	at at jdk.internal.reflect.GeneratedMethodAccessor25.invoke(Unknown Source)
19:04:06.535 ERROR [c.a.e.v.s.i.PersonalInfoEssServiceImpl] Loi lay ho so tong hop, personId=11111112
Caused by: oracle.jdbc.OracleDatabaseException: ORA-00904: "H"."PERSON_ID": invalid identifier

	at at oracle.jdbc.driver.T4CTTIoer11.processError(T4CTTIoer11.java:636)
T4CTTIoer11.java:636
Caused by: java.sql.SQLSyntaxErrorException: ORA-00904: "H"."PERSON_ID": invalid identifier

	at at oracle.jdbc.driver.T4CTTIoer11.processError(T4CTTIoer11.java:629)
T4CTTIoer11.java:629
org.springframework.jdbc.BadSqlGrammarException: 
### Error querying database.  Cause: java.sql.SQLSyntaxErrorException: ORA-00904: "H"."PERSON_ID": invalid identifier

### The error may exist in file [D:\AIT\NEW_HR\HAE-VHR\src\main\webapp\WEB-INF\classes\com\ait\mapper\PersonalInfoEssMapper.xml]
### The error may involve defaultParameterMap
### The error occurred while setting parameters


Ở app-emp-search-input popup tìm kiếm nhân viên khi bấm vào biểu tượng kính lúp để ra danh sách nhân viên, hãy sắp xếp Mã nhân viên (EMPID) theo thứ tự tăng dần giúp tôi.

Ở chức năng đọc dữ liệu quẹt thẻ, nếu tôi bấm vào Đọc dữ liệu quẹt thẻ thì dữ liệu đọc được về, nhưng việc tự động đọc lại có vẻ không chạy được, hãy xem lại giúp tôi việc đọc tự động dữ liệu quẹt thẻ.