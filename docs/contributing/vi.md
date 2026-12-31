# Cách đóng góp

[English](../../CONTRIBUTING.md) | [简体中文](zh.md) | [Español](es.md) | [Français](fr.md) | [日本語](ja.md) | [Deutsch](de.md) | [Português (Brasil)](pt.md) | [Italiano](it.md) | [한국어](ko.md) | [हिन्दी](hi.md) | [Polski](pl.md) | [Русский](ru.md) | [עברית](he.md) | [Suomi](fi.md) | [العربية](ar.md) | [Bahasa Indonesia](id.md) | [Türkçe](tr.md) | Tiếng Việt | [नेपाली](ne.md) | [ไทย](th.md)

Cách dễ nhất là để AI của bạn lo phần chuẩn bị. Sao chép câu lệnh từ [opencities.dev](https://opencities.dev/vi), hoặc bảo trợ lý lập trình của bạn đọc [AGENTS.md](../../AGENTS.md).

## Sáu nguyên tắc của chúng tôi

1. **Tính mở.** Không thêm bất cứ điều gì bất hợp pháp hoặc riêng tư. Chỉ thêm những gì mọi người đều được dùng: sản phẩm của chính bạn, hoặc nguồn có giấy phép mở kèm ghi công. Không bao giờ sao chép từ Google, Apple hay các bản đồ đóng khác. Nếu không chắc về quyền sử dụng, hãy bỏ qua.
   - **[Không bao giờ hiển thị quốc gia](../../AGENTS.md#name-places-without-a-country)** trên trang web: không tên, mã, cờ hay biên giới, chỉ thành phố và bang hoặc tỉnh của nó, hoặc [thành phố mà nơi đó thuộc về](../../AGENTS.md#is-it-part-of-a-city).
2. **Hoạt động tốt và không làm hỏng gì.** Mọi bước kiểm tra đều đạt, chuyến tham quan hoạt động, và các địa điểm khác vẫn giữ nguyên.
3. **Tốc độ.** Mọi địa điểm đều nằm trong [giới hạn tốc độ](../../README.md#keep-every-place-fast) của chúng tôi, cả trên điện thoại. Không cần phải nhanh nhất có thể.
4. **Trung thực với địa điểm thật.** Không hiển thị điều gì sai rõ ràng và không cố ý gây hiểu lầm. Lỗi nhỏ không sao, vì có thể sửa sau.
5. **Sự đơn giản.** Thay đổi không làm màn hình bị quá tải.
6. **Niềm vui.** Khi năm nguyên tắc đầu đã đạt, hãy mang lại nhiều niềm vui nhất mà các nguồn hiện có cho phép: cho nhà phát triển, và cho người chơi chỉ muốn tận hưởng địa điểm, nhất là khi khám phá bằng nhân vật đại diện.

## Điều gì xảy ra với pull request của bạn

1. **Kiểm tra tự động** xem xét định dạng, vị trí, kích thước và nguồn.
2. **Một người** xem kết quả bằng 3D. Những thay đổi nhỏ ở một địa điểm, như một tòa nhà, được gộp tự động sau khi vượt qua kiểm tra.
3. Sau khi được gộp, thay đổi sẽ xuất hiện trên opencities.dev, và tên người dùng GitHub của bạn được thêm vào trang người đóng góp.

**Bạn có thể mở bao nhiêu pull request về thành phố và tòa nhà tùy thích.** Về toàn bộ ứng dụng, chúng tôi xem xét tối đa 2 pull request mỗi người mỗi ngày, và phần còn lại chờ đến ngày hôm sau. Về toàn bộ ứng dụng nghĩa là thay đổi trình xem, trang web hoặc mã khác mà mọi thành phố đều dùng, kể cả khi đi kèm một thành phố.

**Nếu thay đổi thuộc toàn bộ ứng dụng, hãy ghi trong một dòng nó cải thiện chỉ số nào trong năm chỉ số của chúng tôi:** người đóng góp mới, người đóng góp hài lòng và quay lại, nhà phát triển mới, nhà phát triển hài lòng và tiếp tục sử dụng, hoặc tốc độ, độ ổn định và khả năng mở rộng, kể cả các đợt chuyển đổi lớn. Nếu không có, hãy ghi đó là việc bảo trì khác. Điều này chỉ quyết định chúng tôi xem xét gì trước. Thành phố, tòa nhà và giao diện bản đồ không cần ghi.

## Những đóng góp đầu tiên phù hợp

- Trên trang web, nhấp vào một tòa nhà bạn biết, rồi nhấp “Cải thiện tòa nhà này”.
- Thêm thành phố của bạn. Mọi địa điểm mới đều theo [cùng một bộ quy tắc](../../AGENTS.md#the-rules-for-every-new-place).
- Xây dựng một công trình nổi tiếng [chi tiết đến mức bạn muốn](../../AGENTS.md#add-a-building-or-improve-one). Nhìn gần sẽ thấy mọi chi tiết, nhìn xa sẽ thấy phiên bản đơn giản.
- Sửa chiều cao hoặc mái nhà trông chưa đúng.
- Sửa bản dịch, hoặc thêm một ngôn ngữ, trong [`site/src/i18n`](../../site/src/i18n).

Bạn không cần viết thông tin hay lịch sử. [Exa sẽ tìm chúng](../../AGENTS.md#what-a-buildings-page-says) khi có người mở một tòa nhà, bằng ngôn ngữ của người đó.

## Chăm sóc một thành phố

Nếu hiểu rõ một thành phố, bạn có thể trở thành người phụ trách và xem xét các thay đổi ở đó. Hãy mở issue để đề nghị.

## Đóng góp của bạn và giấy phép

Khi đóng góp, bạn đồng ý chia sẻ mã của mình theo [giấy phép MIT](../../LICENSE) và dữ liệu thành phố theo [giấy phép ODbL](../../DATA-LICENSE.md). Chỉ thêm những gì bạn có quyền chia sẻ.

Hãy tử tế, và tin rằng mọi người đều có ý tốt.
