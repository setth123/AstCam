# Plan: AstCam – PWA chụp và stack ảnh thiên văn

Trạng thái: **ĐANG THỰC HIỆN**. Bước 1 đã dựng khung, còn chờ kiểm tra offline và cài đặt trên điện thoại.

## Summary

Một PWA chạy trên Chrome Android, cho phép chỉnh tay thông số camera (phơi sáng, ISO, cân bằng trắng, lấy nét), chụp liên tục nhiều khung, rồi trong app lọc khung nhòe, căn chỉnh theo sao, stack để giảm nhiễu và stretch để hiện sao mờ. Dành cho một người dùng chụp thiên văn bằng điện thoại, có thể không có chân máy.

## Requirements / Constraints / Dependencies / Goals / Outputs

Lấy từ yêu cầu của bạn trong hội thoại:

- **Requirements:** (1) can thiệp thông số camera: tốc độ màn trập, WB, ISO...; (2) chống rung ở mức khả thi; (3) chụp liên tục để stacking tăng sáng ở hậu kỳ.
- **Constraints:** là PWA (không native). Điện thoại thử nghiệm: Android, Chrome, chỉ có EIS, không RAW. Có thể phải chụp cầm tay, không chân máy.
- **Dependencies:** không thư viện ngoài (xem Assumptions).
- **Goals:** ảnh stack cuối cùng rõ sao hơn một khung đơn lẻ.
- **Outputs:** ảnh stack đã stretch (PNG).

Giới hạn máy đã đo bằng `getCapabilities()`:

| Thông số | Giá trị |
|---|---|
| exposureTime | tối đa ≈ 326797 (đơn vị 100 µs ≈ 32,7 s) |
| iso | 100–1594 |
| colorTemperature | 2850–7000 K |
| exposureMode | continuous, manual |
| focusMode | có manual |
| focusDistance | 0,08–9,4 m |

## Assumptions (xác nhận hoặc sửa giúp tôi)

1. **Công nghệ:** HTML + JavaScript thuần (ES modules), service worker, Web Worker, OPFS. Không framework, không bước build, không thư viện ngoài.
2. **Chống rung** gồm những gì khả thi: chấm điểm và loại khung nhòe (đo FWHM, độ tròn sao) cộng với căn chỉnh theo sao giữa các khung. **Không làm** bù rung trong lúc phơi sáng, giải chập, hay khóa chụp theo gyro (xem mục quyết định).
3. **Hai cách dùng, chỉ khác giá trị mặc định:** "có điểm tựa" (khung dài) và "cầm tay" (khung ngắn, mặc định ≈ 1/4 s, **giá trị này là phỏng đoán của tôi**, cần bạn xác nhận).
4. **Chỉ hỗ trợ Chrome Android.** iOS và Firefox ngoài phạm vi.
5. **Ảnh là JPEG** từ `takePhoto()`, không có RAW. Dữ liệu được chuyển sang tuyến tính (float32) trước khi cộng.
6. **Giao diện tiếng Việt.**
7. **Đầu ra:** chỉ ảnh stack đã stretch (PNG). Các khung gốc nằm trong OPFS của app, không có tính năng xuất ZIP.
8. **Chạy thử trên điện thoại** qua `localhost` bằng USB port forwarding của `chrome://inspect` (localhost được coi là secure context, camera hoạt động).
9. **Kiểm thử thuật toán** bằng ảnh sao tổng hợp chạy trong Node (`node --test`), không thêm thư viện test.

## Scope

**Sẽ tạo (thư mục dự án hiện chỉ có `CLAUDE.md` và `docs/`):**

```
index.html, manifest.webmanifest, sw.js
css/app.css
js/main.js
js/camera.js        # getUserMedia, capabilities, applyConstraints, takePhoto
js/burst.js         # vòng lặp chụp liên tục
js/storage.js       # OPFS lưu/đọc khung + metadata
js/process/*.js     # decode, stars, score, register, stack, background, stretch
js/process/worker.js
test/*.test.js      # ảnh tổng hợp + test Node
```

**Không đụng:** `CLAUDE.md`.

**Không làm (ngoài phạm vi):** bù rung trong khung, giải chập, RAW/native, iOS, WASM/WebGL (chỉ cân nhắc nếu đo thấy quá chậm và sẽ hỏi bạn trước), dark/flat frame, khử nhiễu/làm nét, xuất ZIP/FITS/TIFF, Web Share.

