# Phân tích `AR_DETAIL_CALCULATE_P` – Tính chấm công ngày

> File nguồn: `oracle/procedure/AR_DETAIL_CALCULATE_P.prc` (8.943 dòng).
> Số dòng ghi trong tài liệu (`L1234`) trỏ tới file `.prc` hiện tại.
> Các tên hàm phụ (`GET_AR_CROSSTIME`, `GET_OT_CONVERT_BY_FAMILY`, `GET_SHENGCHAN_PINGRI_OT_DEDUCT`...) **không có trong repo**, nên phần mô tả các hàm này suy ra từ cách chúng được gọi.

---

## 1. Tổng quan

| Thuộc tính | Giá trị |
|---|---|
| Input | `IN_PERSON_ID`, `IN_AR_DATE_STR` (`YYYY/MM/DD`) |
| Output | `OUT_STR` (chuỗi thông báo, tiếng Trung) |
| Bảng đích | `AR_DETAIL_<CPNY_ID>` (thực tế: `AR_DETAIL_HAE`) |
| Bảng trung gian | `AR_DETAIL_TEMP` (cột `ITEM_TYPE`: 3 = từ ca/hệ thống, 1 = từ đơn) |
| Bảng đọc chính | `HR_EMPLOYEE`, `HR_EMP_HISTORY_STATUS`, `HR_EXPERIENCE_INSIDE`, `AR_SHIFT010/020`, `AR_ITEM`, `AR_ITEM_PARAM`, `AR_APPLY_RESULT`, `AR_MAC_RECORDS_<CPNY>`, `AR_CALENDER`, `AR_TYPE_ATTENDANCE`, `AR_EMP_GROUP` |

### 1.1 Danh mục hằng số

**Nhóm item (`AR_ITEM.ITEM_GROUP_CODE`)**

| Mã | Ý nghĩa |
|---|---|
| 1431 | Nghỉ phép (leave) |
| 1432 | Chuyên cần thường (đi làm theo ca) |
| 1433 | Tăng ca (OT) |
| 1435 | Đặc biệt (xử lý cùng nhóm nghỉ phép) |

**Loại ngày (`GET_AR_DATETYPE`)**

| Mã | Ý nghĩa |
|---|---|
| 1440 | Ngày thường |
| 1441 | Cuối tuần |
| 1442 | Ngày lễ |
| 90000425 | Ngày nghỉ hưởng lương (带薪假) |

**Item chuyên cần**

| ITEM_NO | Biến | Ý nghĩa |
|---|---|---|
| 141439 | `VAR_FINAL_ITEM_NORMAL` | Đi làm bình thường |
| 141443 | `VAR_FINAL_ITEM_ABSENT` | Vắng mặt không phép |
| 14015448 | `VAR_FINAL_ITEM_LOST_CARD` | Quên chấm công (chỉ có 1 lần quẹt) |
| 141440 | `VAR_FINAL_ITEM_HOLIDAY` | Nghỉ (休息) |
| 141441 | `VAR_FINAL_ITEM_TARDINESS` | Đi muộn |
| 141442 | `VAR_FINAL_ITEM_TRUANCY` | Về sớm |
| 16412 / 122290 | `LOUSHUAKA` | Quên quẹt thẻ (mã cũ, chỉ còn dùng khi xóa) |

**Item tăng ca**

| ITEM_NO | Biến | Ý nghĩa | Khung giờ gốc |
|---|---|---|---|
| 90000295 | `VAR_OT_WORKDAY_ITEM_ONE` | TC ngày thường 150% | 06:00–22:00 |
| 90000296 | `VAR_OT_WORKDAY_ITEM_TWO` | TC đêm ngày thường 200% | 22:00–06:00 |
| 90000297 | `VAR_OT_WORKDAY_ITEM_THREE` | TC đêm ngày thường 210% | 22:00–06:00 (sau 2h đầu) |
| 14015981 | `VAR_OT_SATURDAY_ITEM_ONE` | TC ngày nghỉ hưởng lương 200% | 06:00–22:00 |
| 14016213 | `VAR_OT_SATURDAY_ITEM_TWO` | TC đêm ngày nghỉ hưởng lương 270% | 22:00–06:00 |
| 90000298 | `VAR_OT_WEEKENDS_ITEM_ONE` | TC cuối tuần 200% | 06:00–22:00 |
| 90000299 | `VAR_OT_WEEKENDS_ITEM_TWO` | TC đêm cuối tuần 270% | 22:00–06:00 |
| 90000300 | `VAR_OT_HOLIDAY_ITEM_ONE` | TC ngày lễ 300% | 06:00–22:00 |
| 90000301 | `VAR_OT_HOLIDAY_ITEM_TWO` | TC đêm ngày lễ 390% | 22:00–06:00 |
| 218198 / 278598 | `VAR_OT_2S3G_SUNDAY_ITEM_ONE/TWO` | TC Chủ nhật ca 2S3G (tự sinh) | theo ca |

**Ca hardcode**

| SHIFT_NO | Vai trò trong code |
|---|---|
| 90000764 | Ca ngày 2S3G (tự sinh TC 18:45–19:45, TC Chủ nhật 10h) |
| 90000837 | Ca ngày 2S3G mới (tự sinh TC 18:30–19:45, TC Chủ nhật 9.58h) |
| 90000765 | Ca đêm 2S3G (tự sinh TC 05:45–07:45, TC Chủ nhật 2.25h + 7.33h) |
| 90000766 | Ca 2A (làm tròn TC sáng 0.47/0.97, sửa TC 21:00–06:00) |
| 90000482 | Ca 2A/C cũ (xóa TC 210%) |

