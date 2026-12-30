# tinymeet: các quyết định

Ngày 30/12/2026, chủ dự án đồng ý dùng toàn bộ đề xuất dưới đây. Khi đổi một quyết
định, sửa dòng tương ứng, ghi ngày đổi, rồi cập nhật các tài liệu liên quan.

| # | Vấn đề | Quyết định | Lý do | Khi nào nên xem lại |
| --- | --- | --- | --- | --- |
| 1 | Nguồn âm thanh | Chỉ nghe tab đang mở | Dịch lời người khác có ích ngay | **Đã đến lúc xem lại:** tinyasr nay có mô hình tiếng Việt, nên có thể thêm micro |
| 2 | Công cụ dịch | Translator API có sẵn trong Chrome | Chạy trên máy, không cần máy chủ hay khóa API, dịch được sang tiếng Việt | Nếu chất lượng hoặc độ trễ khi thử không đạt |
| 3 | Ngôn ngữ nghe được nhưng Chrome chưa dịch được (Khmer, Mã Lai, Ba Tư, Quảng Đông...) | Chỉ hiện phụ đề gốc | Tránh phải thêm công cụ dịch thứ hai ở bản đầu tiên | Khi Chrome hỗ trợ thêm hoặc người dùng cần |
| 4 | Công cụ đọc | `chrome.tts`, ưu tiên giọng không dùng mạng | Có sẵn trong Chrome, giữ dữ liệu trên máy | Nếu giọng tiếng Việt trên máy không đủ tốt |
| 5 | Giấy phép | Giữ MIT, kèm giấy phép Apache 2.0 của tinyasr (sửa ngày 30/12/2026) | tinyasr đã chuyển sang Apache 2.0 cho cả code và mô hình, nên không cần đổi repo sang GPL-3.0 như dự định ban đầu | Khi cập nhật tinyasr: kiểm tra lại giấy phép |
| 6 | Ngôn ngữ giao diện | Tiếng Việt và tiếng Anh, theo ngôn ngữ của Chrome | Phục vụ người dùng Việt và vẫn mở cho người dùng khác | Khi có người dùng ở ngôn ngữ khác |
| 7 | Chrome tối thiểu | Bản 138, chỉ trên máy tính | Translator API có trên Chrome máy tính từ bản này | Khi đổi công cụ dịch |
