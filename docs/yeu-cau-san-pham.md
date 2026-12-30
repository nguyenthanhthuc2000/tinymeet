# tinymeet: yêu cầu sản phẩm

> **Trạng thái:** đã chốt hướng ngày 30/12/2026, có bản chạy thử đầu tiên. Lý do của từng lựa
> chọn nằm ở [quyet-dinh.md](quyet-dinh.md).

tinymeet là extension trên Chrome, dịch giọng nói realtime và đọc bản dịch thành
tiếng, theo các ngôn ngữ mà [tinyasr](https://github.com/dkaraush/tinyasr) hỗ trợ.

## Mục tiêu

Người dùng đang họp hoặc xem video bằng tiếng nước ngoài nghe được bản dịch gần
như ngay lập tức, bằng ngôn ngữ của mình, ngay trên Chrome.

Luồng chính: **nghe** (tinyasr chuyển giọng nói thành chữ), **dịch** (chữ sang
ngôn ngữ đích), **đọc** (bản dịch thành tiếng).

## Phạm vi bản đầu tiên

| Chức năng | Tiêu chí hoàn thành |
| --- | --- |
| Nghe âm thanh của tab | Bấm biểu tượng tinymeet là bắt đầu nghe tab hiện tại, người dùng vẫn nghe được tiếng gốc |
| Chọn ngôn ngữ | Chọn được ngôn ngữ nói và ngôn ngữ đích, lần sau tự nhớ. Ngôn ngữ đích mặc định là ngôn ngữ của Chrome |
| Phụ đề realtime | Câu gốc hiện dần khi người nói đang nói, bản dịch hiện khi hết câu |
| Đọc bản dịch | Mỗi câu dịch được đọc theo thứ tự, không đọc chồng lên nhau |
| Điều chỉnh âm thanh | Giảm tiếng gốc khi đang đọc bản dịch, có nút tắt tiếng đọc |
| Xem YouTube | Phụ đề dịch hiện trên video, cả khi toàn màn hình, và chạy theo khi người nói chưa hết câu. Tạm dừng, tua, đổi video thì tiếng đọc theo kịp. Tắt được phụ đề trên video |
| Đọc theo lời thoại YouTube | Video có bản chép lời thì dịch trước và đọc khớp với hình, tự tăng tốc độ đọc cho vừa thời lượng mỗi câu. Không có thì nghe trực tiếp |
| Dừng | Một nút dừng toàn bộ việc nghe, dịch và đọc |

Chưa làm ở bản đầu tiên: nhận dạng qua micro, tự nhận biết ngôn ngữ đang nói,
phân biệt người nói, lưu bản ghi, và phát bản dịch vào cuộc họp cho người khác nghe.

## Ngôn ngữ

tinyasr quyết định **ngôn ngữ nói** (nghe được tiếng gì). Công cụ dịch quyết định
**ngôn ngữ đích**. Hai danh sách nằm trong
[languages.js](../extension/lib/languages.js), kiểm tra ngày 30/12/2026.

- tinyasr có hơn 70 ngôn ngữ và biến thể, gồm tiếng Việt, Anh, Nhật, Hàn, Trung, Thái.
- [Translator API](https://developer.chrome.com/docs/ai/translator-api) dịch được
  giữa 39 ngôn ngữ, gồm tiếng Việt.
- Ngôn ngữ nghe được nhưng Chrome chưa dịch được (như Khmer, Mã Lai, Ba Tư) chỉ có
  phụ đề gốc. Giao diện ghi rõ điều này ngay khi chọn ngôn ngữ.

Giao diện extension có tiếng Việt và tiếng Anh, theo ngôn ngữ của Chrome.

## Yêu cầu về chất lượng

- **Độ trễ:** mục tiêu tạm là dưới 3 giây từ lúc hết câu đến lúc bắt đầu đọc bản
  dịch. Con số này sẽ được chỉnh sau khi đo thử.
- **Riêng tư:** âm thanh không rời khỏi máy. Việc dịch chạy trên máy bằng
  Translator API. Khi chọn giọng đọc, ưu tiên giọng không dùng mạng.
- **Tải về lần đầu:** mỗi mô hình tinyasr nặng khoảng 29 đến 38 MiB (nén gzip).
  Chỉ tải mô hình của ngôn ngữ được chọn và hiện tiến độ.

## Các tình huống lỗi cần xử lý

- Tải mô hình thất bại: báo lỗi và cho thử lại.
- Cặp ngôn ngữ không dịch được: báo ngay khi chọn, không đợi đến lúc nghe.
- Máy không có giọng đọc cho ngôn ngữ đích: vẫn hiện phụ đề và báo lý do.
- Người nói nhanh hơn tốc độ đọc: tăng tốc độ đọc, nếu vẫn chậm thì bỏ bớt câu cũ và chỉ hiện phụ đề.
- Tab bị đóng: dừng nghe và giải phóng tài nguyên.

Thiết kế kỹ thuật nằm ở [kien-truc.md](kien-truc.md).
