# tinymeet: kiến trúc

> Chưa có code. Đây là thiết kế dựa trên tài liệu của Chrome và README của
> tinyasr, chưa được chạy thử. Các điểm cần thử nằm ở cuối trang.

## Luồng xử lý

```mermaid
flowchart LR
    Tab[Âm thanh của tab] --> Off[Offscreen document]
    Off --> Loa[Loa: tiếng gốc]
    Off --> ASR[Worker: tinyasr WASM]
    ASR -->|câu gốc| Panel[Side panel]
    Panel --> Dich[Translator API]
    Dich -->|câu dịch| Panel
    Panel -->|đọc| TTS[chrome.tts]
```

## Các thành phần

| Thành phần | Nhiệm vụ |
| --- | --- |
| Service worker | Nhận cú bấm vào biểu tượng, lấy stream ID của tab, mở offscreen document |
| Offscreen document | Giữ luồng âm thanh, phát lại tiếng gốc ra loa, chuyển âm thanh cho worker |
| Worker chạy tinyasr | Phát hiện tiếng nói, nhận dạng realtime, báo khi hết câu |
| Side panel | Chọn ngôn ngữ, hiện phụ đề, gọi Translator API, xếp hàng câu cần đọc |
| `chrome.tts` | Đọc bản dịch bằng giọng có trên máy |

## Lý do chọn

- **Bắt âm thanh:** từ Chrome 116, service worker lấy được stream ID bằng
  `tabCapture` rồi giao cho offscreen document. Phải tự phát lại âm thanh, nếu
  không người dùng sẽ mất tiếng gốc.
  ([Hướng dẫn](https://developer.chrome.com/docs/extensions/how-to/web-platform/screen-capture))
- **Nhận dạng:** tinyasr viết bằng Rust, chạy được trên WASM, hỗ trợ nhận dạng
  realtime, có sẵn phát hiện tiếng nói và phát hiện hết lượt nói.
  ([Repo](https://github.com/dkaraush/tinyasr))
- **Dịch:** Translator API có trên Chrome máy tính từ bản 138 và dùng được trong
  extension. API này không chạy trong Web Worker, và `create()` cần một thao tác
  của người dùng, nên đặt ở side panel.
  ([Tài liệu](https://developer.chrome.com/docs/ai/translator-api))
- **Đọc:** `chrome.tts` chọn giọng theo ngôn ngữ và có hàng đợi (`enqueue`).
  Giọng có `remote: true` dùng mạng, nên không chọn mặc định.
  ([Tài liệu](https://developer.chrome.com/docs/extensions/reference/api/tts))

Phiên bản Chrome tối thiểu: **138**, chỉ trên máy tính.

## Quyền dự kiến

`tabCapture`, `offscreen`, `sidePanel`, `tts`, `storage`.

## Ràng buộc

- tinyasr dùng GPL-3.0 trở lên, nên repo cần đổi giấy phép trước khi đưa tinyasr
  vào. Xem [quyết định số 5](quyet-dinh.md).
- Mã chạy, kể cả file WASM, phải nằm trong gói extension.
  ([Quy định](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code))
- Trọng số mô hình là dữ liệu nên dự kiến có thể tải riêng khi cần. Cần xác nhận
  lại với chính sách của Chrome Web Store trước khi phát hành.
- Service worker có thể bị tắt sau 30 giây không hoạt động, nên không giữ trạng thái phiên dịch.
- Khi phát hành cần khai báo mục đích duy nhất, lý do dùng từng quyền và chính sách quyền riêng tư.

## Cần thử trước khi viết sản phẩm

1. Build tinyasr sang WASM và chạy trong worker của extension: tốc độ, bộ nhớ, đa luồng.
2. Bắt âm thanh Google Meet và YouTube, tiếng gốc vẫn phát bình thường.
3. Gọi Translator API từ side panel, đo thời gian dịch mỗi câu.
4. Kiểm tra giọng đọc có sẵn trên macOS và Windows, nhất là tiếng Việt.
5. Kiểm tra tiếng đọc bản dịch có lọt lại vào luồng nhận dạng hay không.
6. Đo tổng độ trễ từ lúc hết câu đến lúc bắt đầu đọc.
