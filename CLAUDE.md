# HAE-VHR – Hướng dẫn phát triển

## 1. Quy tắc chung
1. **Ngôn ngữ**: BẮT BUỘC trả lời, giải thích, comment code bằng **TIẾNG VIỆT**. Giữ nguyên thuật ngữ tiếng Anh chuyên ngành (function, class, variable...).
2. **Phong cách**: ngắn gọn, tập trung giải pháp kỹ thuật.
3. **Tái sử dụng**: ưu tiên dùng lại code đã có (service, component, mapper, message key). Nếu phải viết lại code đã tồn tại thì giải thích rõ lý do.
4. **Khi sửa code**:
   - Giải thích ngắn gọn trước khi sửa nhiều file.
   - Sau khi sửa: tóm tắt thay đổi + giải thích lý do.
5. Tài khoản đăng nhập mặc định: `admin` / `Thuyhm6^` (quyền cao nhất, tạo user & phân quyền).
6. Định dạng ngày: `DD/MM/YYYY` hoặc `DD/MM/YYYY HH24:MI` tùy ngữ cảnh (Angular: `dd/MM/yyyy`, tháng: `MM/yyyy`; giá trị gửi API dạng tháng thường là `yyyyMM`).
7. Export Excel luôn là file **.xlsx**.

## 2. Tổng quan dự án
Hệ thống HR (Hanwha Aero Engines Việt Nam) – đang **migrate từ dự án cũ** `D:\Java\WorkSpace\Hanwha_HAE` (Spring MVC + JSP + iBatis) sang kiến trúc mới.

| Thành phần | Công nghệ |
|---|---|
| Backend | Spring Boot **2.7.18**, compile target **Java 8**, `javax.*` (servlet 3.1), đóng gói **WAR** |
| ORM | MyBatis 2.3.1 (mapper XML), Lombok |
| DB | **Oracle** (ojdbc8); có thêm mssql-jdbc cho tích hợp ngoài |
| Excel | Apache POI 5.2.5 (backend), thư viện `xlsx` (frontend) |
| Frontend | **Angular 22** (standalone component + signals) + **NG-ZORRO 22**, apexcharts, d3 |
| Server | **JEUS 7.0** (`D:\JEUS7.0`, app `HAE_VHR`) hoặc Tomcat 9 – xem `deploy-jeus.bat` |

### Dự án cũ (nguồn port)
- Controller: `Hanwha_HAE/src/com/ait/<module>/action/...` (vd. `ArDetailCtroller.java`)
- SQL iBatis: `Hanwha_HAE/src/com/ait/<module>/dao/sql/sql*.xml`
- JSP: `Hanwha_HAE/WebRoot/WEB-INF/view/<module>/<sub>/<page>.jsp`
- URL menu cũ (`SY_MENU.MENU_URL`) được **giữ nguyên** làm URL view + route Angular ở dự án mới.

## 3. Cấu trúc thư mục
```
src/main/java/com/ait/
  <module>/<subModule>/{controller,service,service/impl,mapper,dto,model}
     module: ar (chấm công), hrm, ess, org, pa (lương), sy (hệ thống), edu, evs, disc, contract, cleverse
  config/        SecurityConfig, MyBatisConfig, GlobalApiExceptionHandler, MultilingualConfig...
  interceptor/   LanguageParameterInterceptor (MyBatis – tự inject tham số), MonitoringInterceptor
  aspect/        LoggingAspect
  exception/     BaseException, BusinessException, ValidationException, TechnicalException, GlobalExceptionHandler
  util/          AngularIndexService, I18nUtil, IpUtil, CsrfUtil, MailManager...
src/main/resources/
  com/ait/mapper/*.xml          TẤT CẢ mapper XML để phẳng ở đây (tên = <MapperInterface>.xml)
  messages*.properties          đa ngôn ngữ: messages (mặc định), _vi_VN, _en_US, _ko_KR, _zh_CN
  application*.properties       cấu hình (DB qua biến môi trường DB_URL/DB_USERNAME/DB_PASSWORD)
frontend/src/app/
  pages/<module>/<kebab-page>/  component (.ts/.html/.scss) + <page>.service.ts
  shared/                       component dùng chung (apply-detail-modal, approver-chain, ess-personal-head)
  core/config/                  table-pagination.config.ts, nz-icons.config.ts
  core/services/, core/interceptors/csrf.interceptor.ts
  i18n/i18n.service.ts          I18nService.t(key, fallback)
  shell/                        app-shell (menu, tab), tab-route-reuse.strategy
  app.routes.ts                 khai báo route (lazy loadComponent)
```
Build Angular xuất ra `src/main/webapp/WEB-INF/classes/static/ng` (baseHref `/ng/`).

## 4. Backend – quy ước