---

## 2. Luồng xử lý tổng thể

```
[0] Kiểm tra nhân viên & ngày ─► [1] Đọc thẻ + xóa dữ liệu cũ ─► [2] Sinh dòng theo CA (item của ca)
      │                                                         │
      ▼                                                         ▼
[3] Sinh dòng theo ĐƠN (nghỉ phép / tăng ca)  ─►  [4] Vòng xử lý chính (theo dòng 1432):
                                                      4a. Tăng ca: cắt khung giờ, tách item, tính phút, trừ ăn
                                                      4b. Tự sinh TC ca 2S3G
                                                      4c. Làm tròn TC theo chức danh
                                                      4d. Nghỉ phép: tính phút, trừ vào công thường
[5] Vắng mặt / quên chấm công ─► [6] Gộp 200%/210% ─► [7] Đi muộn / về sớm
      │
      ▼
[8] Gộp dòng (GROUP BY item) ─► [9] TC Chủ nhật 2S3G ─► [10] Làm tròn theo UNIT_VALUE, MIN/MAX
      │
      ▼
[11] Các bản vá đặc thù (TC đêm −0.5h, ca 2A, COVID, hardcode theo người/ngày) ─► [12] INSERT AR_DETAIL_HAE + COMMIT
```

### Bước 0 – Kiểm tra đầu vào (L176–L291)
1. Lấy `DATE_STARTED`, `DATE_LEFT`, `END_PROBATION_DATE`, `CPNY_ID`, `STAT_NO`; không có nhân viên → `'员工不存在'`.
2. Chưa vào làm, hoặc ngày < `2018/06/01` → thoát.
3. **Tác dụng phụ:** `DELETE ar_detail_hae` các dòng vắng mặt (141443) từ hôm nay trở đi của **toàn bộ nhân viên** (L201).
4. **Tác dụng phụ:** hết thử việc → cập nhật `EMP_TYPE_CODE='10414'` trong `HR_EMPLOYEE` và `HR_EMP_HISTORY_STATUS` (L204–L217; có loại trừ 3 PERSON_ID hardcode).
5. Đã nghỉ việc (`DATE_LEFT <= ngày`) → xóa dữ liệu từ ngày nghỉ việc trở đi, COMMIT, thoát.
6. Trong khoảng tạm nghỉ (`TRANS_CODE` 14013966/14013965/400440 → 400420) → xóa dữ liệu trong khoảng đó, COMMIT, thoát.
7. Lấy thông tin lịch sử ngày đó: chức danh, cấp bậc, phòng ban, loại NV, `SHIFT_GROUP`.
8. Ngày đã khóa (`LOCK_YN='Y'`) → `'This day was lock'`, thoát.

### Bước 1 – Chuẩn bị (L293–L399)
- `AR_RECORD_READ_HTSV`: đọc dữ liệu máy chấm công vào `AR_MAC_RECORDS_HAE` và gán `AR_DATE_STR` cho từng lần quẹt.
- Xóa toàn bộ `AR_DETAIL_HAE` chưa khóa của người/ngày, rồi **COMMIT** (L296–L300).
- Lấy ca hôm trước/hôm nay/hôm sau, loại ngày hôm nay (`VAR_DATETYPE`), loại ngày thực (`VAR_DATETYPE_REAL`), loại ngày hôm sau (`VAR_NEXT_DATETYPE`, dùng cho TC qua đêm), tháng công (`GET_AR_MONTH_LGE`), nhóm (`AR_EMP_GROUP`, mặc định `'constant'`).

### Bước 2 – Sinh dòng theo item của ca (L401–L674)
Với mỗi `ITEM_NO` trong `AR_SHIFT020` của ca hôm nay (MIN from / MAX to, có cộng `DAY_OFFSET`):
- Đọc `AR_ITEM_PARAM` (theo `GROUP_NO` của nhân viên, nếu không có thì dùng `'constant'`).
- `CARD_FLAG=1` (có tham chiếu thẻ):
  - `CARD_FROM_FLAG=1` → giờ vào = `MIN(R_TIME)` với `DOOR_TYPE='IN'` và `AR_DATE_STR = ngày`.
  - `CARD_TO_FLAG=1` → giờ ra = `MAX(R_TIME)` với `DOOR_TYPE<>'IN'` hoặc NULL, cùng `AR_DATE_STR`.
  - Ngược lại dùng giờ ca.
  - ⚠ `VAR_FROMTIME_ALLOWED` / `VAR_TOTIME_ALLOWED` (độ lệch cho phép) được **tính nhưng không dùng**. Việc gán thẻ vào ngày nào hoàn toàn do `AR_RECORD_READ_HTSV` quyết định.
- `CARD_FLAG=0` → dùng giờ bắt đầu/kết thúc của ca.
- INSERT `AR_DETAIL_TEMP` (QUANTITY=0, ITEM_TYPE=3). Giá trị cuối vẫn giữ trong `VAR_REAL_INTIME/OUTTIME` (dùng ở L8781).

