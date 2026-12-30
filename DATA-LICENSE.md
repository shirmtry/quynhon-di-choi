# Dữ liệu và ảnh

- `data/raw/osm.json`, dữ liệu tọa độ/tên/nhóm OSM trong `src/data/places.json`, và các bảng dữ liệu dẫn xuất: © OpenStreetMap contributors, **Open Database License (ODbL) 1.0**. Xem https://www.openstreetmap.org/copyright và https://opendatacommons.org/licenses/odbl/1-0/. Dữ liệu dẫn xuất được cung cấp lại tại repo này theo ODbL 1.0.
- Nội dung biên tập gốc trong `data/guides.mjs`: MIT. Các gợi ý không khẳng định đã xác minh cơ sở tại chỗ.
- `public/images/`: từng ảnh giữ giấy phép riêng. Tên tác giả, liên kết bản gốc, liên kết giấy phép, mô tả thay đổi và ngày tải nằm trong **`src/data/photos.json`** và cửa sổ **Nguồn dữ liệu & ảnh** của website. Những ảnh CC BY-SA được chia sẻ lại cùng giấy phép gốc; không áp dụng MIT cho các ảnh này. Ảnh chỉ được dùng ở kích thước thu nhỏ/cắt khung hiển thị.
- Phông Be Vietnam Pro và Lora được cung cấp bởi Fontsource theo SIL Open Font License; văn bản giấy phép có trong các gói npm tương ứng.
- Không có ảnh tải từ Google Maps, đánh giá giả, giá vé tự đặt hoặc thông tin người dùng bị thu thập.

## Phạm vi bản quét

Tọa độ: **13.57–13.96°B, 109.08–109.41°Đ**. Phạm vi du lịch gồm Quy Nhơn và một phần vùng lân cận, không phải ranh giới hành chính. Truy vấn đầy đủ nằm trong `scripts/scan-osm.mjs` và `data/raw/osm.json`. Chỉ lấy bản ghi **có tên** thuộc các nhóm được liệt kê trong truy vấn.

Từ 300 bản ghi thô, 21 mục được loại/gộp, bổ sung 7 điểm hướng dẫn để có 286 địa điểm công bố tại lần dựng ban đầu. Xem `data/audit.json` cho lý do từng mục. Số mới nhất nằm ở `src/data/report.json`. Dữ liệu không bao phủ mọi cơ sở ngoài đời, không bảo đảm địa điểm còn hoạt động.

Địa điểm từ đa giác OSM dùng tâm khung bao; điểm bổ sung dùng tọa độ tham khảo và được đánh dấu trên giao diện. Thông tin giờ mở cửa lấy từ OSM nếu có vẫn được gắn nhãn chưa xác minh.