### 4.1 Controller
- `@Controller` + `@RequestMapping("/<module>/<subModule>")` (vd. `/ar/attendanceMintenance`).
- Endpoint **view** (giữ URL menu cũ) trả về trang Angular:
  ```java
  @GetMapping("/viewXxx")
  public String viewXxx(HttpServletResponse response) throws IOException {
      angularIndexService.writeIndexHtml(response);
      return null;
  }
  ```
- Endpoint **API**: `/api/<feature>/<action>` + `@ResponseBody`, trả `ResponseEntity`.
  - List: trả thẳng `List<Dto>`.
  - Save/Delete/Import: trả `Map` gồm `success`, `messageKey` (key trong messages.properties), `message`, `errors` (nếu có).
- Request body dùng DTO riêng `XxxSaveRequest` + `@Valid` (javax.validation); có `@ExceptionHandler(MethodArgumentNotValidException.class)` trả lỗi chi tiết.
- Upload: kiểm tra đuôi `.xlsx/.xls` và giới hạn dung lượng.
- **KHÔNG** truyền `cpnyId, createBy, updateBy, createIp, updateIp, language` từ Java – đã được `LanguageParameterInterceptor` inject tự động.
- Mẫu tham khảo đầy đủ: `ArOverTimeLimitController` / `ArOverTimeLimitServiceImpl` / `ArOverTimeLimitMapper(.xml)`.

### 4.2 Service
- Interface `XxxService` + `service/impl/XxxServiceImpl` với `@Service`, `@Autowired`; đặt tên CamelCase.
- Mọi method phải có **logging** (SLF4J `LoggerFactory.getLogger`), **try-catch** ghi log chi tiết (`log.error(..., e)`) rồi ném lại hoặc trả thông tin lỗi rõ ràng.
- Transaction: đọc `@Transactional(readOnly = true)`; ghi/sửa/xóa/import `@Transactional(rollbackFor = Exception.class)`.
- Trả về DTO hoặc thông báo lỗi chi tiết; lỗi nghiệp vụ dùng `BusinessException`/`ValidationException` (package `com.ait.exception`).
- Excel template/export dùng POI `XSSFWorkbook`; **không** dùng `autoSizeColumn` (server headless) – set width cố định.

### 4.3 Mapper
- Interface `@Mapper` (được `@MapperScan("com.ait")` quét), nhiều tham số dùng `@Param`.
- XML đặt tại `src/main/resources/com/ait/mapper/<MapperName>.xml`, `namespace` = FQN interface.
- **Luôn dùng `resultMap`** cho select trả DTO (select scalar đơn giản có thể dùng `resultType="String"`).
- **Luôn khai báo `jdbcType`** cho mọi tham số: `#{empId, jdbcType=VARCHAR}`.
- Dùng trực tiếp các tham số được inject: `#{cpnyId}`, `#{adminID}`, `#{adminIP}`, `#{lang}` (vẫn kèm jdbcType).
- Tìm kiếm theo `LOCAL_NAME` bắt buộc bỏ dấu + upper cả 2 vế:
  ```sql
  CONVERTTOUNSIGN(UPPER(HR.LOCAL_NAME)) LIKE '%' || CONVERTTOUNSIGN(UPPER(#{keyword, jdbcType=VARCHAR})) || '%'
  ```
- Hàm Oracle hay dùng: `GET_DEPT_NAME(deptno, #{lang})`, `GET_EMPID(personId)`, `GET_LOCAL_NAME_BY_PERSONID(personId, #{cpnyId})`.
- Lọc nhiều phòng ban (chuỗi `a,b,c`): `INSTR(',' || #{deptNos, jdbcType=VARCHAR} || ',', ',' || HR.DEPTNO || ',') &gt; 0`.
- Ngày trả về đã format sẵn trong SQL: `TO_CHAR(x, 'DD/MM/YYYY HH24:MI')`.
- Khi port từ iBatis cũ: ghi comment `<!-- Port từ select "xxx" (sqlXxx.xml) dự án cũ. -->`. SQL phức tạp để trong XML, không ghép chuỗi trong Java.

## 5. Frontend – quy ước

### 5.1 Tạo màn hình mới (checklist)
1. `frontend/src/app/pages/<module>/<kebab-name>/` gồm `*.component.ts|html|scss` + `*.service.ts`.
2. Đăng ký route trong `app.routes.ts` (path = URL menu cũ, bỏ `/` đầu), có comment trỏ tới controller:
   ```ts
   {
     // /ar/attendanceMintenance/viewOverTimeLimit - xem ArOverTimeLimitController#viewOverTimeLimit().
     path: 'ar/attendanceMintenance/viewOverTimeLimit',
     loadComponent: () => import('./pages/ar/over-time-limit/over-time-limit.component').then((m) => m.OverTimeLimitComponent),
   },
   ```