### Bước 3 – Sinh dòng theo đơn (L678–L1043)
- Giờ chuẩn của ca: `VAR_SHIFTFROMTIME/TOTIME` = min/max các segment nhóm 1432; `VAR_SHIFTHOUR` = tổng giờ segment − `AR_SHIFT010.DEDUCT_TIME`. Ca không có segment 1432 → 00:00–24:00, 0 giờ.
- Duyệt các item có `APPLY_FLAG=1`, `ACTIVITY=1`, `DATE_TYPE` chứa loại ngày hôm nay. Với mỗi item, lấy các đơn `AR_APPLY_RESULT` có cùng `APPLY_TYPE`:
  - **Item OT (1433):** `APPLY_DATE = ngày`.
  - **Item khác:** ngày nằm trong [FROM, TO], hoặc FROM rơi đúng ngày, hoặc FROM/TO giao với giờ ca.
- Đơn nghỉ (`APPLY_DATE IS NULL`) → cắt theo [giờ bắt đầu ca, giờ kết thúc ca].
- **Một đơn có thể sinh nhiều dòng** nếu nhiều item dùng chung `APPLY_TYPE`. Ví dụ, một đơn TC loại `'32'` có thể sinh 3 dòng 150/200/210%; khi đó mỗi block ở bước 4a giữ phần thuộc khung giờ của mình.
- `QUANTITY` lúc INSERT = **số phút cần trừ**, không phải thời lượng:

| Item | Điều kiện trừ thêm 0.5h ăn (`DEDUCT_YN*0.5`) | Phút trừ |
|---|---|---|
| 150% (90000295) | `GET_OT_LENGTH_SPC(...,'32',in,out) < 2` **và** giao 17:33–18:33 ≥ 30 phút | (APPLY_DEDUCT + 0.5·DEDUCT_YN)·60 |
| 200% ngày nghỉ hưởng lương (14015981) | `GET_OT_LENGTH_SPC(...,'218181','13:00',out) < 6` **và** giao 18:18–19:18 ≥ 30 phút | như trên |
| 200% cuối tuần (90000298) | `GET_OT_LENGTH_SPC(...,'33','13:00',out) < 6` **và** giao 18:18–19:18 ≥ 30 phút | như trên |
| Còn lại | – | APPLY_DEDUCT·60 |

---

## 3. Logic từng loại chấm công

### 3.1 Đi làm bình thường – 141439 (L1185–L1197, L7175–L7180)
- FROM/TO = thẻ vào/ra (bước 2); nếu FROM > TO thì TO +1 ngày.
- `QUANTITY = VAR_SHIFTHOUR*60 − tổng phút nghỉ phép` (nghỉ phép tính ở mục 3.2).
- Bị trừ tiếp:
  - Có cả "bình thường" và "vắng mặt": `normal −= Σ vắng mặt` (L7645).
  - Không có nghỉ phép và có vắng mặt: trừ thêm lần nữa (L8296–L8313) ⚠ xem mục 5, A8.
  - Đi muộn hoặc về sớm ≥ 210 phút → `normal −= 4` (giờ, sau làm tròn) (L8397).
- Bị xóa khi thẻ nằm hoàn toàn ngoài khung ca (L7574–L7624).
- Bị đổi item theo `AR_TYPE_ATTENDANCE` (L8581–L8679, xem 3.7).

### 3.2 Nghỉ phép / Đặc biệt – nhóm 1431, 1435 (L7048–L7173)
- `QUANTITY = Σ (khoảng đơn ∩ từng segment ca 1432)` tính bằng phút; giờ nghỉ giữa ca tự động bị loại.
- Nếu `CARD_FLAG=1` và `APPLY_CARD_PRIORITY=0` (ưu tiên thẻ) và có đủ thẻ vào/ra: trừ phần đơn giao với thời gian có thẻ, tức là chỉ tính phần thực sự vắng.
- Chỉ UPDATE khi `QUANTITY` đang là 0 hoặc NULL.
- Tổng phút nghỉ dồn vào `VAR_TEMP_QUANTITY` để trừ khỏi công thường và công vắng.

### 3.3 Vắng mặt – 141443 và Quên chấm công – 14015448 (L7205–L7634)
| Tình huống | Kết quả |
|---|---|
| Không có cả thẻ vào và thẻ ra | Đổi dòng 141439 → 141443, `QTY = GET_AR_SHIFT_LENGTH*60 − phút nghỉ` |
| Chỉ có 1 trong 2 thẻ | Đổi 141439 → 14015448, `QTY = 1`, `UNIT='DAY'` |
| **Không có nghỉ phép**, có thẻ | Với mỗi segment ca mà thẻ nằm hoàn toàn ngoài segment → INSERT vắng mặt = độ dài segment |
| **Có nghỉ phép** 08–17h | Xóa vắng mặt/quên chấm công kết thúc lúc 17h |
| Có nghỉ phép bao trùm giờ nghỉ trưa | Dòng 141439 thiếu thẻ → vắng mặt, `QTY = ca − nghỉ` |
| Có nghỉ phép kết thúc ≥ giờ kết thúc ca | Xóa toàn bộ vắng mặt |
| Có nghỉ phép, các trường hợp khác (thiếu thẻ) | INSERT vắng mặt theo segment với `QUANTITY = 10` cố định ⚠ |
- Xóa vắng mặt có QTY ≤ 0; dòng "Nghỉ" được gán giờ ca.
- Xóa quên chấm công nếu tổng giờ nghỉ của các item (141461, 90000286, 141464, 90000287, 90000289, 90000292, 90000291, 141456, 141454) ≥ 8h (L8473).
- Cuối cùng FROM/TO của vắng mặt bị set NULL (L8519).

