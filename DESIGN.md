# DESIGN.md · Montakun Prompts (concept A "Phiếu")

Phúc chốt concept A ngày 04/12/2026, sau báo cáo R&D `research/2026-12-04-ui-ux-rnd.md`. File này thay cho bộ luật v1 "Son đỏ masonry"; bản v1 đã xoá theo yêu cầu của Phúc. Skill Impeccable, Taste và Emil đọc file này khi làm UI.

- Figma: https://www.figma.com/design/8rYd83EbVnQB3NmeQfANEN (trang Brand, Components, Website)
- Prototype v3: https://claude.ai/artifact/3pw67eH5V2nQotponEPSjN

## 0. Song ngữ (Phúc duyệt 04/12/2026)

- Tiếng Anh là bản gốc và mặc định; tiếng Việt viết lại cho tự nhiên, không dịch từng chữ. URL `/en/…`, `/vi/…`, `x-default` → `/en`.
- Không tự chuyển hướng theo IP hay ngôn ngữ trình duyệt. Trình duyệt tiếng Việt mà đang ở `/en` thì hiện một dải mỏng "Xem bằng Tiếng Việt? · Có / Không".
- Địa chỉ không có ngôn ngữ (montakun.com) mở bản tiếng Anh. Ai đã tự bấm chọn "Tiếng Việt" thì lần sau mở bản tiếng Việt (cookie `mtk-lang`).
- Nút đổi ngôn ngữ "English · Tiếng Việt" ở header, bên phải ô tìm; không cờ, không "EN/VI". Mobile: trong tab Me/Tôi và footer.
- Prompt của người dùng giữ nguyên ngôn ngữ gốc, có nhãn VI/EN. Bản dịch máy chỉ hiện khi người xem bấm, nằm dưới bản gốc, kèm câu "Kết quả được tạo từ prompt gốc". Nút chép đổi thành "Chép bản dịch" khi đang xem bản dịch.
- Số theo locale (1,240 / 1.240); số sê-ri Nº 000482 không đổi.
- Từ Việt chỉ giữ ở chỗ "in": con mộc, cuống phiếu. Nút và menu dùng từ thường của ngôn ngữ người đọc.
- Hero: "Every prompt, with the result it made." / "Prompt có kết quả thật." Bộ copy đầy đủ: `research/2026-12-04-intl-rnd.md` mục 6.
- Figma: các khung "· EN" là bản chính; khung "· VI" nằm ngay dưới (y + 3200).

## 1. Ý tưởng

Mỗi kết quả prompt là một **tấm phiếu** trong một cuốn sổ công khai. Phiếu có:

- số sê-ri (Nº 000482);
- cuống màu theo loại;
- đường đục lỗ và hai khuyết tròn;
- mép phải răng cưa.

Trang đặt trên giấy ngà kẻ dòng như sổ, có hạt giấy và lề đỏ. Màu đỏ chỉ xuất hiện như dấu đóng: logo, mộc "Nổi bật" và mộc "Đã chép".

> Cập nhật 06/12/2026 (PO): danh sách prompt chuyển sang lưới masonry kiểu Pinterest, thẻ thẳng, không nghiêng, không so le (xem §5). Thẻ trong danh sách bỏ cuống/lỗ đục cho gọn; vẫn giữ màu theo loại, chữ, và thông tin: tiêu đề, model, tác giả, lượt thích.

## 2. Màu (collection Figma "Phiếu · Color")