3. Thêm entry vào `MIGRATED_ROUTES` trong `shell/app-shell.component.ts` (`'/url': '/url'`) để menu mở tab Angular.
4. Tạo backend tương ứng (controller, service, impl, mapper, mapper.xml, dto).

### 5.2 Component
- Standalone component, `inject()`, state bằng `signal`/`computed`; import trực tiếp các `Nz*Module` cần dùng.
- Service: `@Injectable({ providedIn: 'root' })`, `HttpClient` + `firstValueFrom` trả `Promise`; khai báo URL thành hằng `const LIST_URL = '/<module>/<sub>/api/...'`; interface Row/Filter/SaveItem/Response trong file service.
- CSRF đã được `csrfInterceptor` xử lý – không tự thêm header.
- Bảng dữ liệu **luôn dùng `nz-table`**, phân trang dùng chung:
  ```ts
  protected readonly pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
  protected readonly defaultPageSize = TABLE_DEFAULT_PAGE_SIZE;
  ```
- Thông báo: `NzMessageService`, xác nhận: `NzModalService`.
- Export Excel phía client dùng `import * as XLSX from 'xlsx'` → `.xlsx`.

### 5.3 ID phần tử HTML
- Mọi `id` dùng **tiền tố viết tắt tên file** để không trùng với màn hình khác (vd. over-time-limit → `otl-keyword`, `otl-dept`; class gốc `.otl-page`).
- Nếu bắt buộc trùng id thì phải giải thích rõ lý do.

### 5.4 Đa ngôn ngữ (i18n)
- **Không hardcode text hiển thị.** Dùng `I18nService` (gọi `await this.i18n.load()` trong `ngOnInit`):
  ```html
  {{ i18n.t('common.deptName', 'Phòng ban') }}
  ```
  Tham số thứ 2 là fallback **tiếng Việt** (ngôn ngữ mặc định).
- Text lấy từ backend `GET /api/i18n/messages?lang=...` (đọc `messages_<lang>_<COUNTRY>.properties`).
- Trước khi tạo key mới phải **tìm key có sẵn** (`common.*`, `public.title.*`, `attSearch.*`...) trong `messages_vi_VN.properties`; đã có thì dùng lại.
- Key mới: đặt tiền tố theo màn hình (vd. `otl.col.xxx`), thêm tối thiểu vào `messages.properties` và `messages_vi_VN.properties` (nên thêm cả `_en_US`, `_ko_KR`, `_zh_CN`).
- Backend trả `messageKey` để frontend dịch: `this.i18n.t(res.messageKey, '...')`.

### 5.5 Tái sử dụng sẵn có
- Cây phòng ban được phân quyền: `ArPersonalListService.getAuthorizedDepartments()` (`pages/ess/ar-personal-list`).
- Danh mục mã (SY_CODE): `AttendanceExForBatchService.getCodeList(parentCode)` (`pages/ess/attendance-ex-for-batch`).
- Modal chi tiết đơn / chuỗi phê duyệt / header thông tin cá nhân: `shared/apply-detail-modal`, `shared/approver-chain`, `shared/ess-personal-head`.
- Trước khi viết mới, tìm màn hình tương tự trong `pages/` và mapper tương tự trong `com/ait/mapper/`.