### 3.4 Đi muộn – 141441 / Về sớm – 141442 (L7732–L8054)
Duyệt từng segment ca 1432:
- **Không có nghỉ phép:**
  - Đi muộn: thẻ vào > giờ bắt đầu segment và nằm trong segment → `QTY = CROSSTIME_BUJIMIAO(segment, [bắt đầu segment, thẻ vào])` (bỏ giây).
  - Về sớm: thẻ ra < giờ kết thúc segment và nằm trong segment → `QTY = CROSSTIME_BUJIMIAO(segment, [thẻ ra, kết thúc segment])`.
- **Có nghỉ phép hoặc vắng mặt:** như trên nhưng loại các lần quẹt rơi vào khoảng nghỉ [MIN from, MAX to]; segment liền nhau không bị tính trùng.
- Làm tròn **CEIL** theo `UNIT_VALUE` (L8316).
- Xóa nếu QTY = 0, hoặc nếu nằm trọn trong một khoảng nghỉ phép đang active (L8422).
- ≥ 210 phút → trừ 4h công thường (dòng đi muộn/về sớm vẫn được giữ).

### 3.5 Nghỉ – 141440
- Giờ được gán bằng giờ ca (L7637), xóa nếu QTY = 0 (L8466).
- Xóa nếu trong ngày còn bất kỳ dòng nào khác (L8508).
- Cuối cùng FROM/TO bị set NULL (L8513).
- Gặp ngày `DATE_TYPE_REAL=90000425` và `TYPE_ATTENDANCE='26'` → đổi thành 141456, 1 ngày.

### 3.6 Làm tròn chung (L8315–L8461)
| Đối tượng | Công thức |
|---|---|
| Đi muộn / về sớm | `CEIL(qty_đổi_đơn_vị / UNIT_VALUE) * UNIT_VALUE` |
| Tăng ca (1433) | `TRUNC(qty / UNIT_VALUE) * UNIT_VALUE` (làm tròn xuống) |
| Còn lại | `TRUNC(qty / UNIT_VALUE + 0.5) * UNIT_VALUE` (làm tròn gần nhất) |
| Đổi đơn vị | DAY = phút/480, HOUR = phút/60, MINUTE = phút |
| `< MIN_VALUE` | gán 0 rồi xóa |
| `> MAX_VALUE` | gán bằng MAX_VALUE |

### 3.7 Ánh xạ theo `AR_TYPE_ATTENDANCE` (COVID 2021, L8579–L8679)
| TYPE_ATTENDANCE | Item nguồn | Item đích |
|---|---|---|
| 14015979 | 141443, 14015448 | 141439 (coi như đi làm) |
| 14015955 | 141443, 14015448 | 9300 |
| 14015954 | 141443, 14015448 | 217876 |
| 26 | 141443, 14015448 (và 141440 nếu là ngày 90000425) | 141456, 1 DAY; xóa đi muộn/về sớm |
| 18135 | 141443, 14015448 | 141454 |
| 14015980 | 141443, 14015448, **141439** | 14013790; xóa đi muộn/về sớm |
| 90000597 | 141443, 14015448 | 90000598 (nghỉ hưởng 75% lương) |

Ngoài ra còn ~20 câu UPDATE/DELETE hardcode theo PERSON_ID và ngày cụ thể (2020–2025), xem mục 5.

---

## 4. Logic tăng ca

### 4.1 Khuôn chung cho mọi item OT (L1215–L1291)
Với mỗi dòng OT trong temp (lồng trong vòng dòng 141439):
1. `TEMP_IN/OUT` = giờ trên đơn; nếu IN > OUT thì OUT +1 ngày.
2. Xác định giờ thẻ:
   - `CARD_FLAG=0`: "thẻ" = chính giờ trên đơn.
   - `CARD_FLAG=1`: thẻ = FROM/TO của dòng 141439, làm tròn đến phút.
3. Chỉ chạy bước cắt khung giờ khi có đủ thẻ và đơn và `đơn_ra > thẻ_vào`:
   - `CARD_FLAG=1`: `OT = [max(thẻ_vào, đơn_vào), min(thẻ_ra, đơn_ra)]`.
   - `CARD_FLAG=0`: `OT = đơn`.
4. **Cắt khung giờ (window clipping):** giao `OT` với khung của item → UPDATE FROM/TO của dòng. Không giao → FROM = TO = 00:00 (sau đó bị xóa).
5. **Phần tràn sang khung khác** → INSERT thêm dòng item tương ứng, `QTY = phút giao` (không trừ ăn, không qua kiểm tra thẻ).

### 4.2 Bảng tách item theo khung giờ

**TC ngày (06:00–22:00)**
| Item gốc | Giữ lại phần | Phần 00:00–06:00 cùng ngày → |
|---|---|---|
| 150% (90000295) | D 06:00–22:00 | 200% (90000296), chỉ khi `thẻ_ra > giờ kết thúc ca` |
| 200% ngày nghỉ hưởng lương (14015981) | D 06:00–22:00 | 270% (14016213) |
| 200% cuối tuần (90000298) | D 06:00–22:00 | 270% (90000299) |
| 300% lễ (90000300) | D 06:00–22:00 | 390% (90000301) |

Phần sau 22:00 của các item ngày **bị bỏ** (không tự sinh). Cần có dòng item đêm riêng, cùng đơn hoặc đơn khác.

**TC đêm (khung phụ thuộc loại ngày hôm sau `VAR_NEXT_DATETYPE`)**

