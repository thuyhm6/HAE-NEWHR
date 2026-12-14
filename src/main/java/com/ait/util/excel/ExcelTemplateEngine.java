package com.ait.util.excel;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.RichTextString;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.ss.util.CellReference;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.expression.AccessException;
import org.springframework.expression.EvaluationContext;
import org.springframework.expression.Expression;
import org.springframework.expression.ExpressionParser;
import org.springframework.expression.Operation;
import org.springframework.expression.OperatorOverloader;
import org.springframework.expression.PropertyAccessor;
import org.springframework.expression.TypedValue;
import org.springframework.expression.spel.SpelEvaluationException;
import org.springframework.expression.spel.SpelMessage;
import org.springframework.expression.spel.standard.SpelExpressionParser;
import org.springframework.expression.spel.support.ReflectivePropertyAccessor;
import org.springframework.expression.spel.support.StandardEvaluationContext;
import org.springframework.stereotype.Component;

import javax.servlet.http.HttpServletResponse;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.Reader;
import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.sql.Clob;
import java.text.SimpleDateFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Collection;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Engine xuất Excel theo file mẫu (.xlsx) – thay thế jXLS 1.x ({@code XLSTransformer}) của dự án cũ
 * (Hanwha_HAE/WebRoot/resources/template/report). jXLS 1.x không chạy được với POI 5 nên cú pháp
 * trong file mẫu được hỗ trợ lại bằng POI + SpEL:
 * <ul>
 *   <li>{@code ${expr}}: biểu thức (cú pháp JEXL được chuyển sang SpEL). Ô chỉ gồm 1 biểu thức sẽ giữ đúng
 *       kiểu dữ liệu (số/ngày/chuỗi); ô có text xen biểu thức sẽ được nội suy thành chuỗi.</li>
 *   <li>{@code <jx:forEach items="${list}" var="item" varStatus="i" select="${cond}">...</jx:forEach>}:
 *       thẻ nằm trên dòng riêng = lặp theo dòng (có thể lồng nhau); thẻ mở/đóng cùng 1 dòng = lặp theo cột.</li>
 *   <li>{@code <jx:if test="${cond}">...</jx:if>}: theo dòng hoặc theo cột như forEach.</li>
 *   <li>{@code $[công thức]} và công thức Excel gốc: tham chiếu ô được dời theo dòng sinh ra; tham chiếu từ ngoài
 *       vòng lặp tới ô trong vòng lặp được mở rộng thành vùng (VD dòng tổng {@code $[SUM(E8)]} → {@code SUM(E8:E120)}).</li>
 * </ul>
 * File mẫu đặt tại {@code src/main/resources/templates/report/<tên>.xlsx}.
 */
@Component
public class ExcelTemplateEngine {

    private static final Logger log = LoggerFactory.getLogger(ExcelTemplateEngine.class);

    /** Thư mục chứa file mẫu báo cáo trên classpath. */
    public static final String TEMPLATE_DIR = "templates/report/";
    public static final String XLSX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    private static final String FOR_EACH_OPEN = "<jx:forEach";
    private static final String FOR_EACH_CLOSE = "</jx:forEach>";
    private static final String IF_OPEN = "<jx:if";
    private static final String IF_CLOSE = "</jx:if>";

    private static final Pattern ATTR_PATTERN = Pattern.compile("(\\w+)\\s*=\\s*\"([^\"]*)\"");
    private static final Pattern BARE_INDEX_PATTERN = Pattern.compile("\\[\\s*([A-Za-z_][A-Za-z0-9_]*)\\s*]");
    /** Tham chiếu ô/vùng trong công thức (bỏ qua tham chiếu có tên sheet và tên hàm như LOG10). */
    private static final Pattern REF_PATTERN = Pattern.compile(
            "(?<![A-Za-z0-9_!$.:])(\\$?)([A-Z]{1,3})(\\$?)(\\d+)(?::(\\$?)([A-Z]{1,3})(\\$?)(\\d+))?(?![A-Za-z0-9_(!])");

    private final ExpressionParser parser = new SpelExpressionParser();
    /** Cache biểu thức đã biên dịch (key = biểu thức JEXL gốc); giá trị NULL_EXPR = biểu thức lỗi cú pháp. */
    private final Map<String, Expression> expressionCache = new ConcurrentHashMap<>();
    private static final Expression NULL_EXPR = new SpelExpressionParser().parseExpression("null");

    // ------------------------------------------------------------------ API

