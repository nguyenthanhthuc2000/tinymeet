# tinymeet: kiến trúc

> Mô tả bản chạy thử trong thư mục `extension`. Kết quả thử nằm ở cuối trang.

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
| `background.js` (service worker) | Nhận cú bấm vào biểu tượng, lấy stream ID của tab, mở offscreen document |
| `offscreen.js` | Giữ luồng âm thanh, phát lại tiếng gốc ra loa, chuyển âm thanh cho worker |
| `asr-worker.js` | Tải và lưu mô hình, phát hiện tiếng nói, nhận dạng realtime, báo khi hết câu |
| `panel.js` (side panel) | Chọn ngôn ngữ, hiện phụ đề, gọi Translator API, xếp hàng câu cần đọc |
| `youtube.js` | Lấy bản chép lời của video, hiện phụ đề trên video, báo thời điểm đang phát và khi tạm dừng, tua hoặc đổi video |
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

## Quyền

`tabCapture`, `offscreen`, `sidePanel`, `tts`, `storage`, và chạy script trên `www.youtube.com`.

## Ràng buộc

- tinyasr dùng Apache 2.0, cần kèm giấy phép. Xem [quyết định số 5](quyet-dinh.md).
- Mô hình phải cùng phiên bản với file WASM, nên cả hai ghim ở một commit của tinyasr.
- Mã chạy, kể cả file WASM, phải nằm trong gói extension.
  ([Quy định](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code))
- Trọng số mô hình là dữ liệu nên dự kiến có thể tải riêng khi cần. Cần xác nhận
  lại với chính sách của Chrome Web Store trước khi phát hành.
- Service worker có thể bị tắt sau 30 giây không hoạt động, nên không giữ trạng thái phiên dịch.
- Khi phát hành cần khai báo mục đích duy nhất, lý do dùng từng quyền và chính sách quyền riêng tư.

## Đã thử

Ngày 30/12/2026, Chrome 159 trên macOS, một đoạn tiếng Anh 13 giây dịch sang tiếng
Việt, giọng do máy tạo:

- Bắt âm thanh tab, nhận dạng, dịch và đọc chạy đúng thứ tự, không đọc chồng.
- Bản dịch bắt đầu được đọc trong vòng 0,1 giây sau khi tinyasr chốt câu. tinyasr
  chốt câu ước chừng 0,5 đến 2 giây sau khi người nói hết câu.
- macOS có giọng đọc tiếng Việt trên máy (Linh).
- Nhận dạng một luồng nhanh hơn thời gian thực khoảng 3 lần khi chạy trong Node.

Trên một video TED thật ở YouTube, tiếng Anh sang tiếng Việt: phụ đề trên video, toàn
màn hình, tạm dừng, phát tiếp và tua đều chạy đúng. Hai điểm cần biết:

- Bấm biểu tượng khi trang còn đang tải có thể bị Chrome từ chối. tinymeet báo đợi trang tải xong rồi bấm lại.
- Người nói một câu dài thì tiếng đọc phải đợi hết câu, có câu mất khoảng 14 giây. Phụ đề trên video vẫn dịch dần trong lúc đó.

### Bản chép lời của YouTube

- Tải thẳng file phụ đề từ YouTube trả về rỗng, nên `youtube.js` mở bảng "Bản chép lời"
  có sẵn trên trang, đọc nội dung rồi đóng lại. Mất khoảng 0,5 đến 2 giây.
- Cách này phụ thuộc giao diện YouTube. Khi YouTube đổi giao diện, tinymeet tự quay về
  nghe trực tiếp, và cần sửa các bộ chọn ở đầu phần "Transcript" trong `youtube.js`.
- Mốc thời gian chính xác đến giây. Trong lần thử, mỗi câu bắt đầu được đọc trong vòng
  khoảng nửa giây so với mốc.
- Ngôn ngữ của lời thoại được tự nhận biết, có thể khác ngôn ngữ người nói.

## Còn cần thử

1. Google Meet thật, và video có nhiều người nói hoặc có tiếng ồn.
2. Windows: giọng đọc có sẵn, nhất là tiếng Việt.
3. Máy yếu: tốc độ nhận dạng và bộ nhớ. Nếu chậm, tinyasr có bản đa luồng.
4. Phiên họp dài trên một giờ.