| Item gốc | Hôm sau | Khung giữ lại | D+1 00:00–06:00 → | D+1 06:00–22:00 → |
|---|---|---|---|---|
| **200% thường (90000296)** | 1440 | D 22:00 → D+1 06:00, **chỉ 2h đầu** | (nằm trong khung) | 150% |
| | 90000425 | D 22:00–24:00, 2h đầu | 270% NHL | 200% NHL |
| | 1441 | D 22:00–24:00, 2h đầu | 270% CT | 200% CT |
| | 1442 | D 22:00–24:00, 2h đầu | 390% | 300% |
| **210% thường (90000297)** | 1440 | [OT_vào + 2h, OT_ra] ∩ D 22:00 → D+1 06:00 | – | – |
| | ≠1440 | [OT_vào + 2h, OT_ra] ∩ D 22:00–24:00 | – | – |
| **270% NHL (14016213)** | 90000425 | D 22:00 → D+1 06:00 | (trong khung) | 200% NHL |
| | 1441 | D 22:00–24:00 | 270% CT | 200% CT |
| | 1440 | D 22:00–24:00 | 200% thường | 150% |
| | 1442 | D 22:00–24:00 | 390% | 300% |
| **270% CT (90000299)** | 1441 | D 22:00 → D+1 06:00 | (trong khung) | 200% CT |
| | 90000425 | D 22:00–24:00 | 270% NHL | 200% NHL |
| | 1440 | D 22:00–24:00 | 200% thường | 150% |
| | 1442 | D 22:00–24:00 | 390% | 300% |
| **390% lễ (90000301)** | 1442 | D 22:00 → D+1 06:00 | (trong khung) | 300% |
| | 1440 | D 22:00–24:00 | 200% thường | 150% |
| | 1441 | D 22:00–24:00 | 270% CT | 200% CT |
| | 90000425 | D 22:00–24:00 | 270% NHL | ⚠ **thiếu** (xem mục 5, A5) |

*NHL = ngày nghỉ hưởng lương, CT = cuối tuần.*

Đặc thù 200%/210% ngày thường:
- `OT_vào = max(OT_vào, giờ kết thúc ca)`.
- Khi hôm sau là 1440, cần thêm điều kiện `thẻ_ra > giờ kết thúc ca`.
- Quy tắc "2h đầu = 200%, phần còn lại = 210%" **về sau bị ghi đè** bởi L8534–L8550:
  - Có dòng 150% bắt đầu trước → mọi 200% đổi thành **210%**.
  - Không có 150% trước → mọi 210% đổi thành **200%**.
  - Nghĩa là tỷ lệ cuối cùng phụ thuộc vào việc **có TC ngày liền trước hay không**, không phụ thuộc mốc 2h.
- Khi có vắng mặt, đi muộn hoặc về sớm (L7654–L7731): nếu không có 150%, gộp 210% vào 200%. Nếu công thường ≤ 7h hoặc > 8h, chuyển `(8 − CEIL(công/60))` giờ từ 210% sang 200%.
- Ca 90000482: xóa dòng 210% (L8528).

### 4.3 Tính số phút OT (L6001–L6448)
Biến: `TEMP` = khoảng đã cắt khung (mục 4.1), `IN/OUT` = thẻ.

| CARD_FLAG | APPLY_CARD_PRIORITY | Ngày thường (DATE_TYPE=1440) | Ngày khác 1440 |
|---|---|---|---|
| 1 | 0 – ưu tiên thẻ | TC trước ca: `TEMP_OUT − IN`. TC sau ca: `OUT − TEMP_IN − deduct_SX` | `IN/OUT` ∩ segment ca + phần trước/sau ca |
| 1 | 1 – ưu tiên đơn | `TEMP_OUT − TEMP_IN` (− deduct_SX nếu sau ca); cần có thẻ | `TEMP` ∩ segment + trước/sau ca |
| 1 | 2 – giao thẻ ∩ đơn | Trước ca: `TEMP_OUT − max(IN, TEMP_IN)`. Sau ca: `min(OUT, TEMP_OUT) − TEMP_IN − deduct_SX` | `(IN/OUT ∩ TEMP)` ∩ segment + trước/sau ca |
| 0 | – | `TEMP_OUT − TEMP_IN − deduct_SX` | `TEMP` ∩ segment + trước/sau ca |

Ghi chú:
- `deduct_SX = GET_SHENGCHAN_PINGRI_OT_DEDUCT(in, out, ca, ngày)`, phút nghỉ trong khoảng TC ngày thường do hàm DB quyết định.
- `CARD_FLAG=1` mà thiếu thẻ → 0. Ngày khác 1440 cần đủ **cả 2** thẻ.
- Ngày khác 1440: "∩ segment + trước/sau ca" nghĩa là tính độ dài khoảng nhưng **loại giờ nghỉ giữa các segment** (nghỉ trưa).
- Sau đó: `QTY = max(qty − phút_trừ_trên_đơn, 0)` (L6454).
- Ngày khác 1440 còn trừ `GET_SHENGCHAN_OT_DEDUCT`, nhưng với HAE giá trị này bị **ép = 0** (L6496, L6510).

### 4.4 TC tự sinh cho ca 2S3G (L6526–L6721)
Điều kiện chung: `GET_AR_OT_TOTAIL(...,'30')` ≤ ngưỡng (có vẻ là tổng tháng) và `GET_AR_OT_TOTAIL(...,'200')` ≤ ngưỡng (có vẻ là tổng năm).

