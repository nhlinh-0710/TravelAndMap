# Travel & Map 2.0 — Nền tảng Du lịch Thông minh & Bản đồ Trực tuyến

Dự án được **tái cấu trúc toàn diện (Full-Stack Refactoring)** từ đồ án năm nhất viết bằng Java Swing / NetBeans sang kiến trúc **Modern Web Monorepo** chuẩn công nghiệp: **React 19 + TypeScript + TailwindCSS + Leaflet (OpenStreetMap)** kết hợp **Node.js (Express + TypeScript + Zod) + SQLite**.

---

## 1. So sánh Trước và Sau Tái cấu trúc

| Tiêu chí | Phiên bản cũ (Năm 1 - Java Swing) | Phiên bản mới (2.0 - Full-Stack Web App) |
|---|---|---|
| **Kiến trúc tổng thể** | 70 file `.java` + 64 file `.form` NetBeans, viết SQL trực tiếp trong hàm click nút (`ActionPerformed`) | Monorepo tách bạch **Frontend SPA** & **Backend REST API** theo kiến trúc phân tầng (`Routes` → `Services` → `DB`) |
| **Xử lý Lọc dữ liệu** | Tạo **28 JFrame riêng biệt** cho từng tổ hợp lọc bạn đồng hành (`AgenguoithichbanDaNang42TUOI.java`...) và **7 JFrame** cho món ăn | **1 endpoint động duy nhất** (`/api/companions`, `/api/food/spots`) kết hợp React State lọc đa chiều tức thì |
| **Cơ sở dữ liệu** | Tách rời 2 DB MySQL (`travelandmap` & `currencydb`) không có file `.sql`, cộng thêm 10+ file `.txt` lưu giỏ hàng/tin nhắn | **1 CSDL SQLite nhúng duy nhất** (19 bảng chuẩn hóa quan hệ, khóa ngoại, index), tự động tạo bảng & nạp dữ liệu mẫu khi chạy |
| **Bảo mật & Cấu hình** | Hardcode đường dẫn `D:\JAR_file\...` và lộ trực tiếp `TELEGRAM_BOT_TOKEN` trong mã nguồn | Quản lý hoàn toàn qua biến môi trường `.env` (`.env.example`), kiểm tra đầu vào chặt chẽ bằng **Zod** |
| **Giao diện & Bản đồ** | `AbsoluteLayout` fix cứng tọa độ pixel, dùng ảnh chụp màn hình làm nền, nháy cửa sổ khi `dispose()` | Giao diện **Responsive Web** hiện đại với TailwindCSS, bản đồ **Leaflet OpenStreetMap** đa lớp + định vị Nominatim |

---

## 2. Cấu trúc Thư mục Dự án

```text
TravelAndMap/
├── package.json                 # Quản lý npm workspaces (chạy đồng thời API & Web bằng 1 lệnh)
├── .env.example                 # Mẫu cấu hình môi trường an toàn
├── backend/                     # REST API Server (Express + TypeScript + Node 22 SQLite)
│   └── src/
│       ├── config/env.ts        # Cấu hình cổng, đường dẫn DB & Telegram OTP tùy chọn
│       ├── db/
│       │   ├── connection.ts    # Kết nối SQLite chế độ WAL & Foreign Keys
│       │   ├── schema.ts        # Định nghĩa 19 bảng dữ liệu chuẩn hóa
│       │   ├── seedData.ts      # Kho dữ liệu mẫu phong phú kế thừa từ dự án gốc
│       │   └── seed.ts          # Khởi tạo dữ liệu tự động (idempotent transaction)
│       ├── middleware/          # Xử lý lỗi tập trung & chuẩn hóa phản hồi JSON
│       ├── services/            # Nghiệp vụ tính toán ngân sách chuyến đi & tỷ giá ngoại tệ
│       ├── utils/otp.ts         # Sinh mã OTP 6 số an toàn (crypto) & gửi qua Telegram
│       └── routes/              # 10 nhóm RESTful API (/auth, /destinations, /tours, /planner, ...)
└── frontend/                    # Web Client (React 19 + Vite + TypeScript + TailwindCSS + Leaflet)
    └── src/
        ├── api/client.ts        # HTTP client chuẩn hóa kiểu dữ liệu (TypeScript generics)
        ├── context/             # Quản lý phiên người dùng & thông báo Toast toàn cục
        ├── components/          # AppLayout, AuthModal (OTP), InteractiveMap (Leaflet), SmartImage
        └── pages/               # 10 phân hệ nghiệp vụ hoàn chỉnh
```