### 5.6 Chuẩn giao diện (UI/UX) – BẮT BUỘC cho mọi màn hình
Bộ class dùng chung `app-*` ở `frontend/src/_app-ui.scss` (nạp qua `styles.scss`). Trang mẫu: `pages/ess/my-leave-apply-list`.
Khi port từ JSP cũ: **giữ nguyên chức năng** (nút, điều kiện, cột, logic), chỉ sắp lại bố cục theo chuẩn dưới đây.
```html
<div class="xxx-page app-page">
  <nz-card class="xxx-search-card app-search-card" nzSize="small">
    <form class="app-filter" (ngSubmit)="search()">          <!-- dùng div nếu control không có name -->
      <div class="app-filter-item">
        <label class="app-filter-label" for="xxx-keyword">{{ i18n.t('...', '...') }}</label>
        <input id="xxx-keyword" nz-input name="xxxKeyword" ... />
      </div>
      <div class="app-filter-check"><label nz-checkbox ...>...</label></div>   <!-- checkbox đứng riêng -->
      <!-- Hàng nút chiếm trọn 1 dòng cuối khối tìm kiếm (kiểu HVV-VHR) -->
      <div class="app-filter-actions app-filter-bar">
        <button nz-button nzType="primary" type="submit">Tra cứu</button> [Xóa lọc]
        <button type="button" ...>Thêm</button> [Lưu] [Xóa] [nút nghiệp vụ...]   <!-- trong form: luôn type="button" -->
        <span class="app-toolbar-info">{{ i18n.t('common.total', 'Tổng') }}: {{ n }}</span>
        <span class="app-toolbar-spacer"></span>
        <input nz-input class="app-quick-filter" [ngModelOptions]="{ standalone: true }" ... />  [Bản mẫu] [Import] [Xuất Excel] [In]
      </div>
    </form>
  </nz-card>
  <nz-card class="xxx-table-card app-table-card" nzSize="small">   <!-- chỉ chứa bảng -->
    <nz-table nzSize="small" [nzScroll]="{ x: '...', y: '100%' }">...</nz-table>
  </nz-card>
</div>
```
Quy tắc:
- **Vị trí nút** (kiểu HVV-VHR): **mọi nút nằm ở khối tìm kiếm**, trong hàng `app-filter-actions app-filter-bar` (chiếm trọn 1 dòng cuối form); khối bảng chỉ còn `nz-table`. Thứ tự: Tra cứu → Xóa lọc → **Thêm → Lưu → Xóa** → nút nghiệp vụ; sau `app-toolbar-spacer` là Lọc nhanh + Bản mẫu/Import/Xuất Excel/In. Nút trong `<form>` phải có `type="button"` (trừ Tra cứu); `ngModel` không có `name` thêm `[ngModelOptions]="{ standalone: true }"`. Trang ít điều kiện dạng form 1 hàng: đặt nút ngay sau nút Tra cứu. `app-toolbar` chỉ còn dùng cho từng tab (`app-tabs-fill`) và trang không có khối tìm kiếm.
- **Nút chính** (`nzType="primary"`): Tra cứu, Lưu, Thực hiện tất cả. Xóa dùng `nzDanger`.
- **Khối "Thực hiện tất cả"** (gán giá trị hàng loạt): `<nz-card class="xxx-fill-card app-card">` + `app-filter`, nút đặt trong `app-filter-actions`.
- **Bảng trong trang**: `[nzScroll]="{ x, y: '100%' }"` (thead cố định, chỉ tbody cuộn; card bảng tối thiểu `--app-table-card-min-height` = 320px). **Bảng trong modal**: giữ chiều cao px/vh.
- **Ô bảng** (bảng có nzScroll, đồng bộ HVV-VHR): 1 dòng, chữ dài cắt "..." theo `nzWidth` (`table-layout: fixed`), hover tự hiện tooltip (`shared/table-cell-title.service.ts`) → **luôn khai báo `nzWidth`** cho cột. Ô cần xuống dòng (ghi chú, nội dung dài) thêm class `app-wrap`.
- **Độ rộng control**: mặc định theo `app-filter-item`; đổi bằng `app-w-xs|sm|md|lg|xl|full` – không tự đặt `style="width:..."`. Khoảng từ–đến: `<div class="app-range">` + `<span class="app-range-sep">-</span>`. Control + nút nhỏ đi kèm: `app-inline`.
- **Không** dùng `nzSize="small"` cho nút/control ngoài bảng (chỉ dùng trong ô bảng và `nz-table`).
- **Tiêu đề khối**: `app-section-title` (+ `app-section-extra` cho nút bên phải). Khối nội dung khác: `app-card`. Trang chia cột: `app-split` / `app-split-side` / `app-split-main`.
- **Tabs chứa bảng**: `<nz-tabs class="xxx-table-card app-table-card app-tabs-fill">`, mỗi tab có `app-toolbar` + `nz-table` `y: '100%'`.
- Chữ "Total:" cứng → `i18n.t('common.total', 'Tổng')` trong `app-toolbar-info`.
- SCSS của trang chỉ chứa style **riêng** của trang (màu ô, cột đặc thù…); **không** khai báo lại card/toolbar/filter/padding trang. Màu dùng biến `--app-*` (vd. `var(--app-border)`, `var(--app-primary)`).
- Ngoại lệ (trang dạng lịch, trang in, trang hub nhiều khung) phải ghi chú lý do ngay trong HTML/SCSS.

## 6. Bảo mật & phiên
- Đăng nhập theo session (`currentHrUser` – `HrUserInfo`), kiểm tra tại `SecurityConfig.AuthenticationInterceptor`.
- CSRF bật (`X-CSRF-TOKEN`). Menu lấy từ `GET /api/dashboard/menu-tree` (bảng SY_MENU, phân quyền theo role).

## 7. Build & chạy
- Frontend: `cd frontend && npm run build` (output vào `src/main/webapp/WEB-INF/classes/static/ng`); dev: `npm start`.
- Backend: `mvnw.cmd clean package` (tạo exploded WAR, copy sang JEUS theo `pom.xml`).
- Deploy: `deploy-jeus.bat` (build) | `deploy-jeus.bat jeus` | `deploy-jeus.bat tomcat`.
- Log: `logs/hr-application.log`.

Đối chiếu từng trang đã migrate


