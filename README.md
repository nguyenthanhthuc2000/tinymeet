# tinymeet

Extension Chrome dịch giọng nói realtime: nghe âm thanh của tab đang mở, hiện phụ
đề và đọc bản dịch thành tiếng.

> **Trạng thái:** có bản chạy thử đầu tiên, chưa đưa lên Chrome Web Store.

## Cài bản chạy thử

Cần Chrome 138 trở lên trên máy tính.

1. Mở `chrome://extensions` và bật **Chế độ dành cho nhà phát triển**.
2. Bấm **Tải tiện ích đã giải nén** rồi chọn thư mục `extension` của repo này.
3. Ghim biểu tượng tinymeet lên thanh công cụ, mở tab cần dịch và bấm vào biểu tượng.
4. Chọn hai ngôn ngữ, bấm **Tải gói dịch** nếu được hỏi, rồi bấm **Bắt đầu nghe**.

Lần đầu dùng mỗi ngôn ngữ nói, tinymeet tải một mô hình khoảng 30 đến 40 MB từ
GitHub. Từ lần sau, chỉ cần bấm biểu tượng là bắt đầu nghe.

**Trên YouTube**, nếu video có bản chép lời, tinymeet lấy trước lời thoại, dịch sẵn và
đọc từng câu đúng lúc trong video, không cần tải mô hình nhận dạng. Video không có
bản chép lời thì tinymeet nghe trực tiếp như các tab khác.

Phụ đề dịch hiện ngay trên video, kể cả khi xem toàn màn hình.
Tạm dừng video thì tiếng đọc cũng dừng, tua hoặc đổi video thì bỏ các câu cũ. Trang
YouTube mở từ trước khi cài hoặc cập nhật tinymeet cần được tải lại một lần.

Chạy kiểm thử: `npm test`.

## Cách hoạt động

1. [tinyasr](https://github.com/dkaraush/tinyasr) chuyển giọng nói thành chữ ngay trên máy.
2. Translator API của Chrome dịch sang ngôn ngữ bạn chọn.
3. Chrome đọc bản dịch bằng giọng có trên máy.

tinymeet nhận dạng các ngôn ngữ của tinyasr, gồm cả tiếng Việt. Ngôn ngữ nào Chrome
chưa dịch được thì chỉ có phụ đề gốc.

## Tài liệu

- [Yêu cầu sản phẩm](docs/yeu-cau-san-pham.md)
- [Kiến trúc](docs/kien-truc.md)
- [Các quyết định và lý do](docs/quyet-dinh.md)

## Giấy phép

Repo dùng [MIT](LICENSE). Bản tinyasr đi kèm dùng Apache 2.0, xem
[extension/vendor/tinyasr](extension/vendor/tinyasr/README.md).