---

## 3. Các Phân hệ Nghiệp vụ

1. **Xác thực OTP (`AuthModal` & `/api/auth`)**: Đăng nhập bằng số điện thoại + OTP 6 số (gửi qua Telegram Bot nếu cấu hình `.env`, hoặc hiển thị mã OTP Demo Local tiện lợi để kiểm thử ngay). Tự động nhận diện tài khoản cũ (`0384012896` — Minh Huy) hoặc mở luồng đăng ký thành viên mới.
2. **Trang chủ & Tìm kiếm Thông minh (`/`)**: Thanh tìm kiếm gợi ý tự động (Live Autocomplete), lọc theo chủ đề, thống kê dữ liệu thời gian thực và danh sách tour nổi bật.
3. **Bản đồ OpenStreetMap Đa lớp (`/explore`)**: Ghim trực quan Điểm tham quan, Tour và Quán ngon bản địa lên bản đồ Leaflet; tích hợp tìm kiếm tọa độ toàn cầu qua **Nominatim API** và đóng góp điểm đến mới.
4. **Đặt Tour Trọn gói (`/tours`)**: Xem lịch trình chi tiết từng ngày, chính sách hoàn hủy, quy trình đặt tour & thanh toán 3 bước (Thông tin khách → Thẻ quốc tế / VietQR → Vé điện tử) cùng bảng quản lý lịch sử đơn đặt.
5. **Hoạch định Chuyến đi 5-trong-1 (`/planner`)**: Lên timeline lịch trình lưu SQLite, công cụ dự toán chi phí trực quan, cẩm nang du lịch 12 tháng (Đà Lạt, Mộc Châu, Sa Pa), so sánh ưu/nhược điểm phương tiện và nhật ký hành trình.
6. **Săn & So sánh Vé máy bay (`/flights`)**: Tự động chỉ ra chuyến rẻ nhất, chuyến cao nhất, biên độ tiết kiệm theo số lượng vé & hạng ghế, kèm lưu/xóa lịch sử tra cứu.
7. **Hộp mù Du lịch — Mystery Travel (`/mystery`)**: Chọn hạn mức ngân sách & sở thích để nhận phong bì gợi ý điểm đến bí mật hoặc xem trước danh sách phù hợp.
8. **Ẩm thực theo Thời tiết (`/food`)**: Gợi ý 18 quán ngon Đà Nẵng theo thời tiết (Nắng nóng / Mưa lạnh / Dịu mát), tìm quán gần số nhà của bạn, áp mã Voucher (`COMNHA60`, `BUNDAU50`, `SASHIMI30`), giỏ hàng và đánh giá sao.
9. **Tìm Bạn Đồng hành & Chat (`/companions`)**: Lọc động theo Thành phố, Giới tính, Độ tuổi, Sở thích; kết bạn và nhắn tin trực tiếp lưu trữ trong SQLite.
10. **Cộng đồng & Đổi Ngoại tệ (`/community`, `/currency`)**: Mạng xã hội chia sẻ bài review, thả tim, bình luận đa cấp và công cụ quy đổi 7 loại ngoại tệ du lịch.

---

## 4. Khởi chạy Toàn bộ Hệ thống chỉ với 1 Lệnh Duy nhất

Yêu cầu duy nhất: **Node.js >= 22.5** (không cần cài XAMPP, MySQL hay cấu hình thủ công).

Bạn chỉ cần **click đúp vào file `start.bat`** (trên Windows) hoặc gõ **1 lệnh duy nhất**:

```bash
npm start
```
*(hoặc `.\start.bat` trên PowerShell / CMD)*

Script khởi chạy hợp nhất (`scripts/start-all.mjs`) sẽ **tự động thực hiện từ A → Z**:
1. Tự tạo file `.env` từ `.env.example` nếu chưa có.
2. Tự chạy `npm install` cài toàn bộ thư viện nếu máy mới clone chưa có `node_modules`.
3. Tự giải phóng cổng `4000` và `5173` nếu có tiến trình cũ bị treo.
4. Tự khởi tạo CSDL SQLite + nạp dữ liệu mẫu, bật đồng thời **Backend API (`:4000`)** & **Frontend Web (`:5173`)**.
5. Tự kiểm tra trạng thái sẵn sàng (Health Check) và **tự động mở trình duyệt** vào trang chủ `http://localhost:5173`.
