# tinymeet

Extension Chrome dịch giọng nói realtime: nghe âm thanh của tab đang mở, hiện phụ
đề và đọc bản dịch thành tiếng.

> **Trạng thái:** đang ở giai đoạn thiết kế, chưa có code để cài đặt.

## Cách hoạt động

1. [tinyasr](https://github.com/dkaraush/tinyasr) chuyển giọng nói thành chữ ngay trên máy.
2. Translator API của Chrome dịch sang ngôn ngữ bạn chọn.
3. Chrome đọc bản dịch bằng giọng có trên máy.

Theo thiết kế, tinymeet nhận dạng 23 ngôn ngữ và dịch được 17 trong số đó. Có thể
dịch sang tiếng Việt, nhưng chưa dịch được từ tiếng Việt.

## Tài liệu

- [Yêu cầu sản phẩm](docs/yeu-cau-san-pham.md)
- [Kiến trúc](docs/kien-truc.md)
- [Các quyết định và lý do](docs/quyet-dinh.md)

## Giấy phép

Repo hiện dùng [MIT](LICENSE). Dự án sẽ chuyển sang GPL-3.0 trở lên khi đưa tinyasr
vào, vì tinyasr dùng giấy phép này.