## Steps

Mỗi bước dừng lại để bạn duyệt trước khi sang bước sau (theo mục 6 của `CLAUDE.md`).

- [ ] **1. Khung PWA.**
  Mục đích: có app cài được và chạy offline.
  Files: `index.html`, `manifest.webmanifest`, `sw.js`, `css/app.css`, `js/main.js`.
  → verify: chạy server tĩnh cục bộ, kiểm tra manifest hợp lệ, trang tải được khi tắt mạng, cài được lên màn hình chính từ điện thoại.
  Tiến độ: đã tạo khung, manifest, service worker và biểu tượng; Chrome headless tải được trang, JSON manifest và kích thước biểu tượng đã kiểm tra. Chưa kiểm tra tải offline hoặc cài trên điện thoại.

- [ ] **2. Điều khiển camera và kiểm chứng giới hạn.**
  Mục đích: chỉnh phơi sáng, ISO, WB, lấy nét tay và xác nhận chúng thật sự có hiệu lực.
  Files: `js/camera.js`, `js/main.js`, `css/app.css`.
  → verify trên máy thật (ghi kết quả vào mục Kết quả kiểm chứng cuối file): (a) `getSettings()` đọc lại đúng giá trị đã đặt; (b) khung `takePhoto()` 30 s trong phòng tối sáng tương đương app camera gốc; (c) đo độ trễ giữa hai lần `takePhoto()` liên tiếp; (d) lấy nét `focusDistance` lớn nhất vào nguồn sáng xa, sao/đèn có nét. **Nếu (b) hoặc (d) thất bại, dừng lại và cập nhật plan.**
  Tiến độ: đã thêm điều khiển, ảnh thử và phép đo khoảng cách giữa hai lần bắt đầu chụp; các kiểm chứng trên điện thoại còn chờ thực hiện.

- [ ] **3. Chụp liên tục và lưu trữ.**
  Mục đích: chụp N khung theo cấu hình, lưu bền vững.
  Files: `js/burst.js`, `js/storage.js`, `js/main.js`.
  Gồm: số khung, phơi sáng, khoảng nghỉ, hẹn giờ trước khi bắt đầu, Screen Wake Lock, đếm khung, nút hủy, lưu từng khung vào OPFS kèm metadata (ISO, phơi sáng, WB, giờ).
  → verify trên máy thật: chụp 50 khung không treo; đóng và mở lại app vẫn thấy đủ khung và metadata; hủy giữa chừng giữ nguyên các khung đã chụp.
  Tiến độ: đã thêm chụp liên tục, OPFS, hẹn giờ, hủy và danh sách phiên; kiểm tra giả lập việc hủy và đọc lại metadata đạt. Chưa kiểm chứng 50 khung, mở lại app hoặc Wake Lock trên điện thoại.

- [ ] **4. Nạp, phát hiện sao, chấm điểm, lọc khung.**
  Files: `js/process/decode.js`, `stars.js`, `score.js`, `worker.js`, màn hình xem lại khung trong UI.
  Gồm: giải mã JPEG, chuyển sang tuyến tính; ước lượng nền, phát hiện sao, tâm sao dưới pixel; điểm (số sao, FWHM, độ tròn); chọn khung chuẩn; cho bỏ/giữ khung thủ công.
  → verify: test Node trên trường sao tổng hợp: phát hiện đúng ≥ 95% sao thêm vào, sai số tâm < 0,1 px; khung nhòe giả (PSF kéo dài) có điểm thấp hơn khung nét. Trên máy thật: ảnh nhòe mẫu bạn đã gửi bị chấm điểm thấp.
  Tiến độ: đã thêm giải mã, phát hiện sao, chấm điểm và xem lại; kiểm tra trường sao tổng hợp đạt các ngưỡng trên và ảnh giả kéo dài có điểm thấp hơn. Chưa kiểm chứng trên ảnh thực tế hoặc điện thoại.

