# tinymeet: các quyết định

Ngày 30/12/2026, chủ dự án đồng ý dùng toàn bộ đề xuất dưới đây. Khi đổi một quyết
định, sửa dòng tương ứng, ghi ngày đổi, rồi cập nhật các tài liệu liên quan.

| # | Vấn đề | Quyết định | Lý do | Khi nào nên xem lại |
| --- | --- | --- | --- | --- |
| 1 | Nguồn âm thanh | Chỉ nghe tab đang mở | Dịch lời người khác có ích ngay. tinyasr chưa nghe được tiếng Việt nên micro chưa giúp được người nói tiếng Việt | Khi có mô hình tiếng Việt |
| 2 | Công cụ dịch | Translator API có sẵn trong Chrome | Chạy trên máy, không cần máy chủ hay khóa API, dịch được sang tiếng Việt | Nếu chất lượng hoặc độ trễ khi thử không đạt |
| 3 | Sáu ngôn ngữ Chrome chưa dịch được (Uzbek, Ba Tư, Khmer, Mã Lai, Azerbaijan, Urdu) | Chỉ hiện phụ đề gốc | Tránh phải thêm công cụ dịch thứ hai ở bản đầu tiên | Khi Chrome hỗ trợ thêm hoặc người dùng cần |
| 4 | Công cụ đọc | `chrome.tts`, ưu tiên giọng không dùng mạng | Có sẵn trong Chrome, giữ dữ liệu trên máy | Nếu giọng tiếng Việt trên máy không đủ tốt |
| 5 | Giấy phép | Chuyển repo sang GPL-3.0 trở lên khi đưa tinyasr vào | tinyasr dùng GPL-3.0 trở lên cho cả code và mô hình | Nếu muốn giữ mã nguồn đóng: phải xin giấy phép riêng từ tác giả tinyasr hoặc đổi bộ nhận dạng |
| 6 | Ngôn ngữ giao diện | Tiếng Việt và tiếng Anh, theo ngôn ngữ của Chrome | Phục vụ người dùng Việt và vẫn mở cho người dùng khác | Khi có người dùng ở ngôn ngữ khác |
| 7 | Chrome tối thiểu | Bản 138, chỉ trên máy tính | Translator API có trên Chrome máy tính từ bản này | Khi đổi công cụ dịch |

File `LICENSE` hiện vẫn là MIT. Repo chưa chứa tinyasr nên chưa cần đổi ngay.
