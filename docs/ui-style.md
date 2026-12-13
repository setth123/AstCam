# UI Style – AstCam

Trạng thái: **CHỜ DUYỆT** cùng `docs/plans/astcam.md`. Chưa có design system nào trong repo (thư mục mới), nên file này là nguồn style duy nhất. Giữ ngắn, chỉ đủ cho các màn hình trong plan.

## Người dùng và bối cảnh

Một người chụp thiên văn bằng điện thoại, ngoài trời, ban đêm, thường đứng hoặc ngồi trong bóng tối, một tay cầm máy, mắt đã thích nghi bóng tối. Dùng theo từng buổi chụp, không dùng cả ngày. Chỉ mobile (Chrome Android), dọc là chính.

## Ưu tiên của lĩnh vực

1. **Không phá thị lực bóng tối:** giao diện tối, ánh sáng đỏ mờ, không có vùng trắng sáng.
2. **Độ chính xác của số liệu:** giá trị thông số phải rõ, có đơn vị, và hiện giá trị thực máy áp dụng (từ `getSettings()`), không chỉ giá trị yêu cầu.
3. **Thao tác chắc tay:** thao tác bằng ngón cái, trong bóng tối, có thể đeo găng mỏng. Không thao tác bằng kéo chính xác nhỏ.

## Tính cách giao diện

Dụng cụ đo, không phải ứng dụng tiêu dùng: mật độ thông tin vừa phải, chữ số đơn cách rõ ràng, ít trang trí, phản hồi trạng thái rõ (đang chụp, đang xử lý, lỗi).

## Màu sắc

Dùng biến CSS, không viết cứng màu trong component.

| Biến | Giá trị | Dùng cho |
|---|---|---|
| `--bg` | `#0b0505` | nền |
| `--surface` | `#1a0d0d` | khối, panel |
| `--border` | `#3a1a1a` | đường viền |
| `--text` | `#d9a39a` | chữ chính (đỏ nhạt, dịu mắt) |
| `--text-dim` | `#8a5a54` | chữ phụ, nhãn |
| `--accent` | `#e0533a` | hành động chính, giá trị đang chọn |
| `--ok` | `#8fb573` | thành công (xanh lá mờ, dùng tiết kiệm) |
| `--warn` | `#e0a03a` | cảnh báo |
| `--danger` | `#e0533a` đậm hơn kèm biểu tượng chữ | lỗi, nút hủy |

Ngoại lệ: **vùng xem ảnh** (preview camera, ảnh stack) hiển thị đúng màu ảnh. Có nút bật lớp phủ đỏ lên toàn bộ màn hình nếu người dùng muốn tối hơn nữa.

Độ tương phản chữ so với nền tối thiểu 4,5:1 cho chữ thường (kiểm tra ở bước hoàn thiện test case).

## Chữ và khoảng cách

- Chữ hệ thống (`system-ui`) cho nhãn và hướng dẫn. Số liệu thông số dùng `ui-monospace` với `font-variant-numeric: tabular-nums`, để các chữ số không nhảy khi giá trị đổi.
- Cỡ chữ tối thiểu 16 px; số liệu chính 20–28 px.
- Thang khoảng cách 4/8/12/16/24 px, dùng qua biến `--space-*`.
- Vùng chạm tối thiểu 48×48 px.

## Thành phần

- **Thanh trượt thông số** (phơi sáng, ISO, nhiệt độ màu, lấy nét): giá trị hiện to ở trên, thanh trượt dày, có nút −/+ để chỉnh từng bước nhỏ. Giá trị thực máy áp dụng hiện cạnh giá trị yêu cầu khi khác nhau.
- **Nút:** chữ nhật bo góc nhỏ (4 px), một nút chính (nền `--accent`), các nút khác chỉ có viền. Nút nguy hiểm (hủy) có chữ rõ nghĩa.
- **Trạng thái:** thanh tiến trình có chữ ("Khung 12 / 50 · còn 8 phút"), không dùng vòng quay mơ hồ cho tác vụ dài.
- **Lưới khung (màn xem lại):** ô ảnh nhỏ kèm điểm số; khung bị loại có viền đứt và nhãn chữ, không chỉ dựa vào màu.
- **Histogram:** thang log, vẽ bằng một màu `--accent`, hai điểm đánh dấu (điểm đen, midtone).

## Cần tránh

- Gradient tím-xanh, bóng đổ dày, thẻ bo góc lớn đồng nhất.
- Emoji làm biểu tượng. Dùng chữ hoặc SVG đơn giản.
- Vùng trắng hoặc nền sáng ở bất kỳ màn hình nào trừ vùng xem ảnh.
- Thông tin chỉ dựa vào màu (luôn kèm chữ hoặc ký hiệu).
- Lorem ipsum: dùng nội dung thật ("Phơi sáng", "ISO", "Khung 12 / 50"...).

## Màn hình trong phạm vi

1. **Chụp:** preview, các thanh trượt thông số, cấu hình burst, nút bắt đầu/hủy.
2. **Xem lại:** lưới khung với điểm, bỏ/giữ khung.
3. **Xử lý và kết quả:** tiến trình, ảnh stack, histogram, hai thanh trượt stretch, nút lưu PNG.