| Ca | Ngưỡng ('30' / '200') | Item | Khoảng | Bỏ qua nếu |
|---|---|---|---|---|
| 90000764 | ≤ 39 / ≤ 299 | 150% | 18:45 → min(ra, 19:45) | đã có 150% bắt đầu ≤ 19:00 |
| 90000837 | ≤ 38.75 / ≤ 299 | 150% | 18:30 → min(ra, 19:45) | đã có 150% bắt đầu ≤ 19:45 |
| 90000765 | ≤ 38 / ≤ 298 | 200% | D+1 05:45–06:00 (15 phút nếu ra ≥ 06:00) | đã có 200% > 0 bắt đầu ≤ D+1 06:00 |
| | | 150% | D+1 06:00 → min(ra, 07:45) | đã có 150% > 0 bắt đầu ≤ D+1 07:45 |

### 4.5 Làm tròn TC theo chức danh (L6979–L7031)
| Điều kiện | Hàm |
|---|---|
| Dòng OT trong cùng ngày, FROM ≥ 15:33 và TO ≤ 19:33 | `GET_OT_CONVERT_BY_FAMILY('HAE', POST_FAMILY, qty)` |
| Dòng OT trong cùng ngày, FROM ≥ 04:58, TO < 07:28, TO ≠ 06:00 | `GET_OT_CONVERT_BY_FAMILY('HAE', ...)` |
| Mọi OT có `DATE_TYPE ≠ 1440` | `GET_OT_CONVERT_BY_FAMILY('HAE_15', ...)` |

Sau đó:
- Xóa OT ngày thường nằm trọn trong giờ ca (L7016).
- Xóa OT có QTY = 0, OT có FROM = TO.
- Xóa mọi OT nếu `VAR_REAL_INTIME` hoặc `VAR_REAL_OUTTIME` NULL (L8781). Lưu ý: bước này **áp dụng cả với item CARD_FLAG=0**.

### 4.6 TC Chủ nhật ca 2S3G (L8125–L8281)
Chỉ áp dụng khi `AR_CALENDER.IWEEK = 0` (hoặc 2 ngày 2020/06/29–30) và có dòng 141439:
| Ca | Item → số giờ |
|---|---|
| 90000764 | 218198 → 10h |
| 90000837 | 218198 → 9.58h |
| 90000765 | 218198 → 2.25h (từ đầu ca) + 278598 → 7.33h (phần còn lại) |

### 4.7 Bản vá sau làm tròn (L8552–L8909)
| Dòng | Quy tắc |
|---|---|
| L8553 | TC đêm: mọi item OT có `TO_CHAR(TO_TIME,'hh24:mi') ≤ '06:00'` và QTY ≥ 4 → **−0.5h** |
| L8793 | Ca 90000765: có 150% và 200% CT cùng FROM → xóa 200%/270% CT |
| L8839 | Ca 90000766: OT bắt đầu 06:00 và kết thúc < 06:58 → 0.47h; < 07:28 → 0.97h |
| L8854 | Ca 90000766: 200% 21:00–06:00 → QTY = 1, FROM = 05:00 |
| L8865 | Ca 90000765: 150% = 0.5h kết thúc trong D+1 06:45–07:00 → 0.75h |
| L8874 | PERSON_ID 35451132, 9 ngày 10/2025: INSERT 150% = 1h |

---

## 5. Vấn đề phát hiện và đề xuất cải tiến

Mức độ: 🔴 nghiêm trọng (sai dữ liệu / mất dữ liệu) · 🟠 rủi ro cao · 🟡 bảo trì / hiệu năng.
"Cần kiểm chứng" = suy ra từ code; chưa chạy thử trên dữ liệu thật.

### A. Tính đúng đắn và an toàn dữ liệu