- [ ] **5. Căn chỉnh.**
  Files: `js/process/register.js`, test.
  Gồm: ghép cặp sao (tam giác / lân cận) + RANSAC, ước lượng dịch + xoay + tỉ lệ, warp Lanczos, mặt nạ ngoài khung, báo RMS phần dư.
  → verify: test Node với dịch và xoay biết trước: khôi phục sai số < 0,3 px; khung ít sao bị đánh dấu thất bại thay vì cho kết quả sai.
  Tiến độ: đã thêm ghép tam giác, kiểm tra các giả thuyết và chọn tập sao tương ứng, ước lượng phép biến đổi, RMS, warp Lanczos và mặt nạ. Test tổng hợp dịch, xoay, tỉ lệ, ngoại lai, thiếu sao và mặt nạ đạt; chưa thử trên ảnh thật hoặc đo tốc độ trên điện thoại. Thuật toán chưa được nối vào luồng xử lý ảnh trong giao diện.

- [ ] **6. Stack.**
  Files: `js/process/stack.js`, test.
  Gồm: sigma-clipping, trung bình có trọng số theo điểm, xử lý theo ô để giới hạn RAM, tiến trình và hủy.
  → verify: test Node: nhiễu giảm ≈ √N; vệt máy bay giả bị loại. Trên máy thật: stack 50 khung ảnh gốc của máy chạy xong không hết bộ nhớ.
  Tiến độ: đã thêm mô-đun stack theo ô với trọng số, sigma-clipping, tiến trình và hủy; kiểm thử nhiễu, vệt giả, mặt nạ, trọng số và hủy đạt. Mô-đun cần nguồn ô đã căn chỉnh và chưa nối vào luồng giao diện; chưa kiểm chứng 50 ảnh gốc hay bộ nhớ trên điện thoại.

- [ ] **7. Trừ nền, stretch, xuất ảnh.**
  Files: `js/process/background.js`, `stretch.js`, UI xem trước, nút lưu PNG.
  Gồm: khớp và trừ gradient nền; điểm đen tự động; stretch MTF với midtone tự động; hai thanh trượt (điểm đen, midtone); cân bằng màu nền; lưu PNG.
  → verify: test Node: gradient tuyến tính giả được loại; nền sau stretch ≈ 0,2. Trên máy thật: đi từ phiên chụp tới PNG cuối trong một lần chạy, thanh trượt phản hồi mượt.
  Tiến độ: đã nối đọc RGB, tìm sao, căn chỉnh, stack theo ô, trừ nền, stretch và giao diện PNG; thêm tiến trình, hủy, histogram và báo RMS. Test tổng hợp trừ gradient, stretch và kết hợp warp/stack đạt; Chrome headless tải trang. Chưa kiểm chứng toàn luồng với JPEG thật, PNG, hiệu năng thanh trượt hay RAM trên điện thoại. Việc giải mã lại mỗi khung cho mỗi ô có thể rất chậm.

### Điều chỉnh đã duyệt cho bước 7

Các bước trước mới tạo các mô-đun độc lập: `decode.js` chỉ trả độ sáng, `warpLanczos` tạo toàn bộ ảnh, còn `stackFrames` yêu cầu nguồn ô đã căn chỉnh. Vì vậy kế hoạch hiện tại chưa đủ để tạo PNG màu hoặc bảo đảm chỉ giữ một phần ảnh đầu vào trong RAM. Cần mở rộng bước 7 để nối các mô-đun:

- Sửa `js/process/decode.js` để giữ RGB tuyến tính và vẫn cung cấp độ sáng cho phát hiện sao; sửa lời gọi tương ứng trong `js/process/worker.js`.
- Sửa `js/process/register.js` để có thể warp một ô đầu ra với mặt nạ, dùng cùng phép nội suy Lanczos đã có. Xác định phép căn chỉnh và trọng số từ các khung được giữ; báo và bỏ qua khung không căn chỉnh được.
- Thêm luồng xử lý trong worker: đọc từng khung từ OPFS, căn chỉnh rồi cung cấp ô RGB cho `stackFrames`; nối tiến trình và hủy tới giao diện. Để không giữ đồng thời 50 ảnh giải mã trong RAM, phương án đơn giản là giải mã lại từng ảnh khi cần ô tiếp theo. Điều này có thể rất chậm, cần đo trên điện thoại; nếu không khả thi thì dừng và đề xuất phương án lưu trung gian trước khi thay đổi tiếp.
- Tạo `background.js`, `stretch.js`, phần xem trước, histogram, hai thanh trượt và xuất PNG như bước 7 ban đầu. Chỉ xuất kết quả khi xử lý thành công; báo rõ nếu thiếu sao, lỗi đọc hoặc bị hủy.
- Kiểm thử RGB, warp theo ô so với warp toàn ảnh, kết nối stack trên dữ liệu tổng hợp, trừ gradient và nền sau stretch; sau đó kiểm thử toàn luồng, bộ nhớ và tốc độ trên điện thoại. Chưa có kết quả kiểm chứng thiết bị ở các bước 1–6.