| Token | Hex | Dùng cho | Tương phản |
|---|---|---|---|
| paper | #F4ECDD | nền trang | |
| paper-deep | #E9DDC7 | nền phụ, chỗ chờ ảnh | |
| paper-raised | #FBF7EF | mặt phiếu, ô nhập | |
| rule | #CDBFA8 | dòng kẻ, gạch chấm | |
| ink | #1B1A17 | chữ chính | 14,8:1 trên giấy |
| ink-muted | #5B5348 | chữ phụ | 6,4:1 trên giấy |
| son | #C93A14 | nút chính, mộc | chữ trắng 5,1:1 |
| son-bright | #F2542D | mảng lớn, chỉ đi với chữ mực | 5,0:1 với mực |
| tem | #1D3E7A | tem Credit, viền focus | 8,9:1 trên giấy |
| kind-image | #155E63 | cuống phiếu Ảnh | chữ trắng 7,5:1 |
| kind-video | #C93A14 | cuống phiếu Video | chữ trắng 5,1:1 |
| kind-app | #2F5D2A | cuống phiếu App | chữ trắng 7,7:1 |
| kind-agent | #7A4A00 | cuống phiếu Agent/Skill | chữ trắng 7,5:1 |

Luật:

- Không đặt chữ son cỡ nhỏ trên nền giấy, vì chỉ đạt 4,36:1. Son chỉ dùng cho chữ từ 24 px trở lên, hình và nút.
- Không tím, không gradient, không glow.

## 3. Chữ

| Vai trò | Font | Ở đâu |
|---|---|---|
| Chữ cọ | Shantell Sans 800, INFM 100, BNCE 0 (thay Caveat Brush vì Caveat Brush không có tiếng Việt) | Hero và tiêu đề ghi chú; tối đa 1 câu mỗi màn hình |
| Tiêu đề | Bricolage Grotesque ExtraBold | Tiêu đề trang và tiêu đề mục |
| Giao diện, đọc | Be Vietnam Pro 400–700 | Mọi chỗ còn lại; hỗ trợ đủ tiếng Việt |
| Bản in | IBM Plex Mono | Ô "BẢN IN" chứa prompt, số sê-ri, nhãn cuống, giá trị trong bảng hoá đơn |

Text style trong Figma: Brush Hero, Brush, Display, H2, Title, Button, Body, BodySmall, Meta, Serial, Mono, PromptPrint.

## 4. Component (trang Components)

- **Mộc (logo).** Con dấu đỏ in hơi lệch, có vết mực, xoay -5°. Bên trong là chữ "M" với một khối con trỏ phía dưới.
  - Biến thể: mộc chính, mộc đảo màu, Tem 24 (favicon).
  - Lockup: "montakun / PROMPTS · Nº 000482".
- **Phiếu.**
  - Format: N 4:5, N 9:16, N 1:1, N 3:4, N 2:3, W 16:9, W 4:3.
  - Thuộc tính: Title, Meta, Creator, Likes, Kind, Serial, Excerpt.
  - Màu cuống đổi theo token loại.
- **Tem Credit.** Tem bưu chính màu xanh.
  - **Chỉ chủ tài khoản thấy**: trên header và trong ô chủ phiếu ở trang chi tiết. Không bao giờ hiện trên phiếu công khai.
  - Credit không đổi ra tiền.
- **Mộc.** Có hai con mộc: "ĐÃ CHÉP" và "TUẦN 49 · NỔI BẬT".
- **Nút.**
  - Kiểu: Son / Mực / Viền.
  - Trạng thái: Default / Hover / Pressed / Focus.
  - Góc vuông.
- **Bộ lọc loại.** Mỗi loại có vạch màu riêng; chip đang chọn chuyển sang màu mực.

## 5. Bố cục

### Feed (masonry, cập nhật 06/12/2026)