| # | Mức | Vị trí | Vấn đề | Đề xuất |
|---|---|---|---|---|
| A1 | 🔴 | L201 | `DELETE ar_detail_hae WHERE date ≥ hôm nay AND item=141443` **không lọc PERSON_ID**. Chạy lại cho **mỗi nhân viên mỗi ngày** (quét toàn bảng N lần) và xóa dữ liệu của người khác ngay giữa batch | Chuyển ra job chạy 1 lần trước batch, hoặc thêm `AND PERSON_ID = IN_PERSON_ID` |
| A2 | 🔴 | L226, L248, L300, L8938 | COMMIT giữa chừng. Lỗi xảy ra sau L300 → dữ liệu ngày **đã bị xóa và đã commit** nhưng không được ghi lại. Không có khối `EXCEPTION` tổng | Bỏ các COMMIT trung gian, chỉ COMMIT cuối (hoặc để caller commit). Thêm `EXCEPTION WHEN OTHERS THEN ROLLBACK; reset cursor_sharing; OUT_STR := SQLERRM; RAISE;` |
| A3 | 🔴 | L174 + mọi `RETURN` | `ALTER SESSION cursor_sharing=FORCE` chỉ được reset ở dòng cuối. Mọi RETURN sớm (đã khóa, đã nghỉ việc, lỗi tham số...) và mọi exception để session **giữ FORCE**. Với connection pool của Java, các câu SQL khác dùng chung session cũng bị ảnh hưởng | Dùng bind variable để bỏ hẳn `cursor_sharing`, hoặc reset trong mọi đường thoát và trong exception handler |
| A4 | 🔴 | L7207, L7221, L7319, L7600, L7630, L7637, L7642–L7717, L8779, L8804–L8823, L8826 | Nhiều DML/SELECT trên `AR_DETAIL_TEMP` **không lọc PERSON_ID / AR_DATE_STR**. Nếu `AR_DETAIL_TEMP` là bảng thường (không phải GTT) thì khi 2 phiên tính song song, dữ liệu của người này sẽ đổi item/QTY/bị xóa theo người kia. `SELECT ... ROWNUM=1` (L7673, L7678) có thể lấy nhầm dòng | Kiểm tra DDL: nếu chưa phải `GLOBAL TEMPORARY ... ON COMMIT DELETE ROWS` thì chuyển sang GTT. Dù là GTT vẫn nên thêm filter cho rõ ràng |
| A5 | 🔴 | L5813–L5980 | TC đêm ngày lễ 390%, hôm sau là ngày nghỉ hưởng lương (90000425): chỉ sinh phần D+1 00–06 (270%), **thiếu phần D+1 06–22 (200% NHL)**, nên mất giờ. Các block khác đều có đủ 2 phần | Bổ sung INSERT `VAR_OT_SATURDAY_ITEM_ONE` cho khung D+1 06:00–22:00 |
| A6 | 🟠 | L8528 vs L8535 | Ca 90000482: **xóa** 210% trước bước đổi 200%↔210%, nên giờ trong khoảng 210% bị mất thay vì được tính 200%. Sau đó L8535 vẫn có thể đổi 200% thành 210% cho chính ca này | Xác nhận lại nghiệp vụ. Nếu ca 2A/C không có 210% thì đổi item thành 200% (UPDATE) và đặt câu này **sau** L8550 |
| A7 | 🟠 | L7459–L7474, L7518 | Vắng mặt khi có nghỉ phép: nhánh `else` của TO_TIME dùng `VAR_XIUJIA_FROMTIME` (có vẻ gõ nhầm, đúng ra là TOTIME). `QUANTITY = 10` hardcode | Sửa TO_TIME; tính QTY = phút segment − phút nghỉ |
| A8 | 🟠 (cần kiểm chứng) | L7645 & L8296 | Phút vắng mặt bị trừ khỏi công thường **2 lần** khi ca có nhiều segment và không có nghỉ phép | Giữ một chỗ trừ duy nhất |
| A9 | 🟠 | L847, L1248–L1254, L6302, L7102, L7490, L6530 | Biến toàn cục `VAR_INTIME/VAR_OUTTIME` bị ghi đè qua nhiều pha: đơn → OT → nghỉ phép → vắng mặt → TC 2S3G. Ví dụ: cursor đơn dùng `NVL(APP.FROM_TIME, VAR_INTIME)` với giá trị của đơn trước; pha nghỉ phép và vắng mặt có thể dùng giờ của đơn OT thay vì giờ thẻ | Tách biến `card_in/card_out` (chỉ đọc) khỏi biến tạm của từng pha |
| A10 | 🟠 | L486–L490 | Thiếu tham số item → chỉ RETURN nếu `VAR_LOG_LEVEL > 0`, nếu không thì chạy tiếp với tham số cũ. Khi RETURN thì ngày đã bị xóa và commit (A2) | Luôn RETURN (hoặc RAISE) **trước** bước xóa; validate tham số sớm |
| A11 | 🟠 | L275–L278 | Không có `HR_EMP_HISTORY_STATUS` cho ngày → set OUT_STR rồi **chạy tiếp**; cột chức danh/phòng ban ghi NULL vào `AR_DETAIL_HAE` | RETURN hoặc fallback lấy từ `HR_EMPLOYEE` |
| A12 | 🟠 | L6982 + L7005 | OT ngày khác 1440 nằm trong khung 15:33–19:33 hoặc 04:58–07:28 bị làm tròn **2 lần** (HAE rồi HAE_15) | Thêm `AND DATE_TYPE = '1440'` cho 2 câu đầu |
| A13 | 🟠 | L6001–L6084 | Ưu tiên thẻ (priority 0): TC sau ca dùng `OUT − TEMP_IN` với OUT là thẻ ra **chưa cắt khung**, nên 150% có thể "nuốt" luôn giờ sau 22:00 và trùng với dòng 200% | Dùng `min(OUT, TEMP_OUT)` như priority 2 |
| A14 | 🟡 | L8553 | Trừ 0.5h TC đêm chỉ so sánh `hh24:mi ≤ '06:00'`, không xét ngày, nên OT kết thúc lúc 01:00 hay TC trước ca kết thúc 05:30 cũng bị trừ | So sánh bằng DATE đầy đủ (`TO_TIME ≤ D+1 06:00` và `FROM_TIME ≥ D 22:00`...) |
| A15 | 🟡 | L8781 | Xóa mọi OT khi thiếu thẻ, kể cả item cấu hình `CARD_FLAG=0`, nên tham số trong `AR_ITEM_PARAM` mất tác dụng | Nếu đúng nghiệp vụ thì bỏ hẳn CARD_FLAG cho OT; nếu không thì lọc theo CARD_FLAG |
| A16 | 🟡 | L8926–L8936 | Dynamic SQL **nối chuỗi** `STATUS_NAME`, `DEPT_NO`...: tên có dấu `'` sẽ lỗi cú pháp (cũng là injection). Câu INSERT cuối chỉ lọc PERSON_ID, không lọc AR_DATE_STR | Dùng `USING :1..:n`. Vì chỉ có HAE, bỏ dynamic SQL và INSERT tĩnh vào `AR_DETAIL_HAE` |
| A17 | 🟡 | L523–L545 | `VAR_FROMTIME/TOTIME_ALLOWED` tính nhưng không dùng, nên cấu hình `CARD_FROM/TO_OFFSET` không có tác dụng | Xóa, hoặc dùng làm khung lọc thẻ |
| A18 | 🟡 | L6530, L6578, L6626... | `TO_DATE(IN_AR_DATE_STR || '19:45:00', 'YYYY/MM/DD HH24:MI:SS')` thiếu khoảng trắng; hiện chạy được chỉ nhờ Oracle parse lỏng | Thêm `' '` |
| A19 | 🟡 (cần kiểm chứng) | L6049–L6084 | OT ngày khác 1440 = khoảng ∩ segment 1432 + phần ngoài ca. Nếu ngày đó gán ca không có segment 1432 thì OT trong ngày = 0 (chỉ phần qua 24:00 được tính) | Xác nhận lịch ca cuối tuần luôn có segment 1432 |

