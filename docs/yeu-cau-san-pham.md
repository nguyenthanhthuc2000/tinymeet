# tinymeet: yêu cầu sản phẩm

> **Trạng thái:** đã chốt hướng ngày 30/12/2026, chưa có code. Lý do của từng lựa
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
| Dừng | Một nút dừng toàn bộ việc nghe, dịch và đọc |

Chưa làm ở bản đầu tiên: nhận dạng qua micro, tự nhận biết ngôn ngữ đang nói,
phân biệt người nói, lưu bản ghi, và phát bản dịch vào cuộc họp cho người khác nghe.

## Ngôn ngữ

tinyasr quyết định **ngôn ngữ nói** (nghe được tiếng gì). Công cụ dịch quyết định
**ngôn ngữ đích**. Bảng dưới đối chiếu 23 ngôn ngữ của tinyasr với
[Translator API có sẵn trong Chrome](https://developer.chrome.com/docs/ai/translator-api),
kiểm tra ngày 30/12/2026.

| Nhóm | Ngôn ngữ |
| --- | --- |
| Nghe được và Chrome dịch được (17) | Anh, Nga, Ukraina, Tây Ban Nha, Ý, Bồ Đào Nha, Ả Rập, Indonesia, Pháp, Đức, Trung, Thổ Nhĩ Kỳ, Hindi, Marathi, Ba Lan, Séc, Slovakia |
| Nghe được nhưng Chrome chưa dịch được (6) | Uzbek, Ba Tư, Khmer, Mã Lai, Azerbaijan, Urdu |

**Tiếng Việt:** tinyasr chưa nghe được tiếng Việt, nên chưa thể dịch từ tiếng
Việt sang tiếng khác. Chiều ngược lại thì được, vì Translator API có tiếng Việt.

Với sáu ngôn ngữ ở nhóm thứ hai, bản đầu tiên chỉ hiện phụ đề gốc, không dịch và
không đọc. Giao diện ghi rõ điều này ngay khi chọn ngôn ngữ.

Giao diện extension có tiếng Việt và tiếng Anh, theo ngôn ngữ của Chrome.

## Yêu cầu về chất lượng

- **Độ trễ:** mục tiêu tạm là dưới 3 giây từ lúc hết câu đến lúc bắt đầu đọc bản
  dịch. Con số này sẽ được chỉnh sau khi đo thử.
- **Riêng tư:** âm thanh không rời khỏi máy. Việc dịch chạy trên máy bằng
  Translator API. Khi chọn giọng đọc, ưu tiên giọng không dùng mạng.
- **Tải về lần đầu:** mỗi mô hình tinyasr nặng khoảng 28 đến 36 MiB (nén gzip).
  Chỉ tải mô hình của ngôn ngữ được chọn và hiện tiến độ.

## Các tình huống lỗi cần xử lý

- Tải mô hình thất bại: báo lỗi và cho thử lại.
- Cặp ngôn ngữ không dịch được: báo ngay khi chọn, không đợi đến lúc nghe.
- Máy không có giọng đọc cho ngôn ngữ đích: vẫn hiện phụ đề và báo lý do.
- Người nói nhanh hơn tốc độ đọc: tăng tốc độ đọc, nếu vẫn chậm thì bỏ bớt câu cũ và chỉ hiện phụ đề.
- Tab bị đóng: dừng nghe và giải phóng tài nguyên.

Thiết kế kỹ thuật nằm ở [kien-truc.md](kien-truc.md).