- Dùng chung cho trang chủ, các tab hồ sơ, tìm kiếm, trang skill và "liên quan" ở trang chi tiết (`components/masonry.tsx`).
- Thẻ giữ đúng tỉ lệ ảnh/video từ API (kẹp trong 1:2 đến 2:1; thiếu kích thước thì 4:5), xếp theo thứ tự feed vào cột đang ngắn nhất (hoà thì cột trái). Thêm trang mới không làm thẻ cũ đổi chỗ.
- Số cột theo bề rộng khung chứa: 2 (< 600 px), 3, 4 (≥ 880), 5 (≥ 1140), 6 (≥ 1400). Khoảng cách 12 / 16 / 20 px, đều cả ngang lẫn dọc.
- Không nghiêng, không so le. Thứ tự DOM = thứ tự feed (Tab và trình đọc màn hình đi theo feed).
- Thẻ: ảnh/video ở trên, nhãn loại màu ở góc; dưới là tiêu đề (tối đa 2 dòng), dòng model mono, tác giả và lượt thích.
- Cuộn vô hạn theo cursor, mỗi trang 12 thẻ; khung xương khi tải; câu kết khi hết; lỗi thì có nút thử lại. Cuối feed trang chủ vẫn có thẻ viền gạch "Prompt tiếp theo có thể là của bạn".
- Hover (hoặc focus bằng bàn phím): prompt nhiều ảnh tự trượt 1,8 s/ảnh, có chấm chỉ vị trí; prompt video phát đoạn xem trước tắt tiếng, lặp. Rời chuột thì về ảnh bìa. Cảm ứng và `prefers-reduced-motion`: không tự chạy.

### Hero

- Chữ cọ "Prompt có kết quả thật.", trong đó chữ "thật." màu son.
- Bên cạnh là chồng phiếu nhỏ và mộc Nổi bật.
- Dưới hero là dải mực chạy vòng liên tục các prompt nổi bật tuần (số, tiêu đề, model); mỗi mục mở chi tiết. Dừng khi hover/focus; `prefers-reduced-motion` thì đứng yên và cuộn tay.

### Chi tiết

- Phiếu kết quả chiếm 7 cột, công thức chiếm 5 cột.
- Cột công thức gồm:
  - dòng sê-ri;
  - H1;
  - ô "BẢN IN" (mono);
  - ba nút: Chép prompt / Mở trong Montakun Video / Like;
  - bảng hoá đơn có chấm dẫn dòng (model, thông số, seed, lượt chép, remix);
  - ô Credit chỉ chủ phiếu thấy.
- Dưới cùng là chuỗi remix: các phiếu nối nhau trên một đường gạch.

### Mobile

- Một cột.
- Bộ lọc cuộn ngang.
- Thanh tab 5 mục: Phiếu, Tìm, Đăng, Tem, Tôi.

## 6. Chuyển động

- Easing `cubic-bezier(.23,1,.32,1)`, thời lượng 160–280 ms.
- Hover thẻ: nhấc lên 3 px, bóng đậm hơn (không xoay).
- Chép prompt: mộc "ĐÃ CHÉP" đóng xuống, thu từ 1.6 về 1 kèm xoay, giữ một lúc rồi mờ dần. Hiệu ứng này thay cho toast.
- Với `prefers-reduced-motion`, mộc hiện rồi tắt, không có hiệu ứng thu phóng.
- Nút ấn xuống thu về 0.97.

## 7. Chống "nhìn là biết AI làm" (Impeccable, Taste, Emil)

Không dùng:

- gradient tím hoặc xanh, glassmorphism, viền phát sáng;
- nhãn eyebrow in hoa phía trên tiêu đề;
- emoji làm icon;
- lưới thẻ giống hệt nhau bo góc 16 px;
- font Inter;
- số liệu bịa ở hero.

Phải có:

- ảnh kết quả thật;
- icon SVG nét mảnh;
- mỗi màn hình ít nhất một chi tiết làm tay: chữ cọ, băng dính, mộc in lệch hoặc hạt giấy;
- một chất liệu Việt: sổ kẻ dòng và con mộc đỏ;
- viền focus rõ, dùng màu tem;
- mọi phiếu mở được bằng bàn phím.

## 8. Cover

- Trên trang Brand có hai khung: "Cover · Web / Social 1600×900" và "Cover · OG 1200×630".
- File PNG xuất ra nằm trong `phieu/`.
- Lớp chữ cọ tên "Chữ cọ (thay bằng chữ vẽ tay khi có)". Nên thay bằng chữ vẽ tay thật trước khi ra mắt.