**Quyết định:** duyệt mở rộng phạm vi các tệp trên và đánh đổi thời gian xử lý lấy giới hạn RAM để tiếp tục bước 7. Việc này không bảo đảm 50 ảnh 12 MP sẽ chạy được hoặc thanh trượt sẽ mượt trước khi đo thực tế.

## Risks và quyết định cần bạn

**Rủi ro:**

| Rủi ro | Cách xử lý |
|---|---|
| `takePhoto()` có thể không giữ phơi sáng dài như khai báo | Kiểm chứng ở bước 2; nếu hỏng thì dừng và cập nhật plan |
| ISP cắt sao mờ khỏi JPEG khung ngắn | Chấp nhận; ghi rõ trong app; kết quả tốt nhất với đối tượng sáng |
| Độ trễ giữa các lần chụp có thể lớn | Đo ở bước 2 |
| `focusDistance` 9,4 m có thể không đủ nét vô cực | Thử ở bước 2; dự phòng là lấy nét vào vật xa rồi khóa |
| Hết RAM khi stack ảnh 12 MP | Xử lý theo ô, float32, giải phóng từng khung |
| Chạy chậm trên điện thoại | Web Worker, xem trước bằng bản thu nhỏ; chỉ xét WASM nếu đo được là cần |

**Quyết định cần bạn trả lời:**

1. Giá trị phơi sáng mặc định cho chế độ cầm tay: 1/4 s có hợp không? (Ảnh mẫu bạn gửi chụp bao nhiêu giây và ISO bao nhiêu?)
2. Bạn có muốn **xuất khung gốc** (ZIP) để dùng với Siril/DeepSkyStacker không, hay chỉ cần ảnh stack từ app? (Mặc định: không xuất.)
3. Có muốn thêm **khóa chụp theo gyro** (chỉ bắt đầu khung khi máy yên) không? (Mặc định: không, vì chấm điểm khung đã loại khung nhòe.)
4. Có thật sự cần chế độ cầm tay, hay luôn có điểm tựa? Nếu luôn có điểm tựa thì có thể bỏ preset cầm tay.

## Kết quả kiểm chứng (điền ở bước 2)

- [ ] Phơi sáng 30 s qua `takePhoto()` khớp app gốc: …
- [ ] Độ trễ giữa hai lần chụp: …
- [ ] Độ nét sao ở `focusDistance` lớn nhất: …

## Result Summary

- Đã tạo khung PWA, điều khiển camera, chụp/lưu phiên, xem lại và luồng xử lý RGB từ căn chỉnh đến stack, stretch và xuất PNG. Đã tạo bảng kiểm thử thủ công tại `docs/plans/astcam-testcases.md`.
- Đã chạy `node --test test/*.test.js`: bốn tệp kiểm thử tổng hợp đều qua. Đã chạy `node --check` cho các tệp JavaScript: không có lỗi cú pháp. Dự án không có cấu hình build, lint hay typecheck riêng; không có kết quả tương ứng.
- Chưa kiểm chứng trên điện thoại: cài đặt, offline, các phép đo camera ở bước 2, chụp/lưu 50 khung, chất lượng phát hiện sao và căn chỉnh trên ảnh thật, đầu ra PNG, độ mượt hay RAM. Vì vậy các bước vẫn để chưa hoàn tất về mặt xác minh.
- Chưa có hai preset “có điểm tựa”/“cầm tay” nêu trong giả định và chưa có nút phủ đỏ toàn màn hình nêu trong `docs/ui-style.md`; chưa xác minh độ tương phản toàn giao diện. Thanh trượt stretch chỉ cập nhật khi thả tay. Việc giải mã lại mỗi ảnh cho từng ô có thể khiến xử lý rất chậm và chưa chứng minh khả thi với 50 ảnh 12 MP.
- Các quyết định về preset và các phép thử thiết bị trong kế hoạch còn cần người dùng xác nhận. Các chức năng ngoài phạm vi ban đầu không được triển khai.
