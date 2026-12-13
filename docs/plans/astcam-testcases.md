# Test cases – AstCam

## Chuẩn bị

- Máy tính có Python 3 và điện thoại Android cài Chrome; cáp USB để kết nối hai máy.
- Bật **Tùy chọn nhà phát triển** và **Gỡ lỗi USB** trên điện thoại, rồi đồng ý cấp quyền gỡ lỗi nếu điện thoại hỏi.
- Trên máy tính, mở terminal tại thư mục AstCam và chạy `python3 -m http.server 8765`. Giữ cửa sổ terminal mở trong suốt quá trình thử.
- Trên Chrome của máy tính, mở `chrome://inspect/#devices`, bật **Discover USB devices**, chọn **Port forwarding** và thêm cổng thiết bị `8765` trỏ tới `localhost:8765`. Mở `http://localhost:8765/` trên Chrome điện thoại. Nếu máy tính không nhận thiết bị, kiểm tra lại cáp và quyền gỡ lỗi.
- Cho phép camera khi được hỏi. Chuẩn bị một cảnh tối để so sánh với ứng dụng camera gốc, một nguồn sáng xa hoặc bầu trời có sao, và đủ dung lượng lưu trữ. Không cần tài khoản.
- Các phép so sánh ảnh nên giữ cùng ISO, thời gian phơi sáng và cảnh chụp nếu ứng dụng camera gốc cho phép. Giữ máy cố định khi kiểm tra phơi sáng dài; với kiểm tra nhòe, chủ động tạo một vài khung rung nhẹ.
- Sau mỗi hàng, ghi **Pass**, **Fail** hoặc **Không kiểm tra** vào cột cuối. Nếu Fail, ghi thêm thiết bị, phiên bản Chrome, thao tác và thông báo lỗi.

## Bảng test case

