# Quy Nhơn Đi Chơi 🌊

**Một chút nắng. Một trời hẹn vui.** Website tiếng Việt để tìm điểm ăn uống, cà phê, biển đảo, vui chơi và văn hóa tại Quy Nhơn cùng vùng ven biển lân cận.

**Website:** https://shirmtry.github.io/quynhon-di-choi/  
**Repository public:** https://github.com/shirmtry/quynhon-di-choi  
**Thư mục làm việc:** `D:\QUY-NHON-DI-CHOI`

![Giao diện máy tính](docs/screenshots/desktop-home.png)

## Có gì trong cuốn sổ?

- **286 địa điểm thuộc 6 nhóm**: 143 điểm ăn uống, 67 cà phê, 19 biển/cảnh quan, 18 vui chơi, 23 văn hóa, 16 điểm buổi tối.
- Tìm không dấu, lọc khu vực, sắp xếp A–Z, phân trang và xếp theo khoảng cách đường chim bay khi người dùng chủ động bật định vị.
- Bản đồ Leaflet/OpenStreetMap, điểm tọa độ, cửa sổ chi tiết, liên kết nguồn và mở chỉ đường Google Maps.
- Lưu điểm yêu thích; 3 lịch trình gợi ý; thêm/bớt/đổi thứ tự điểm; tải lịch `.txt` và chia sẻ bằng liên kết.
- **16 ảnh tải về có tác giả và giấy phép** từ Wikimedia Commons, ghi nguồn ngay trong giao diện. Ảnh món ăn được gắn nhãn minh họa.
- Giao diện đáp ứng cho điện thoại/máy tính, phông tiếng Việt tự lưu trữ, điều hướng bàn phím và hỗ trợ giảm chuyển động.
- Không cần tài khoản; mục yêu thích và lịch trình lưu bằng `localStorage` trong trình duyệt.

## Kết quả thu thập ngày 30/12/2026

Quét **300 bản ghi OpenStreetMap có tên** theo truy vấn trong [scripts/scan-osm.mjs](scripts/scan-osm.mjs). Sau khi loại/gộp **21** mục và bổ sung **7** điểm hướng dẫn, bản dựng có **286** địa điểm; **24** điểm có mô tả và gợi ý biên tập riêng.

Phạm vi: **13.57–13.96°B, 109.08–109.41°Đ**, gồm Quy Nhơn và một phần vùng lân cận; đây là vùng du lịch do dự án chọn, không phải ranh giới hành chính. Quét trọn các nhóm được định nghĩa trong truy vấn, nhưng OSM không chứa mọi cơ sở ngoài đời. Dữ liệu chưa xác minh tại chỗ, không công bố giá hoặc đánh giá sao tự đặt. Giá, giờ và tình trạng hoạt động cần xác nhận trực tiếp.

- [Bản quét gốc](data/raw/osm.json) · [Bổ sung tọa độ có nguồn](data/raw/osm-extra.json)
- [Nhật ký loại/gộp từng bản ghi](data/audit.json) · [Báo cáo bản dựng](src/data/report.json)
- [Danh bạ xuất bản](src/data/places.json) · [Tác giả/giấy phép của từng ảnh](src/data/photos.json)

Các điểm bổ sung chưa tìm được đối tượng OSM phù hợp dùng tọa độ tham khảo; tâm đa giác OSM cũng được đánh dấu “vị trí tham khảo”.

## Chạy và kiểm tra

Cần Node.js 24 và npm. Các phiên bản phụ thuộc đã khóa trong `package-lock.json`.

```powershell
Set-Location D:\QUY-NHON-DI-CHOI
npm ci
npm run dev
```

```powershell
npm run check:data
npm run build
npx playwright install chromium
npm test
```

Bộ kiểm thử trình duyệt bao phủ tìm không dấu, bộ lọc, mục yêu thích còn sau tải lại, sửa lịch trình, xuất tệp, liên kết chia sẻ, bản đồ, nguồn ảnh, đóng hộp thoại bằng Escape, phân trang và kiểm tra tràn ngang. Chạy cùng kịch bản ở kích thước máy tính và điện thoại. Ô bản đồ được thay bằng ảnh nhỏ trong kiểm thử để không phụ thuộc máy chủ bên ngoài.

Kiểm thử mặc định tự mở cổng **4318**, bật chế độ cổng cố định để tránh dùng nhầm ứng dụng khác. Nếu đã tự chạy bản preview của chính dự án:

```powershell
$env:PLAYWRIGHT_BASE_URL='http://127.0.0.1:4174/'
npm test
```

## Quét và cập nhật dữ liệu

```powershell
npm run scan
node scripts/scan-extra.mjs
npm run photos
npm run data
npm run check:data
npm run build
```

`scan-extra.mjs` là tra cứu bổ sung có tên qua Nominatim: tuần tự, cách nhau 2 giây. Dữ liệu thô được lưu để kiểm toán và tránh gọi lại khi xây dựng website. Kiểm tra bản diff trước khi xuất bản bản quét mới. Website đọc dữ liệu tĩnh, không gọi Overpass/Nominatim khi người dùng duyệt trang.

`npm run photos` dùng bản cache và chỉ tải ảnh có giấy phép được hỗ trợ. Xem lại thông tin tác giả và giấy phép khi thêm ảnh mới. Mô tả trải nghiệm trong `data/guides.mjs` được giữ riêng để không thay thế dữ liệu nguồn.

## Ảnh chụp giao diện

Các ảnh sau được chụp bằng Playwright; ảnh địa điểm được thu thập từ Wikimedia Commons:

- [Máy tính](docs/screenshots/desktop-home.png) · [Toàn trang máy tính](docs/screenshots/desktop-full.png)
- [Điện thoại](docs/screenshots/mobile-home.png) · [Toàn trang điện thoại](docs/screenshots/mobile-full.png)
- [Bản đồ](docs/screenshots/map.png) · [Chi tiết địa điểm](docs/screenshots/place-detail.png)

Chụp lại khi đã mở preview, hoặc chụp trực tiếp website đã triển khai:

```powershell
$env:SITE_URL='https://shirmtry.github.io/quynhon-di-choi/'
node scripts/capture.mjs
```

## Triển khai

GitHub Pages được cấu hình lấy bản dựng từ GitHub Actions. Mỗi lần đẩy `main`, workflow [.github/workflows/deploy.yml](.github/workflows/deploy.yml) kiểm tra dữ liệu, build, chạy kiểm thử desktop/mobile rồi xuất bản thư mục `dist`. Không cần API key hoặc bí mật triển khai trong mã nguồn.

## Giấy phép

Mã ứng dụng và nội dung biên tập gốc: [MIT](LICENSE). Dữ liệu OSM dẫn xuất: **ODbL 1.0**. Ảnh: giấy phép riêng của từng tác giả; cùng thông tin đó áp dụng cho ảnh xuất hiện trong ảnh chụp giao diện. Chi tiết tại [DATA-LICENSE.md](DATA-LICENSE.md), [src/data/photos.json](src/data/photos.json) và cửa sổ **Nguồn dữ liệu & ảnh** trên website.