### B. Bảo trì

| # | Vấn đề | Đề xuất |
|---|---|---|
| B1 | **~4.700 dòng (L1292–L5982, hơn 50% file)** là cùng một khuôn "giao khoảng → UPDATE / INSERT" lặp cho 9 item × 4 loại ngày hôm sau. Sửa một quy tắc phải sửa 10–30 chỗ; lỗi A5 chính là hậu quả | Viết hàm `CLIP(a_from, a_to, w_from, w_to) RETURN (from, to, minutes)` và **bảng cấu hình** `AR_OT_SPLIT_RULE(ITEM_NO, NEXT_DATETYPE, WIN_FROM, WIN_TO, DAY_OFFSET, TARGET_ITEM, MAX_HOURS)`. Một vòng lặp sẽ thay toàn bộ phần này |
| B2 | Hardcode theo PERSON_ID/ngày (L214, L8692–L8777, L8804–L8837, L8874–L8909) và các ngày COVID 2020 (L8561–L8577) | Đưa vào bảng `AR_DETAIL_MANUAL_ADJ(PERSON_ID, AR_DATE_STR, ITEM_NO, ACTION, QTY)` hoặc làm màn hình điều chỉnh tay; xóa các bản vá đã hết hạn |
| B3 | Hardcode mã ca (90000764/837/765/766/482), mốc giờ (18:45, 19:45, 17:33, 18:18, 15:33, 04:58, 07:28...) và ngưỡng (39, 299, 210 phút, 4h) | Đưa vào package spec hoặc bảng tham số, ghi chú nghiệp vụ |
| B4 | Một procedure 8.900 dòng | Tách thành `PACKAGE AR_DETAIL_CALC_PKG` gồm các phần: `validate_employee`, `load_shift_items`, `load_applies`, `calc_ot`, `calc_leave`, `calc_absence`, `calc_late_early`, `summarize`, `apply_rounding`, `apply_special_rules`, `flush` |
| B5 | Tác dụng phụ không liên quan đến tính công: cập nhật loại nhân viên hết thử việc (L204), xóa vắng mặt tương lai (L201) | Chuyển sang job/procedure riêng |
| B6 | Code chết: LG*, HTSV, block HMT_20230506, các comment `/* ... */` dài | Xóa (đã có git) |
| B7 | `VAR_LOG_LEVEL := 1` cố định, `DBMS_OUTPUT.ENABLE(50000000)` và rất nhiều `PUT_LINE` không có điều kiện: luôn tốn CPU/bộ nhớ khi chạy batch | Tham số `IN_DEBUG` hoặc bảng log; mặc định tắt |
| B8 | Hằng `INT := '90000295'` (chuỗi gán vào INT); so sánh `DATE_TYPE = 1440` (số) lẫn `'1440'` (chuỗi) | Thống nhất kiểu `VARCHAR2` và `CONSTANT` |
| B9 | Thông báo `OUT_STR` tiếng Trung | Trả về mã lỗi để Java dịch qua `messages*.properties` |
| B10 | Ngày cứng `IN_AR_DATE_STR < '2018/06/01'` | Tham số hệ thống |

### C. Hiệu năng

| # | Vấn đề | Đề xuất |
|---|---|---|
| C1 | Subquery `GROUP_NO = (SELECT DECODE(COUNT(1),1,VAR_GROUPNO,'constant') ...)` lặp lại ~15 lần | Tính 1 lần cho mỗi item, lưu vào collection |
| C2 | Gọi `GET_AR_CROSSTIME` nhiều lần cho cùng một cặp khoảng; `GET_AR_SHIFTNO` 3 lần, `GET_AR_DATETYPE` 2 lần | Cache vào biến |
| C3 | Dynamic SQL theo `CPNY_ID` cùng với `cursor_sharing=FORCE` | SQL tĩnh trên `AR_DETAIL_HAE`, `AR_MAC_RECORDS_HAE` |
| C4 | L201 quét `AR_DETAIL_HAE` mỗi lần gọi (A1) | Như A1 |
| C5 | Gọi theo từng nhân viên × từng ngày, mỗi lần commit | Batch theo phòng ban/tháng, commit theo lô |

### D. Thứ tự ưu tiên đề xuất
1. **Ngay:** A1, A2, A3, A5, kiểm tra DDL `AR_DETAIL_TEMP` (A4).
2. **Ngắn hạn:** A6–A13, B2 (dọn hardcode đã hết hạn), B7.
3. **Refactor:** B1 + B4 (package + bảng quy tắc OT). Trước khi refactor nên dựng bộ test hồi quy: chọn khoảng 50 cặp (người, ngày) đại diện cho từng ca (2S3G ngày/đêm, 2A, hành chính) và từng loại ngày, lưu kết quả `AR_DETAIL_HAE` hiện tại làm baseline, rồi so sánh sau mỗi bước sửa.