| ID | Mục tiêu | Các bước thực hiện | Kết quả mong đợi | Pass/Fail |
|---|---|---|---|---|
| TC-01 | Mở ứng dụng | Mở địa chỉ localhost theo phần chuẩn bị. | Trang AstCam tải, hiển thị giao diện tiếng Việt, không tràn màn hình. | |
| TC-02 | Cài PWA | Trong Chrome, mở menu và chọn cài ứng dụng hoặc thêm vào màn hình chính; mở biểu tượng vừa tạo. | Có thể mở AstCam từ màn hình chính ở chế độ ứng dụng. | |
| TC-03 | Tải offline | Mở ứng dụng một lần khi có kết nối tới server; sau khi tải xong, ngắt kết nối tới server rồi mở lại. | Khung ứng dụng vẫn tải. Việc dùng camera hay ảnh đã lưu phụ thuộc quyền và dữ liệu hiện có. | |
| TC-04 | Quyền camera được cấp | Chọn **Mở camera** và cho phép truy cập. | Thấy hình xem trước từ camera sau hoặc camera được thiết bị cung cấp. | |
| TC-05 | Quyền camera bị từ chối | Thu hồi quyền camera của trang trong Chrome, tải lại, chọn **Mở camera** và từ chối. | Có thông báo không mở được camera; ứng dụng không bị treo. Cấp lại quyền để tiếp tục. | |
| TC-06 | Thông số thực | Mở camera; đổi phơi sáng, ISO, cân bằng trắng và lấy nét bằng thanh trượt và nút −/+. | Giá trị yêu cầu và giá trị thực hiển thị có đơn vị; thông số không được hỗ trợ có thông báo. Ghi lại mọi chênh lệch. | |
| TC-07 | Phơi sáng dài | Trong cảnh tối cố định, chọn khoảng 30 giây, chụp thử và so với ảnh từ camera gốc cùng điều kiện. | Ảnh `takePhoto()` có độ sáng tương đương; ghi các giá trị áp dụng và kết quả. Nếu không tương đương, dừng và báo lại để cập nhật kế hoạch. | |
| TC-08 | Độ trễ chụp | Chọn **Đo hai lần chụp**, ghi số giây giữa hai lần bắt đầu và thời gian phơi sáng. | Có hai lần chụp và thời gian được báo; khoảng cách bao gồm thời gian phơi sáng, không phải chỉ độ trễ bổ sung. | |
| TC-09 | Lấy nét xa | Đặt lấy nét ở giá trị lớn nhất, chụp sao hoặc đèn ở xa; so với ảnh nét từ camera gốc. | Nguồn sáng xa đủ nét. Nếu không đạt, dừng và báo lại để cập nhật kế hoạch. | |
| TC-10 | Chụp liên tục và lưu | Đặt 50 khung, khoảng nghỉ và hẹn giờ phù hợp, chọn **Bắt đầu chụp**, chờ hoàn tất. | Hiện tiến trình, hoàn tất không treo và báo lưu đủ 50 khung. | |
| TC-11 | Hẹn giờ và khoảng nghỉ | Chọn 2 khung, hẹn giờ 5 giây và nghỉ 3 giây; bắt đầu. | Chụp sau hẹn giờ; có nghỉ giữa hai khung và tiến trình được cập nhật. | |
| TC-12 | Hủy chụp | Bắt đầu chuỗi nhiều khung và chọn **Hủy chụp** khi đang chụp. | Dừng sau khung đang chụp, báo số khung đã lưu; các khung đó vẫn còn. | |
| TC-13 | Dữ liệu sau mở lại | Sau TC-10 hoặc TC-12, đóng hoàn toàn và mở lại ứng dụng, mở mục phiên đã lưu. | Thấy phiên, số khung và metadata ISO, phơi sáng, cân bằng trắng, thời gian nếu thiết bị cung cấp. | |
| TC-14 | Dữ liệu nhập biên và không hợp lệ | Thử số khung 0, số âm, số thập phân, trường trống, giá trị trên 1000; thử khoảng nghỉ hoặc hẹn giờ âm, trống và trên 3600. Sau đó thử số khung 1 và giá trị nghỉ/hẹn giờ 0. | Các giá trị không hợp lệ bị từ chối; các giá trị biên hợp lệ được chấp nhận. | |
| TC-15 | Danh sách rỗng và lỗi lưu | Trên dữ liệu ứng dụng mới, xem danh sách phiên; nếu có điều kiện, thử khi bộ nhớ thiết bị đầy. | Danh sách rỗng có thông báo; khi không lưu được có thông báo lỗi và không báo thành công giả. | |
| TC-16 | Wake Lock | Bắt đầu chuỗi đủ dài, để điện thoại không chạm tới thời gian thường tự tắt màn hình. | Khi trình duyệt cấp Wake Lock và ứng dụng ở phía trước, màn hình giữ sáng trong phiên. Ghi lại nếu thiết bị không cấp. | |
| TC-17 | Xem và chấm điểm | Mở một phiên có ảnh sao, chọn **Xem và chấm điểm khung**; so ảnh nét với ảnh rung. | Có ảnh, số sao, FWHM, độ tròn, điểm và khung chuẩn; ảnh nhòe mẫu được đánh giá thấp hơn ảnh nét khi có đủ sao. | |
| TC-18 | Giữ/bỏ khung | Bỏ khung chuẩn, quan sát khung chuẩn mới; đóng và mở lại trang rồi xem phiên. | Khung bị bỏ có nhãn và viền nét đứt, khung chuẩn thay đổi; lựa chọn giữ/bỏ được lưu. | |
| TC-19 | Ít sao hoặc không căn chỉnh được | Thử stack các khung quá tối/ít sao; thử thêm một khung không cùng trường sao. | Không tạo kết quả sai khi không đủ khung căn chỉnh; nếu còn đủ khung hợp lệ, các khung bị bỏ qua được báo rõ. | |
| TC-20 | Luồng chính đến PNG | Giữ ít nhất hai khung cùng trường sao, chọn **Stack các khung được giữ**, đợi xử lý, chọn **Lưu PNG** và mở ảnh vừa lưu. | Có tiến trình, ảnh kết quả, RMS và tệp PNG mở được; so sánh với một khung đơn để đánh giá sao và nhiễu. | |
| TC-21 | Hủy xử lý | Bắt đầu stack một phiên và chọn **Hủy xử lý** khi đang xử lý. | Có thông báo hủy; không hiển thị kết quả chưa hoàn thành như kết quả thành công. | |
| TC-22 | Stretch và histogram | Sau TC-20, thay đổi điểm đen và midtone rồi thả thanh trượt. | Ảnh và histogram cập nhật; có thể lưu PNG với điều chỉnh mới. Ghi nhận thời gian phản hồi và mức mượt. | |
| TC-23 | Nhiều ảnh, RAM và thời gian | Stack phiên 50 ảnh gốc; theo dõi thời gian và ứng dụng có bị hệ điều hành đóng không. | Xử lý hoàn tất không hết bộ nhớ; ghi thời gian, độ phân giải và thiết bị. Giải mã lại từng ảnh cho từng ô có thể làm thử nghiệm rất lâu. | |
| TC-24 | Màn hình nhỏ và lớn | Kiểm tra giao diện dọc trên điện thoại nhỏ và trên màn hình rộng hơn; xoay ngang nếu có thể. | Nội dung, hình ảnh, nút và thanh trượt không bị cắt hoặc tràn ngang. | |
| TC-25 | Bàn phím | Dùng bàn phím ngoài hoặc điều hướng bàn phím, đi qua nút, ô nhập và thanh trượt; kích hoạt bằng bàn phím. | Có chỉ báo vị trí tập trung và thao tác được các điều khiển. | |
| TC-26 | Màu và tương phản | So giao diện với `docs/ui-style.md`; kiểm tra chữ, trạng thái, vùng chạm và đo tương phản chữ/nền bằng công cụ tương phản nếu có. | Phù hợp bảng màu và kích thước chạm; chữ thường đạt 4,5:1. Ghi nhận riêng nút phủ đỏ toàn màn hình hiện chưa có. | |
| TC-27 | Dữ liệu ngắn và dài | Xem phiên chỉ 1 khung và phiên nhiều khung; kiểm tra nhãn dài, thời gian, ISO, danh sách RMS và lỗi. | Chữ không đè hoặc bị cắt; có thể đọc và thao tác hết nội dung. | |

## Hướng dẫn ghi kết quả

Làm lần lượt TC-01 đến TC-27; có thể đánh dấu **Không kiểm tra** nếu không có điều kiện. Gửi lại các hàng Fail cùng ảnh, thông báo lỗi và thông tin thiết bị nếu có. Bước kiểm tra thực tế này không thay thế các kiểm thử tự động đã chạy, và các kiểm thử tự động cũng không chứng minh camera hoặc hiệu năng trên điện thoại.