    /** Kiểm tra file mẫu {@code templates/report/<templateName>.xlsx} có tồn tại không. */
    public boolean exists(String templateName) {
        try {
            return templateName != null && new ClassPathResource(templatePath(templateName)).exists();
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    /** Đọc file mẫu và điền dữ liệu, trả về workbook kết quả (người gọi chịu trách nhiệm close). */
    public XSSFWorkbook render(String templateName, Map<String, ?> data) throws IOException {
        log.info("Xuất Excel theo file mẫu: {}", templateName);
        XSSFWorkbook wb = load(templateName);
        try {
            transform(wb, data);
            return wb;
        } catch (RuntimeException e) {
            wb.close();
            log.error("Lỗi khi điền dữ liệu vào file mẫu {}: {}", templateName, e.getMessage(), e);
            throw e;
        }
    }

    /** Điền dữ liệu và trả về nội dung file .xlsx. */
    public byte[] renderToBytes(String templateName, Map<String, ?> data) throws IOException {
        try (XSSFWorkbook wb = render(templateName, data)) {
            return toBytes(wb);
        }
    }

    /** Điền dữ liệu và ghi thẳng file .xlsx ra response (fileName có thể không kèm đuôi). */
    public void renderToResponse(String templateName, Map<String, ?> data, HttpServletResponse response,
                                 String fileName) throws IOException {
        try (XSSFWorkbook wb = render(templateName, data)) {
            writeXlsx(wb, response, fileName);
        }
    }

    /** Đọc file mẫu .xlsx từ classpath. */
    public XSSFWorkbook load(String templateName) throws IOException {
        String path = templatePath(templateName);
        ClassPathResource resource = new ClassPathResource(path);
        if (!resource.exists()) {
            throw new IllegalArgumentException("Không tìm thấy file mẫu Excel: " + path);
        }
        try (InputStream is = resource.getInputStream()) {
            return new XSSFWorkbook(is);
        }
    }

    /** Điền dữ liệu vào toàn bộ các sheet của workbook (đã mở sẵn). */
    public void transform(Workbook wb, Map<String, ?> data) {
        StandardEvaluationContext ctx = buildContext();
        Scope root = new Scope(null);
        if (data != null) {
            root.putAll(data);
        }
        for (int s = 0; s < wb.getNumberOfSheets(); s++) {
            new SheetRenderer(wb.getSheetAt(s), ctx, root).render();
        }
        wb.setForceFormulaRecalculation(true);
    }

    public static byte[] toBytes(Workbook wb) throws IOException {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        wb.write(bos);
        return bos.toByteArray();
    }

    /** Ghi workbook ra response dạng .xlsx (tự thêm đuôi .xlsx nếu thiếu, tên file hỗ trợ Unicode). */
    public static void writeXlsx(Workbook wb, HttpServletResponse response, String fileName) throws IOException {
        response.setContentType(XLSX_CONTENT_TYPE);
        response.setHeader("Content-Disposition", contentDisposition(fileName));
        wb.write(response.getOutputStream());
    }

    /** Header Content-Disposition cho file .xlsx (RFC 5987, giữ được tên tiếng Việt). */
    public static String contentDisposition(String fileName) {
        String name = xlsxFileName(fileName);
        try {
            String encoded = URLEncoder.encode(name, StandardCharsets.UTF_8.name()).replace("+", "%20");
            return "attachment; filename=\"" + encoded + "\"; filename*=UTF-8''" + encoded;
        } catch (IOException e) {
            return "attachment; filename=\"report.xlsx\"";
        }
    }

    /** Chuẩn hoá tên file kết quả về đuôi .xlsx. */
    public static String xlsxFileName(String fileName) {
        String name = (fileName == null || fileName.trim().isEmpty()) ? "report" : fileName.trim();
        String lower = name.toLowerCase();
        if (lower.endsWith(".xlsx")) {
            return name;
        }
        if (lower.endsWith(".xls")) {
            return name.substring(0, name.length() - 4) + ".xlsx";
        }
        return name + ".xlsx";
    }

    private static String templatePath(String templateName) {
        String name = templateName == null ? "" : templateName.trim();
        if (name.toLowerCase().endsWith(".xlsx")) {
            name = name.substring(0, name.length() - 5);
        } else if (name.toLowerCase().endsWith(".xls")) {
            name = name.substring(0, name.length() - 4);
        }
        // Chặn path traversal: tên mẫu chỉ gồm chữ, số, '_', '-'
        if (!name.matches("[A-Za-z0-9_\\-]+")) {
            throw new IllegalArgumentException("Tên file mẫu không hợp lệ: " + templateName);
        }
        return TEMPLATE_DIR + name + ".xlsx";
    }

    // ------------------------------------------------------------------ Biểu thức

    private StandardEvaluationContext buildContext() {
        StandardEvaluationContext ctx = new StandardEvaluationContext();
        ctx.setPropertyAccessors(Arrays.<PropertyAccessor>asList(
                new LenientMapAccessor(), new ReflectivePropertyAccessor(), new NullPropertyAccessor()));
        ctx.setOperatorOverloader(new NullSafeOperatorOverloader());
        // Không cho phép T(...) trong file mẫu (tránh gọi class tuỳ ý)
        ctx.setTypeLocator(typeName -> {
            throw new SpelEvaluationException(SpelMessage.TYPE_NOT_FOUND, typeName);
        });
        return ctx;
    }

    private Object evaluate(EvaluationContext ctx, String jexl, Scope scope) {
        Expression expr = expressionCache.computeIfAbsent(jexl, key -> {
            try {
                return parser.parseExpression(toSpel(key));
            } catch (Exception e) {
                log.warn("Không parse được biểu thức trong file mẫu: ${{}} - {}", key, e.getMessage());
                return NULL_EXPR;
            }
        });
        if (expr == NULL_EXPR) {
            return null;
        }
        try {
            return normalizeValue(expr.getValue(ctx, scope));
        } catch (Exception e) {
            log.debug("Lỗi tính biểu thức ${{}}: {}", jexl, e.getMessage());
            return null;
        }
    }

    private boolean evaluateBoolean(EvaluationContext ctx, String jexl, Scope scope) {
        Object v = evaluate(ctx, stripBraces(jexl), scope);
        if (v instanceof Boolean) {
            return (Boolean) v;
        }
        if (v instanceof Number) {
            return ((Number) v).doubleValue() != 0;
        }
        if (v instanceof String) {
            return "true".equalsIgnoreCase(((String) v).trim());
        }
        return false;
    }

    /**
     * Chuyển biểu thức JEXL (jXLS 1.x) sang SpEL: thêm safe-navigation {@code ?.} cho truy cập thuộc tính
     * (JEXL trả null khi đối tượng null), {@code =} → {@code ==}, {@code map[bien]} → tra theo giá trị biến.
     * Các toán tử chữ {@code eq/ne/lt/gt/le/ge/and/or/not/div/mod} SpEL hỗ trợ sẵn.
     */
    static String toSpel(String jexl) {
        StringBuilder out = new StringBuilder(jexl.length() + 16);
        char quote = 0;
        int n = jexl.length();
        for (int i = 0; i < n; i++) {
            char c = jexl.charAt(i);
            if (quote != 0) {
                out.append(c);
                if (c == quote) {
                    quote = 0;
                }
                continue;
            }
            if (c == '\'' || c == '"') {
                quote = c;
                out.append(c);
                continue;
            }
            if (c == '.' && i + 1 < n && (Character.isLetter(jexl.charAt(i + 1)) || jexl.charAt(i + 1) == '_')) {
                char prev = out.length() == 0 ? ' ' : out.charAt(out.length() - 1);
                if ((Character.isLetterOrDigit(prev) || prev == '_' || prev == ']' || prev == ')') && prev != '?') {
                    out.append("?.");
                    continue;
                }
            }
            if (c == '=') {
                char prev = i > 0 ? jexl.charAt(i - 1) : ' ';
                char next = i + 1 < n ? jexl.charAt(i + 1) : ' ';
                if (prev != '=' && prev != '!' && prev != '<' && prev != '>' && next != '=') {
                    out.append("==");
                    continue;
                }
            }
            out.append(c);
        }
        // map[bien] → map[#root['bien']] (SpEL hiểu định danh trần trong [] là key chữ cố định)
        Matcher m = BARE_INDEX_PATTERN.matcher(out.toString());
        StringBuffer sb = new StringBuffer();
        while (m.find()) {
            m.appendReplacement(sb, Matcher.quoteReplacement("[#root['" + m.group(1) + "']]"));
        }
        m.appendTail(sb);
        return sb.toString();
    }

    private static String stripBraces(String expr) {
        String s = expr == null ? "" : expr.trim();
        if (s.startsWith("${") && s.endsWith("}")) {
            return s.substring(2, s.length() - 1);
        }
        return s;
    }

    /** Chuẩn hoá giá trị số từ DB (BigDecimal...) về Double để phép chia không bị làm tròn số nguyên như SpEL. */
    static Object normalizeValue(Object v) {
        if (v instanceof BigDecimal || v instanceof Long || v instanceof Short || v instanceof Byte
                || v instanceof Float || v instanceof java.math.BigInteger) {
            return ((Number) v).doubleValue();
        }
        if (v instanceof Clob) {
            return clobToString((Clob) v);
        }
        return v;
    }

    private static String clobToString(Clob clob) {
        try (Reader reader = clob.getCharacterStream()) {
            StringBuilder sb = new StringBuilder();
            char[] buf = new char[2048];
            int len;
            while ((len = reader.read(buf)) > 0) {
                sb.append(buf, 0, len);
            }
            return sb.toString();
        } catch (Exception e) {
            return null;
        }
    }

    /** Phạm vi biến: tra cứu theo chuỗi cha (biến vòng lặp che biến ngoài), key không có → null. */
    static final class Scope extends HashMap<String, Object> {
        private static final long serialVersionUID = 1L;
        private final Scope parent;

        Scope(Scope parent) {
            this.parent = parent;
        }

        @Override
        public Object get(Object key) {
            if (super.containsKey(key)) {
                return super.get(key);
            }
            return parent == null ? null : parent.get(key);
        }

        @Override
        public boolean containsKey(Object key) {
            return true;
        }
    }

    /** Trạng thái vòng lặp cho varStatus ({@code ${i.index}}). */
    public static final class LoopStatus {
        private final int index;
        private final int count;

        LoopStatus(int index, int count) {
            this.index = index;
            this.count = count;
        }

        public int getIndex() {
            return index;
        }

        public int getCount() {
            return count;
        }

        public boolean isFirst() {
            return index == 0;
        }

        public boolean isLast() {
            return index == count - 1;
        }
    }

    /** Đọc thuộc tính của Map theo key; key không tồn tại → null (giống JEXL) thay vì lỗi. */
    static final class LenientMapAccessor implements PropertyAccessor {
        @Override
        public Class<?>[] getSpecificTargetClasses() {
            return new Class<?>[]{Map.class};
        }

        @Override
        public boolean canRead(EvaluationContext context, Object target, String name) {
            return target instanceof Map;
        }

        @Override
        public TypedValue read(EvaluationContext context, Object target, String name) throws AccessException {
            if (!(target instanceof Map)) {
                throw new AccessException("Không phải Map"); // accessor cache cũ → để SpEL chọn lại
            }
            Map<?, ?> map = (Map<?, ?>) target;
            Object v = map.get(name);
            if (v == null && !(map instanceof Scope) && !map.containsKey(name)) {
                // Key DB thường viết hoa: thử thêm dạng viết hoa khi file mẫu dùng chữ thường
                v = map.get(name.toUpperCase());
            }
            return new TypedValue(normalizeValue(v));
        }

        @Override
        public boolean canWrite(EvaluationContext context, Object target, String name) {
            return false;
        }

        @Override
        public void write(EvaluationContext context, Object target, String name, Object newValue)
                throws AccessException {
            throw new AccessException("Read-only");
        }
    }

    /** Accessor cuối cùng: thuộc tính không đọc được → null (VD {@code ${list.FIELD}} trên List). */
    static final class NullPropertyAccessor implements PropertyAccessor {
        @Override
        public Class<?>[] getSpecificTargetClasses() {
            return null;
        }

        @Override
        public boolean canRead(EvaluationContext context, Object target, String name) {
            return true;
        }

        @Override
        public TypedValue read(EvaluationContext context, Object target, String name) throws AccessException {
            // SpEL cache accessor theo node biểu thức và không gọi lại canRead(): nếu lần này đối tượng đọc được
            // (Map/bean) thì báo lỗi để SpEL chọn lại accessor phù hợp thay vì trả null sai.
            if (target instanceof Map || REFLECTIVE.canRead(context, target, name)) {
                throw new AccessException("Thử lại với accessor khác");
            }
            return TypedValue.NULL;
        }

        private static final ReflectivePropertyAccessor REFLECTIVE = new ReflectivePropertyAccessor();

        @Override
        public boolean canWrite(EvaluationContext context, Object target, String name) {
            return false;
        }

        @Override
        public void write(EvaluationContext context, Object target, String name, Object newValue)
                throws AccessException {
            throw new AccessException("Read-only");
        }
    }

    /** Phép toán số học với null: coi null = 0 (giống JEXL), chia cho 0 → null (ô trống). */
    static final class NullSafeOperatorOverloader implements OperatorOverloader {
        @Override
        public boolean overridesOperation(Operation operation, Object left, Object right) {
            if (operation == Operation.POWER) {
                return false;
            }
            boolean leftOk = left == null || left instanceof Number;
            boolean rightOk = right == null || right instanceof Number;
            return (left == null || right == null) && leftOk && rightOk;
        }

        @Override
        public Object operate(Operation operation, Object left, Object right) {
            double a = left == null ? 0d : ((Number) left).doubleValue();
            double b = right == null ? 0d : ((Number) right).doubleValue();
            switch (operation) {
                case ADD:
                    return a + b;
                case SUBTRACT:
                    return a - b;
                case MULTIPLY:
                    return a * b;
                case DIVIDE:
                    return b == 0 ? null : a / b;
                case MODULUS:
                    return b == 0 ? null : a % b;
                default:
                    return null;
            }
        }
    }

    // ------------------------------------------------------------------ Xử lý sheet

    /** Đường đi vòng lặp của 1 ô (id vòng lặp + chỉ số lần lặp) – dùng để dời tham chiếu công thức. */
    private static final class Path {
        static final Path ROOT = new Path(new int[0], new int[0]);
        final int[] loopIds;
        final int[] indexes;
        final String key;

        Path(int[] loopIds, int[] indexes) {
            this.loopIds = loopIds;
            this.indexes = indexes;
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < loopIds.length; i++) {
                sb.append(loopIds[i]).append(':').append(indexes[i]).append('/');
            }
            this.key = sb.toString();
        }

        Path child(int loopId, int index) {
            int[] ids = Arrays.copyOf(loopIds, loopIds.length + 1);
            int[] idx = Arrays.copyOf(indexes, indexes.length + 1);
            ids[loopIds.length] = loopId;
            idx[indexes.length] = index;
            return new Path(ids, idx);
        }

        Path prefix(int len) {
            return new Path(Arrays.copyOf(loopIds, len), Arrays.copyOf(indexes, len));
        }

        boolean compatibleWith(Path other) {
            for (int i = 0; i < loopIds.length; i++) {
                for (int j = 0; j < other.loopIds.length; j++) {
                    if (loopIds[i] == other.loopIds[j] && indexes[i] != other.indexes[j]) {
                        return false;
                    }
                }
            }
            return true;
        }
    }

    /**
     * Vị trí ô kết quả. Lưu chỉ số (không lưu đối tượng Cell) vì XSSFSheet.shiftRows không giữ nguyên đối tượng
     * Row/Cell; dòng đã xử lý không bị dời nữa (xử lý từ trên xuống, chỉ chèn/xoá phía dưới) nên chỉ số ổn định.
     */
    private static final class CellOrigin {
        final int row;
        final int col;
        final Path path;

        CellOrigin(int row, int col, Path path) {
            this.row = row;
            this.col = col;
            this.path = path;
        }
    }

    private static final class PendingFormula {
        final int row;
        final int col;
        final String formula;
        final Path path;

        PendingFormula(int row, int col, String formula, Path path) {
            this.row = row;
            this.col = col;
            this.formula = formula;
            this.path = path;
        }
    }

    private static final class Tag {
        final boolean forEach;
        final Map<String, String> attrs;

        Tag(boolean forEach, Map<String, String> attrs) {
            this.forEach = forEach;
            this.attrs = attrs;
        }
    }

    /** Bản chụp 1 ô của dòng mẫu (dùng khi lặp theo cột). */
    private static final class CellSnap {
        final CellStyle style;
        final CellType type;
        final String text;
        final double number;
        final boolean bool;

        CellSnap(Cell c) {
            this.style = c.getCellStyle();
            this.type = c.getCellType();
            this.text = type == CellType.STRING ? c.getStringCellValue() : null;
            this.number = type == CellType.NUMERIC ? c.getNumericCellValue() : 0;
            this.bool = type == CellType.BOOLEAN && c.getBooleanCellValue();
        }
    }

    private static final class OutCell {
        final CellSnap snap;
        final Scope scope;
        final Path path;
        final int templateCol;

        OutCell(CellSnap snap, Scope scope, Path path, int templateCol) {
            this.snap = snap;
            this.scope = scope;
            this.path = path;
            this.templateCol = templateCol;
        }
    }

    private final class SheetRenderer {
        private final Sheet sheet;
        private final StandardEvaluationContext ctx;
        private final Scope rootScope;
        /**
         * Dòng mẫu gốc theo chỉ số dòng hiện tại (kể cả dòng nhân bản), -1 = dòng chèn chưa có nội dung.
         * Tự cập nhật mỗi lần chèn/xoá/sao chép dòng (không dùng đối tượng Row vì shiftRows không giữ nguyên).
         */
        private final List<Integer> rowOrigins = new ArrayList<>();
        private final Map<Long, List<CellOrigin>> originsByTemplateCell = new HashMap<>();
        private final Map<String, CellOrigin> originByPath = new HashMap<>();
        private final List<PendingFormula> formulas = new ArrayList<>();
        /** Kế hoạch xử lý theo dòng mẫu gốc (dòng nhân bản dùng chung, khỏi đọc lại toàn bộ ô). */
        private final Map<Integer, RowPlan> plans = new HashMap<>();
        /** Ô mẫu (góc vùng) được công thức tham chiếu – chỉ những ô này cần ghi nhận vị trí kết quả. */
        private final java.util.Set<Long> referencedCells = new java.util.HashSet<>();

        SheetRenderer(Sheet sheet, StandardEvaluationContext ctx, Scope rootScope) {
            this.sheet = sheet;
            this.ctx = ctx;
            this.rootScope = rootScope;
        }

        void render() {
            boolean hasTemplateSyntax = false;
            for (int i = 0; i <= sheet.getLastRowNum(); i++) {
                rowOrigins.add(i);
            }
            for (Row row : sheet) {
                for (Cell cell : row) {
                    if (cell.getCellType() == CellType.FORMULA) {
                        // Chuyển công thức gốc thành $[...] để tự dời tham chiếu như công thức jXLS
                        String f = cell.getCellFormula();
                        CellStyle style = cell.getCellStyle();
                        cell.setBlank();
                        cell.setCellValue("$[" + f + "]");
                        cell.setCellStyle(style);
                        collectReferences(f);
                        hasTemplateSyntax = true;
                    } else if (cell.getCellType() == CellType.STRING) {
                        String v = cell.getStringCellValue();
                        if (v.contains("$[")) {
                            collectReferences(v);
                        }
                        if (v.contains("${") || v.contains("<jx:") || v.contains("$[")) {
                            hasTemplateSyntax = true;
                        }
                    }
                }
            }
            if (!hasTemplateSyntax) {
                return;
            }
            processRows(0, sheet.getLastRowNum(), rootScope, Path.ROOT);
            applyFormulas();
        }

        /** Ghi nhận các ô (góc vùng) mà công thức mẫu tham chiếu tới. */
        private void collectReferences(String formulaText) {
            String[] parts = formulaText.split("\"", -1);
            for (int p = 0; p < parts.length; p += 2) {
                Matcher m = REF_PATTERN.matcher(parts[p]);
                while (m.find()) {
                    int c1 = CellReference.convertColStringToIndex(m.group(2));
                    int r1 = Integer.parseInt(m.group(4)) - 1;
                    referencedCells.add(((long) r1 << 16) | c1);
                    if (m.group(6) != null) {
                        int c2 = CellReference.convertColStringToIndex(m.group(6));
                        int r2 = Integer.parseInt(m.group(8)) - 1;
                        referencedCells.add(((long) r2 << 16) | c2);
                    }
                }
            }
        }

        /** Kế hoạch xử lý của dòng (dòng chưa xử lý luôn giống hệt dòng mẫu gốc nên dùng cache theo dòng gốc). */
        private RowPlan planFor(Row row) {
            int origin = originRow(row.getRowNum());
            RowPlan plan = origin >= 0 ? plans.get(origin) : null;
            if (plan == null) {
                plan = new RowPlan(row, origin);
                if (origin >= 0) {
                    plans.put(origin, plan);
                }
            }
            return plan;
        }

        /** Phân tích 1 dòng mẫu: thẻ block, thẻ lặp theo cột, các cột chứa biểu thức/công thức, các cột được tham chiếu. */
        private final class RowPlan {
            final Tag blockTag;
            final boolean inlineTag;
            final int forEachNet;
            final int ifNet;
            final int[] activeCols;
            final int[] referencedCols;

            RowPlan(Row row, int origin) {
                int feNet = 0;
                int iNet = 0;
                Tag firstForEach = null;
                Tag firstIf = null;
                boolean inline = false;
                List<Integer> active = new ArrayList<>();
                List<Integer> refs = new ArrayList<>();
                for (Cell cell : row) {
                    int col = cell.getColumnIndex();
                    if (origin >= 0 && referencedCells.contains(((long) origin << 16) | col)) {
                        refs.add(col);
                    }
                    String text = cellText(cell);
                    if (text == null) {
                        continue;
                    }
                    String t = text.trim();
                    if (t.startsWith(FOR_EACH_OPEN)) {
                        feNet++;
                        inline = true;
                        if (firstForEach == null) {
                            firstForEach = new Tag(true, parseAttrs(t));
                        }
                    } else if (t.startsWith(FOR_EACH_CLOSE)) {
                        feNet--;
                    } else if (t.startsWith(IF_OPEN)) {
                        iNet++;
                        inline = true;
                        if (firstIf == null) {
                            firstIf = new Tag(false, parseAttrs(t));
                        }
                    } else if (t.startsWith(IF_CLOSE)) {
                        iNet--;
                    } else if (text.contains("${") || text.contains("$[")) {
                        active.add(col);
                    }
                }
                this.forEachNet = feNet;
                this.ifNet = iNet;
                this.blockTag = feNet > 0 ? firstForEach : (iNet > 0 ? firstIf : null);
                this.inlineTag = inline;
                this.activeCols = active.stream().mapToInt(Integer::intValue).toArray();
                this.referencedCols = refs.stream().mapToInt(Integer::intValue).toArray();
            }
        }

        /** Xử lý các dòng [start, end]; trả về số dòng tăng/giảm sau khi xử lý. */
        private int processRows(int start, int end, Scope scope, Path path) {
            int r = start;
            int curEnd = end;
            while (r <= curEnd) {
                Row row = sheet.getRow(r);
                if (row == null) {
                    r++;
                    continue;
                }
                RowPlan plan = planFor(row);
                Tag tag = plan.blockTag;
                if (tag == null) {
                    processPlainRow(row, plan, scope, path);
                    r++;
                    continue;
                }
                int close = findBlockClose(r, curEnd, tag.forEach);
                if (close < 0) {
                    log.warn("File mẫu sheet '{}' dòng {}: thiếu thẻ đóng {}", sheet.getSheetName(), r + 1,
                            tag.forEach ? FOR_EACH_CLOSE : IF_CLOSE);
                    deleteRows(r, 1);
                    curEnd--;
                    continue;
                }
                int blockRows = close - r + 1;
                int produced = tag.forEach ? expandForEach(tag, r, close, scope, path) : expandIf(tag, r, close, scope, path);
                curEnd += produced - blockRows;
                r += produced;
            }
            return curEnd - end;
        }

        private int expandForEach(Tag tag, int open, int close, Scope scope, Path path) {
            int loopId = originRow(open) + 1;
            List<Object> items = toList(evaluate(ctx, stripBraces(tag.attrs.get("items")), scope));
            String var = tag.attrs.get("var");
            String varStatus = tag.attrs.get("varStatus");
            String select = tag.attrs.get("select");
            if (select != null && !select.trim().isEmpty()) {
                List<Object> filtered = new ArrayList<>();
                for (Object item : items) {
                    Scope s = new Scope(scope);
                    if (var != null) {
                        s.put(var, item);
                    }
                    if (evaluateBoolean(ctx, select, s)) {
                        filtered.add(item);
                    }
                }
                items = filtered;
            }

            // Chụp thân block + phần đuôi vào bộ nhớ, cắt khỏi sheet rồi chỉ ghi nối tiếp (append) từng lần lặp:
            // XSSF chèn dòng vào giữa sheet tốn O(n) mỗi lần nên tránh chèn giữa để không bị O(n²) khi dữ liệu lớn.
            Detached block = detach(open, close);
            int n = items.size();
            int pos = open;
            for (int k = 0; k < n && !block.body.isEmpty(); k++) {
                Scope child = new Scope(scope);
                if (var != null) {
                    child.put(var, items.get(k));
                }
                if (varStatus != null) {
                    child.put(varStatus, new LoopStatus(k, n));
                }
                emitRows(block.body, block.bodyRegions, pos);
                int bodyLen = block.body.size();
                int delta = processRows(pos, pos + bodyLen - 1, child, path.child(loopId, k));
                pos += bodyLen + delta;
            }
            emitRows(block.tail, block.tailRegions, pos);
            return pos - open;
        }

        private int expandIf(Tag tag, int open, int close, Scope scope, Path path) {
            boolean cond = evaluateBoolean(ctx, tag.attrs.get("test"), scope);
            Detached block = detach(open, close);
            int pos = open;
            if (cond && !block.body.isEmpty()) {
                emitRows(block.body, block.bodyRegions, pos);
                int bodyLen = block.body.size();
                pos += bodyLen + processRows(pos, pos + bodyLen - 1, scope, path);
            }
            emitRows(block.tail, block.tailRegions, pos);
            return pos - open;
        }

        private int findBlockClose(int open, int end, boolean forEach) {
            int depth = 0;
            for (int r = open; r <= end; r++) {
                Row row = sheet.getRow(r);
                if (row == null) {
                    continue;
                }
                RowPlan plan = planFor(row);
                depth += forEach ? plan.forEachNet : plan.ifNet;
                if (depth <= 0 && r > open) {
                    return r;
                }
            }
            return -1;
        }

        /** Dòng thường: tính biểu thức từng ô, xử lý lặp theo cột nếu có. */
        private void processPlainRow(Row row, RowPlan plan, Scope scope, Path path) {
            int templateRow = originRow(row.getRowNum());
            if (!plan.inlineTag) {
                // Chỉ ghi nhận vị trí các ô được công thức tham chiếu và chỉ tính các ô có biểu thức
                for (int col : plan.referencedCols) {
                    Cell cell = row.getCell(col);
                    if (cell != null) {
                        registerOrigin(cell, path, templateRow, col);
                    }
                }
                for (int col : plan.activeCols) {
                    Cell cell = row.getCell(col);
                    if (cell != null) {
                        renderCell(cell, scope, path);
                    }
                }
                return;
            }

            // Lặp theo cột: chụp lại các ô, xoá dòng rồi ghi lại theo kết quả mở rộng
            int minCol = row.getFirstCellNum();
            int maxCol = row.getLastCellNum() - 1;
            CellSnap[] snaps = new CellSnap[maxCol - minCol + 1];
            for (Cell cell : row) {
                snaps[cell.getColumnIndex() - minCol] = new CellSnap(cell);
            }
            List<OutCell> outs = new ArrayList<>();
            expandColumns(snaps, 0, snaps.length, minCol, templateRow, scope, path, outs);
            List<Cell> existing = new ArrayList<>();
            for (Cell cell : row) {
                existing.add(cell);
            }
            for (Cell cell : existing) {
                row.removeCell(cell);
            }
            for (int i = 0; i < outs.size(); i++) {
                OutCell oc = outs.get(i);
                if (oc.snap == null) {
                    continue;
                }
                Cell cell = row.createCell(minCol + i);
                cell.setCellStyle(oc.snap.style);
                if (templateRow >= 0 && referencedCells.contains(((long) templateRow << 16) | oc.templateCol)) {
                    registerOrigin(cell, oc.path, templateRow, oc.templateCol);
                }
                switch (oc.snap.type) {
                    case STRING:
                        if (oc.snap.text.contains("${") || oc.snap.text.contains("$[")) {
                            renderText(cell, oc.snap.text, oc.scope, oc.path);
                        } else {
                            cell.setCellValue(oc.snap.text);
                        }
                        break;
                    case NUMERIC:
                        cell.setCellValue(oc.snap.number);
                        break;
                    case BOOLEAN:
                        cell.setCellValue(oc.snap.bool);
                        break;
                    default:
                        break;
                }
            }
        }

        private void expandColumns(CellSnap[] snaps, int from, int to, int minCol, int templateRow, Scope scope,
                                   Path path, List<OutCell> outs) {
            int i = from;
            while (i < to) {
                CellSnap s = snaps[i];
                String t = (s != null && s.text != null) ? s.text.trim() : "";
                boolean isForEach = t.startsWith(FOR_EACH_OPEN);
                boolean isIf = t.startsWith(IF_OPEN);
                if (!isForEach && !isIf) {
                    outs.add(new OutCell(s, scope, path, minCol + i));
                    i++;
                    continue;
                }
                int close = findColumnClose(snaps, i, to, isForEach);
                if (close < 0) {
                    i++; // thẻ hỏng: bỏ qua ô thẻ
                    continue;
                }
                Map<String, String> attrs = parseAttrs(t);
                if (isIf) {
                    if (evaluateBoolean(ctx, attrs.get("test"), scope)) {
                        expandColumns(snaps, i + 1, close, minCol, templateRow, scope, path, outs);
                    }
                } else {
                    int loopId = -((templateRow + 1) * 20000 + minCol + i + 1);
                    List<Object> items = toList(evaluate(ctx, stripBraces(attrs.get("items")), scope));
                    String var = attrs.get("var");
                    String varStatus = attrs.get("varStatus");
                    String select = attrs.get("select");
                    int k = 0;
                    for (Object item : items) {
                        Scope child = new Scope(scope);
                        if (var != null) {
                            child.put(var, item);
                        }
                        if (select != null && !select.trim().isEmpty() && !evaluateBoolean(ctx, select, child)) {
                            continue;
                        }
                        if (varStatus != null) {
                            child.put(varStatus, new LoopStatus(k, items.size()));
                        }
                        expandColumns(snaps, i + 1, close, minCol, templateRow, child, path.child(loopId, k), outs);
                        k++;
                    }
                }
                i = close + 1;
            }
        }

        private int findColumnClose(CellSnap[] snaps, int open, int to, boolean forEach) {
            String openTag = forEach ? FOR_EACH_OPEN : IF_OPEN;
            String closeTag = forEach ? FOR_EACH_CLOSE : IF_CLOSE;
            int depth = 0;
            for (int i = open; i < to; i++) {
                String t = (snaps[i] != null && snaps[i].text != null) ? snaps[i].text.trim() : "";
                if (t.startsWith(openTag)) {
                    depth++;
                } else if (t.startsWith(closeTag)) {
                    depth--;
                    if (depth == 0) {
                        return i;
                    }
                }
            }
            return -1;
        }

        /** Tính giá trị 1 ô: biểu thức đơn (giữ kiểu), text nội suy, hoặc công thức $[...]. */
        private void renderCell(Cell cell, Scope scope, Path path) {
            if (cell.getCellType() != CellType.STRING) {
                return;
            }
            renderText(cell, cell.getStringCellValue(), scope, path);
        }

        /** Ghi kết quả của nội dung mẫu {@code text} vào ô. */
        private void renderText(Cell cell, String text, Scope scope, Path path) {
            if (text == null || text.isEmpty()) {
                return;
            }
            String trimmed = text.trim();
            if (trimmed.startsWith("$[") && trimmed.endsWith("]")) {
                String formula = trimmed.substring(2, trimmed.length() - 1);
                if (formula.contains("${")) {
                    formula = interpolate(formula, scope);
                }
                formulas.add(new PendingFormula(cell.getRowIndex(), cell.getColumnIndex(), formula, path));
                return;
            }
            if (!text.contains("${")) {
                if (cell.getCellType() == CellType.BLANK) {
                    cell.setCellValue(text); // ô tạo mới khi lặp theo cột
                }
                return;
            }
            String single = singleExpression(trimmed);
            if (single != null) {
                writeValue(cell, evaluate(ctx, single, scope));
            } else {
                cell.setCellValue(interpolate(text, scope));
            }
        }

        private void registerOrigin(Cell cell, Path path, int templateRow, int templateCol) {
            if (templateRow < 0) {
                return;
            }
            long key = ((long) templateRow << 16) | templateCol;
            CellOrigin origin = new CellOrigin(cell.getRowIndex(), cell.getColumnIndex(), path);
            originsByTemplateCell.computeIfAbsent(key, k -> new ArrayList<>()).add(origin);
            originByPath.put(key + "|" + path.key, origin);
        }

        private String interpolate(String text, Scope scope) {
            StringBuilder sb = new StringBuilder();
            int i = 0;
            while (i < text.length()) {
                int start = text.indexOf("${", i);
                if (start < 0) {
                    sb.append(text, i, text.length());
                    break;
                }
                int end = findExpressionEnd(text, start + 2);
                if (end < 0) {
                    sb.append(text, i, text.length());
                    break;
                }
                sb.append(text, i, start);
                sb.append(formatText(evaluate(ctx, text.substring(start + 2, end), scope)));
                i = end + 1;
            }
            return sb.toString();
        }

        // -------------------------------------------------------------- Công thức

        private void applyFormulas() {
            for (PendingFormula pf : formulas) {
                Row row = sheet.getRow(pf.row);
                Cell cell = row == null ? null : row.getCell(pf.col);
                if (cell == null) {
                    continue;
                }
                // Ưu tiên danh sách vùng rời (VD SUM(B3:B5,B9:B10) giống jXLS); nếu vị trí đó không cho phép
                // danh sách (VD phép chia) thì dùng vùng bao.
                String fixed = rewriteReferences(pf.formula, pf.path, false);
                try {
                    cell.setCellFormula(fixed);
                } catch (Exception e) {
                    String boxed = rewriteReferences(pf.formula, pf.path, true);
                    try {
                        cell.setCellFormula(boxed);
                    } catch (Exception e2) {
                        log.warn("Công thức không hợp lệ tại {}!{}: {} ({})", sheet.getSheetName(),
                                cell.getAddress(), boxed, e2.getMessage());
                        cell.setCellValue(boxed);
                    }
                }
            }
        }

        private String rewriteReferences(String formula, Path path, boolean boxOnly) {
            // Bỏ qua phần nằm trong chuỗi "..."
            StringBuilder out = new StringBuilder();
            String[] parts = formula.split("\"", -1);
            for (int p = 0; p < parts.length; p++) {
                if (p > 0) {
                    out.append('"');
                }
                if (p % 2 == 1) {
                    out.append(parts[p]);
                    continue;
                }
                Matcher m = REF_PATTERN.matcher(parts[p]);
                StringBuffer sb = new StringBuffer();
                while (m.find()) {
                    m.appendReplacement(sb, Matcher.quoteReplacement(resolveReference(m, path, boxOnly)));
                }
                m.appendTail(sb);
                out.append(sb);
            }
            return out.toString();
        }

        private String resolveReference(Matcher m, Path path, boolean boxOnly) {
            int c1 = CellReference.convertColStringToIndex(m.group(2));
            int r1 = Integer.parseInt(m.group(4)) - 1;
            boolean isRange = m.group(6) != null;
            int c2 = isRange ? CellReference.convertColStringToIndex(m.group(6)) : c1;
            int r2 = isRange ? Integer.parseInt(m.group(8)) - 1 : r1;
            String a1 = m.group(1);
            String b1 = m.group(3);
            String a2 = isRange ? m.group(5) : m.group(1);
            String b2 = isRange ? m.group(7) : m.group(3);

            List<int[]> rects = collectRects(r1, c1, r2, c2, path);
            if (rects.isEmpty()) {
                return "0";
            }
            if (boxOnly || rects.size() == 1) {
                int top = Integer.MAX_VALUE;
                int left = Integer.MAX_VALUE;
                int bottom = -1;
                int right = -1;
                for (int[] rc : rects) {
                    top = Math.min(top, rc[0]);
                    left = Math.min(left, rc[1]);
                    bottom = Math.max(bottom, rc[2]);
                    right = Math.max(right, rc[3]);
                }
                return formatRect(new int[]{top, left, bottom, right}, a1, b1, a2, b2, isRange);
            }
            StringBuilder sb = new StringBuilder();
            for (int[] rc : rects) {
                if (sb.length() > 0) {
                    sb.append(',');
                }
                sb.append(formatRect(rc, a1, b1, a2, b2, false));
            }
            return sb.toString();
        }

        private String formatRect(int[] rc, String a1, String b1, String a2, String b2, boolean forceRange) {
            String first = ref(a1, rc[1], b1, rc[0]);
            if (!forceRange && rc[0] == rc[2] && rc[1] == rc[3]) {
                return first;
            }
            return first + ":" + ref(a2, rc[3], b2, rc[2]);
        }

        /**
         * Các vùng [top, left, bottom, right] hiện tại tương ứng với tham chiếu mẫu (r1,c1):(r2,c2) trong ngữ cảnh
         * lặp của công thức: cùng lần lặp/phạm vi ngoài → 1 vùng; ô thuộc vòng lặp sâu hơn → mỗi lần lặp 1 vùng,
         * các vùng liền kề được gộp lại.
         */
        private List<int[]> collectRects(int r1, int c1, int r2, int c2, Path path) {
            long startKey = ((long) r1 << 16) | c1;
            long endKey = ((long) r2 << 16) | c2;
            CellOrigin startHit = locateExact(startKey, path);
            CellOrigin endHit = startKey == endKey ? startHit : locateExact(endKey, path);
            List<int[]> rects = new ArrayList<>();
            if (startHit != null && endHit != null) {
                rects.add(new int[]{Math.min(startHit.row, endHit.row), Math.min(startHit.col, endHit.col),
                        Math.max(startHit.row, endHit.row), Math.max(startHit.col, endHit.col)});
                return rects;
            }
            Map<String, CellOrigin> starts = compatibleOrigins(startKey, path);
            Map<String, CellOrigin> ends = startKey == endKey ? starts : compatibleOrigins(endKey, path);
            if (startHit != null) {
                starts.put(startHit.path.key, startHit);
            }
            if (endHit != null) {
                ends.put(endHit.path.key, endHit);
            }
            boolean paired = true;
            for (Map.Entry<String, CellOrigin> e : starts.entrySet()) {
                CellOrigin s = e.getValue();
                CellOrigin en = ends.get(e.getKey());
                if (en == null) {
                    paired = false;
                    break;
                }
                rects.add(new int[]{Math.min(s.row, en.row), Math.min(s.col, en.col),
                        Math.max(s.row, en.row), Math.max(s.col, en.col)});
            }
            if (!paired || starts.size() != ends.size()) {
                // Ô đầu/cuối vùng thuộc các vòng lặp khác nhau → lấy vùng bao
                rects.clear();
                int top = Integer.MAX_VALUE;
                int left = Integer.MAX_VALUE;
                int bottom = -1;
                int right = -1;
                List<CellOrigin> all = new ArrayList<>(starts.values());
                all.addAll(ends.values());
                for (CellOrigin co : all) {
                    top = Math.min(top, co.row);
                    left = Math.min(left, co.col);
                    bottom = Math.max(bottom, co.row);
                    right = Math.max(right, co.col);
                }
                if (bottom >= 0) {
                    rects.add(new int[]{top, left, bottom, right});
                }
                return rects;
            }
            return mergeRects(rects);
        }

        /** Ô cùng lần lặp với công thức hoặc ở phạm vi bao ngoài (duy nhất). */
        private CellOrigin locateExact(long key, Path path) {
            for (int len = path.loopIds.length; len >= 0; len--) {
                String pk = len == path.loopIds.length ? path.key : path.prefix(len).key;
                CellOrigin hit = originByPath.get(key + "|" + pk);
                if (hit != null) {
                    return hit;
                }
            }
            return null;
        }

        private Map<String, CellOrigin> compatibleOrigins(long key, Path path) {
            Map<String, CellOrigin> map = new LinkedHashMap<>();
            List<CellOrigin> candidates = originsByTemplateCell.get(key);
            if (candidates != null) {
                for (CellOrigin co : candidates) {
                    if (co.path.compatibleWith(path)) {
                        map.put(co.path.key, co);
                    }
                }
            }
            return map;
        }

        /** Gộp các vùng liền kề theo chiều dọc rồi chiều ngang. */
        private List<int[]> mergeRects(List<int[]> rects) {
            List<int[]> list = new ArrayList<>(rects);
            list.sort((x, y) -> x[1] != y[1] ? x[1] - y[1] : x[3] != y[3] ? x[3] - y[3] : x[0] - y[0]);
            List<int[]> vertical = new ArrayList<>();
            for (int[] rc : list) {
                int[] last = vertical.isEmpty() ? null : vertical.get(vertical.size() - 1);
                if (last != null && last[1] == rc[1] && last[3] == rc[3] && rc[0] <= last[2] + 1) {
                    last[2] = Math.max(last[2], rc[2]);
                } else {
                    vertical.add(new int[]{rc[0], rc[1], rc[2], rc[3]});
                }
            }
            vertical.sort((x, y) -> x[0] != y[0] ? x[0] - y[0] : x[2] != y[2] ? x[2] - y[2] : x[1] - y[1]);
            List<int[]> merged = new ArrayList<>();
            for (int[] rc : vertical) {
                int[] last = merged.isEmpty() ? null : merged.get(merged.size() - 1);
                if (last != null && last[0] == rc[0] && last[2] == rc[2] && rc[1] <= last[3] + 1) {
                    last[3] = Math.max(last[3], rc[3]);
                } else {
                    merged.add(rc);
                }
            }
            return merged;
        }

        private String ref(String colAbs, int col, String rowAbs, int row) {
            return (colAbs == null ? "" : colAbs) + CellReference.convertNumToColString(col)
                    + (rowAbs == null ? "" : rowAbs) + (row + 1);
        }

        // -------------------------------------------------------------- Thao tác dòng

        /** Dòng mẫu gốc của dòng hiện tại rowIdx (-1 nếu là dòng chèn thêm chưa có nội dung). */
        private int originRow(int rowIdx) {
            return rowIdx >= 0 && rowIdx < rowOrigins.size() ? rowOrigins.get(rowIdx) : -1;
        }

        private void setOrigin(int rowIdx, int origin) {
            while (rowOrigins.size() <= rowIdx) {
                rowOrigins.add(-1);
            }
            rowOrigins.set(rowIdx, origin);
        }

        private void deleteRows(int at, int count) {
            if (count <= 0) {
                return;
            }
            int last = at + count - 1;
            for (int i = sheet.getNumMergedRegions() - 1; i >= 0; i--) {
                CellRangeAddress region = sheet.getMergedRegion(i);
                if (region.getFirstRow() >= at && region.getLastRow() <= last) {
                    sheet.removeMergedRegion(i);
                }
            }
            for (int r = at; r <= last; r++) {
                Row row = sheet.getRow(r);
                if (row != null) {
                    sheet.removeRow(row);
                }
            }
            if (last + 1 <= sheet.getLastRowNum()) {
                sheet.shiftRows(last + 1, sheet.getLastRowNum(), -count, true, false);
            }
            for (int i = 0; i < count && at < rowOrigins.size(); i++) {
                rowOrigins.remove(at);
            }
        }

        /**
         * Tách block [open, close] (dòng thẻ mở/đóng) cùng toàn bộ phần đuôi phía sau ra bộ nhớ và cắt khỏi sheet.
         * Sau đó sheet kết thúc ngay trước {@code open} nên mọi dòng ghi lại đều là append (nhanh với XSSF).
         */
        private Detached detach(int open, int close) {
            int last = Math.max(sheet.getLastRowNum(), close);
            Detached d = new Detached();
            d.body = snapshotRows(open + 1, close - 1);
            d.bodyRegions = regionsRelative(open + 1, close - 1);
            d.tail = snapshotRows(close + 1, last);
            d.tailRegions = regionsRelative(close + 1, last);
            for (int i = sheet.getNumMergedRegions() - 1; i >= 0; i--) {
                if (sheet.getMergedRegion(i).getLastRow() >= open) {
                    sheet.removeMergedRegion(i);
                }
            }
            for (int r = last; r >= open; r--) {
                Row row = sheet.getRow(r);
                if (row != null) {
                    sheet.removeRow(row);
                }
            }
            while (rowOrigins.size() > open) {
                rowOrigins.remove(rowOrigins.size() - 1);
            }
            return d;
        }

        private List<RowSnap> snapshotRows(int from, int to) {
            List<RowSnap> list = new ArrayList<>();
            for (int r = from; r <= to; r++) {
                list.add(new RowSnap(sheet.getRow(r), originRow(r)));
            }
            return list;
        }

        /** Vùng gộp ô nằm trọn trong [from, to], toạ độ dòng tính tương đối so với from. */
        private List<CellRangeAddress> regionsRelative(int from, int to) {
            List<CellRangeAddress> list = new ArrayList<>();
            if (to < from) {
                return list;
            }
            for (int i = 0; i < sheet.getNumMergedRegions(); i++) {
                CellRangeAddress region = sheet.getMergedRegion(i);
                if (region.getFirstRow() >= from && region.getLastRow() <= to) {
                    list.add(new CellRangeAddress(region.getFirstRow() - from, region.getLastRow() - from,
                            region.getFirstColumn(), region.getLastColumn()));
                }
            }
            return list;
        }

        /** Ghi lại các dòng đã chụp bắt đầu từ dòng {@code at} (luôn là cuối sheet). */
        private void emitRows(List<RowSnap> rows, List<CellRangeAddress> regions, int at) {
            for (int i = 0; i < rows.size(); i++) {
                RowSnap snap = rows.get(i);
                setOrigin(at + i, snap.origin);
                if (snap.cells == null) {
                    continue;
                }
                Row row = sheet.createRow(at + i);
                if (snap.customHeight) {
                    row.setHeight(snap.height);
                }
                if (snap.zeroHeight) {
                    row.setZeroHeight(true);
                }
                if (snap.rowStyle != null) {
                    row.setRowStyle(snap.rowStyle);
                }
                for (CellData cd : snap.cells) {
                    Cell cell = row.createCell(cd.col);
                    cell.setCellStyle(cd.style);
                    switch (cd.type) {
                        case STRING:
                            if (cd.rich != null) {
                                cell.setCellValue(cd.rich);
                            } else {
                                cell.setCellValue(cd.text);
                            }
                            break;
                        case NUMERIC:
                            cell.setCellValue(cd.number);
                            break;
                        case BOOLEAN:
                            cell.setCellValue(cd.bool);
                            break;
                        case ERROR:
                            cell.setCellErrorValue(cd.error);
                            break;
                        default:
                            break;
                    }
                }
            }
            for (CellRangeAddress region : regions) {
                sheet.addMergedRegionUnsafe(new CellRangeAddress(region.getFirstRow() + at, region.getLastRow() + at,
                        region.getFirstColumn(), region.getLastColumn()));
            }
        }
    }

    /** Block đã tách khỏi sheet: thân block và phần đuôi phía sau (kèm vùng gộp ô tương đối). */
    private static final class Detached {
        List<RowSnap> body;
        List<CellRangeAddress> bodyRegions;
        List<RowSnap> tail;
        List<CellRangeAddress> tailRegions;
    }

    /** Bản chụp 1 dòng (cells == null: dòng trống không tồn tại). */
    private static final class RowSnap {
        final int origin;
        final List<CellData> cells;
        final short height;
        final boolean customHeight;
        final boolean zeroHeight;
        final CellStyle rowStyle;

        RowSnap(Row row, int origin) {
            this.origin = origin;
            if (row == null) {
                this.cells = null;
                this.height = 0;
                this.customHeight = false;
                this.zeroHeight = false;
                this.rowStyle = null;
                return;
            }
            this.cells = new ArrayList<>();
            for (Cell c : row) {
                cells.add(new CellData(c));
            }
            this.height = row.getHeight();
            this.customHeight = row instanceof org.apache.poi.xssf.usermodel.XSSFRow
                    ? ((org.apache.poi.xssf.usermodel.XSSFRow) row).getCTRow().getCustomHeight()
                    : true;
            this.zeroHeight = row.getZeroHeight();
            this.rowStyle = row.isFormatted() ? row.getRowStyle() : null;
        }
    }

    private static final class CellData {
        final int col;
        final CellStyle style;
        final CellType type;
        final String text;
        final RichTextString rich;
        final double number;
        final boolean bool;
        final byte error;

        CellData(Cell c) {
            this.col = c.getColumnIndex();
            this.style = c.getCellStyle();
            this.type = c.getCellType();
            RichTextString rts = type == CellType.STRING ? c.getRichStringCellValue() : null;
            this.text = rts == null ? null : rts.getString();
            // Giữ định dạng nhiều kiểu chữ trong 1 ô (nếu có); ô chứa biểu thức sẽ được ghi đè khi tính toán
            this.rich = rts != null && rts.numFormattingRuns() > 0 ? rts : null;
            this.number = type == CellType.NUMERIC ? c.getNumericCellValue() : 0;
            this.bool = type == CellType.BOOLEAN && c.getBooleanCellValue();
            this.error = type == CellType.ERROR ? c.getErrorCellValue() : 0;
        }
    }

    // ------------------------------------------------------------------ Tiện ích

    private static String cellText(Cell cell) {
        return cell != null && cell.getCellType() == CellType.STRING ? cell.getStringCellValue() : null;
    }

    private static Map<String, String> parseAttrs(String tag) {
        Map<String, String> attrs = new LinkedHashMap<>();
        Matcher m = ATTR_PATTERN.matcher(tag);
        while (m.find()) {
            attrs.put(m.group(1), m.group(2));
        }
        return attrs;
    }

    /** Nếu text chỉ là đúng 1 biểu thức ${...} thì trả về nội dung biểu thức, ngược lại null. */
    private static String singleExpression(String text) {
        if (!text.startsWith("${")) {
            return null;
        }
        int end = findExpressionEnd(text, 2);
        return end == text.length() - 1 ? text.substring(2, end) : null;
    }

    /** Vị trí dấu '}' đóng biểu thức (bỏ qua ngoặc lồng và chuỗi trong nháy). */
    private static int findExpressionEnd(String text, int from) {
        int depth = 0;
        char quote = 0;
        for (int i = from; i < text.length(); i++) {
            char c = text.charAt(i);
            if (quote != 0) {
                if (c == quote) {
                    quote = 0;
                }
            } else if (c == '\'' || c == '"') {
                quote = c;
            } else if (c == '{') {
                depth++;
            } else if (c == '}') {
                if (depth == 0) {
                    return i;
                }
                depth--;
            }
        }
        return -1;
    }

    @SuppressWarnings("unchecked")
    private static List<Object> toList(Object value) {
        if (value == null) {
            return Collections.emptyList();
        }
        if (value instanceof List) {
            return (List<Object>) value;
        }
        if (value instanceof Collection) {
            return new ArrayList<>((Collection<Object>) value);
        }
        if (value instanceof Object[]) {
            return Arrays.asList((Object[]) value);
        }
        if (value instanceof Iterator) {
            List<Object> list = new ArrayList<>();
            ((Iterator<Object>) value).forEachRemaining(list::add);
            return list;
        }
        return Collections.singletonList(value);
    }

    private static void writeValue(Cell cell, Object value) {
        if (value == null) {
            cell.setBlank();
        } else if (value instanceof Number) {
            double d = ((Number) value).doubleValue();
            if (Double.isNaN(d) || Double.isInfinite(d)) {
                cell.setBlank();
            } else {
                cell.setCellValue(d);
            }
        } else if (value instanceof Boolean) {
            cell.setCellValue((Boolean) value);
        } else if (value instanceof Date || value instanceof LocalDate || value instanceof LocalDateTime) {
            Date date = toDate(value);
            if (DateUtil.isADateFormat(cell.getCellStyle().getDataFormat(), cell.getCellStyle().getDataFormatString())) {
                cell.setCellValue(date);
            } else {
                cell.setCellValue(formatDate(date));
            }
        } else {
            cell.setCellValue(value.toString());
        }
    }

    private static String formatText(Object value) {
        if (value == null) {
            return "";
        }
        if (value instanceof Number) {
            double d = ((Number) value).doubleValue();
            if (Double.isNaN(d) || Double.isInfinite(d)) {
                return "";
            }
            if (d == Math.rint(d) && Math.abs(d) < 1e15) {
                return String.valueOf((long) d);
            }
            return BigDecimal.valueOf(d).stripTrailingZeros().toPlainString();
        }
        if (value instanceof Date || value instanceof LocalDate || value instanceof LocalDateTime) {
            return formatDate(toDate(value));
        }
        return value.toString();
    }

    private static Date toDate(Object value) {
        if (value instanceof LocalDate) {
            return Date.from(((LocalDate) value).atStartOfDay(ZoneId.systemDefault()).toInstant());
        }
        if (value instanceof LocalDateTime) {
            return Date.from(((LocalDateTime) value).atZone(ZoneId.systemDefault()).toInstant());
        }
        return (Date) value;
    }

    /** Định dạng ngày theo quy ước dự án: DD/MM/YYYY hoặc DD/MM/YYYY HH:mm nếu có giờ. */
    private static String formatDate(Date date) {
        Calendar cal = Calendar.getInstance();
        cal.setTime(date);
        boolean hasTime = cal.get(Calendar.HOUR_OF_DAY) != 0 || cal.get(Calendar.MINUTE) != 0;
        return new SimpleDateFormat(hasTime ? "dd/MM/yyyy HH:mm" : "dd/MM/yyyy").format(date);
    }
}
