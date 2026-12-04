# Harness v2: Biên Niên Ký AI — Nền Tảng Truyện Nhập Vai AI GM (Bản Thương Mại VN)

> **Mục tiêu v1:** Ra mắt nhanh trong 1–2 tuần, người dùng phổ thông bấm vào là chơi được ngay (không cần biết API Key), có hệ thống **Ví Xu + Nạp VietQR tự động** và **Thẻ chia sẻ 9:16** để kiểm chứng khả năng kiếm tiền thật qua TikTok/Reels/Threads.

---

## 1. Tầm Nhìn, Mô Hình Kinh Doanh & Phạm Vi (Product & Monetization Spec)

- **Tên dự án (có thể đổi):** `Biên Niên Ký AI`
- **Ngôn ngữ giao diện & dẫn truyện:** Tiếng Việt
- **Mô hình cốt lõi:** **AI đóng vai Quản trò (Game Master / GM)** dẫn truyện nhập vai theo hành động tự do + gợi ý nhanh, kết hợp **Hình ảnh minh họa (ảnh mốc có sẵn + vẽ AI theo yêu cầu)**.
- **Mô hình thu tiền (Freemium + Ví Xu):**
  - **Chơi thử không cần đăng nhập:** Miễn phí **3 lượt đầu** (giới hạn theo session/IP) để giảm rào cản thoát trang.
  - **Đăng nhập Google 1 chạm:** Tặng ngay **15 Xu** khi tạo tài khoản mới (đủ chơi hết đoạn cao trào đầu tiên).
  - **Định giá Xu rõ ràng (bảo vệ biên lợi nhuận API):**
    - `1 lượt dẫn truyện AI (Text)`: **1 Xu**
    - `Ảnh minh họa theo mốc cốt truyện có sẵn`: **0 Xu (Miễn phí)**
    - `1 lần bấm "Vẽ minh họa cảnh này" bằng AI`: **3 Xu** *(tách riêng để không bao giờ bị lỗ tiền API tạo ảnh)*
  - **Gói nạp VietQR tự động (PayOS / SePay):**
    - **Gói Trải Nghiệm:** `19.000đ` = **80 Xu**
    - **Gói Nhập Vai (Phổ biến):** `49.000đ` = **250 Xu**
    - **Gói Đại Hiệp:** `99.000đ` = **600 Xu**
  - **Điểm danh hàng ngày (Daily Check-in):** Nhận **3 Xu/ngày** *(chỉ cộng khi số Xu hiện tại < 5 để giữ chân người chơi quay lại mà không cho tích trữ vô hạn)*.
- **Phạm vi v1 vs. v2:**
  - **v1 (Làm ngay):** Thư viện 4 kịch bản chuẩn gu VN + Trải nghiệm Đọc nhập vai + Minh họa kết hợp + Đăng nhập Google + Ví Xu & VietQR tự động + Thẻ chia sẻ viral + Trang Admin đơn giản để bạn tự thêm/sửa kịch bản.
  - **v2 (Mở sau khi có đơn nạp thật):** Creator Studio công khai cho cộng đồng tự tạo & chia sẻ kịch bản (tránh tốn công sớm và tránh rủi ro kiểm duyệt nội dung nhạy cảm ở giai đoạn đầu).

---

## 2. Cơ Chế Nhập Vai, AI GM Engine, Minh Họa & Tối Ưu Chi Phí

### Cấu trúc phản hồi của Quản trò AI (Structured GM Output — Server-side)
Mọi lệnh gọi AI **bắt buộc chạy qua Backend API** (tuyệt đối không lộ API Key ở Client). Mỗi lượt AI trả về JSON Schema chuẩn:
1. `narrative`: Đoạn văn diễn biến tiếp theo giàu hình ảnh, bám sát văn phong thể loại & bối cảnh (giới hạn độ dài hợp lý ~150–250 từ để đọc cuốn và tiết kiệm token).
2. `sceneImagePrompt`: Mô tả ngắn khung cảnh (tiếng Anh, bám `artStyle` của kịch bản) dùng khi người chơi bấm nút vẽ ảnh.
3. `matchedBeatId` *(tùy chọn)*: Nếu bước vào Mốc cốt truyện có sẵn ảnh minh họa, hiển thị ảnh tĩnh miễn phí ngay lập tức.
4. `statChanges`: Biến động chỉ số (VD: `HP -10`, `Linh lực +15`, kèm lý do ngắn).
5. `inventoryChanges`: Vật phẩm nhặt được hoặc tiêu hao khỏi **Kho đồ**.
6. `flagsUpdated`: Sự kiện/manh mối quan trọng mới mở khóa.
7. `suggestedActions`: 3–4 gợi ý hành động tiếp theo (kèm ô tự gõ hành động bất kỳ).
8. `ending`: Kích hoạt màn hình **Kết thúc (Ending)** khi đạt điều kiện hoặc chỉ số sinh tồn về 0.

### Cơ chế tối ưu chi phí AI (Unit Economics Protection)
- **Model mặc định:** Gemini Flash / Flash-Lite (chi phí chỉ ~10–30 VNĐ/lượt → biên lợi nhuận gộp >80% ở gói 19k).
- **Rolling Summary (Tóm tắt cuốn chiếu):** Chỉ gửi **4 lượt hội thoại gần nhất** + **bản tóm tắt tự động** (cập nhật mỗi 6 lượt) + `stats` + `inventory` + `flags` → giữ số lượng token cố định kể cả khi chơi tới lượt thứ 100.
- **Trừ Xu an toàn (Atomic Deduction):** Trừ Xu trong database transaction **trước khi** trả kết quả; nếu AI API lỗi/timeout sau khi retry thì **tự động hoàn Xu** ngay lập tức.
- **Chế độ Dev/Demo fallback:** Cho phép bật `DEMO_MODE=true` ở môi trường local để test toàn bộ luồng UI/RPG/Thanh toán giả lập mà không tốn tiền API thật.

### Hệ thống hình ảnh minh họa kết hợp (Hybrid Story Illustrations)
- [x] **Ảnh bìa & Ảnh theo mốc truyện có sẵn (0 Xu):** Tạo sẵn bộ ảnh chất lượng cao cho cả 4 kịch bản mẫu để giao diện trông cao cấp ngay từ giây đầu tiên.
- [x] **Nút "Vẽ minh họa cảnh này (3 Xu)" (On-demand):** Đặt ngay dưới mỗi đoạn diễn biến; người chơi chủ động bấm khi muốn vẽ cảnh mình thích (không tự động vẽ để tránh đốt Xu của khách).
- [x] **Lưu trữ & Lightbox:** Ảnh AI đã vẽ được lưu lên Cloud Storage (Supabase Storage / Cloudflare R2) gắn liền với lượt chơi (không mất khi đổi máy/F5), hỗ trợ bấm phóng to toàn màn hình.

### Hệ thống nhập vai bắt buộc
- [x] **Hành động tự do + Gợi ý nhanh:** Ô nhập tự do + 3–4 nút bấm 1 chạm.
- [x] **Kho đồ (Inventory):** Hiển thị vật phẩm (tên, icon, mô tả, số lượng), bấm để **Dùng nhanh**.
- [x] **Hệ thống chỉ số (Stats):** Thanh tiến trình trực quan + huy hiệu nổi (`+ / -`) khi thay đổi.
- [x] **Nhật ký sự kiện (Journal) & Bộ sưu tập Kết thúc (Ending Collection):** Lưu vĩnh viễn theo tài khoản người dùng.

---

## 3. Tính Năng Tăng Trưởng Tự Nhiên (Viral Growth Cho TikTok / Reels / Threads)

- [x] **Nút "Tạo ảnh khoe khoảnh khắc" (Share Card Generator):**
  - Cho phép người chơi bấm vào bất kỳ lượt chơi ấn tượng hoặc màn hình Ending nào để xuất ảnh PNG đẹp (2 tỷ lệ: `9:16` cho TikTok/Story và `1:1` cho Facebook/Threads).
  - Bố cục thẻ: Ảnh minh họa cảnh + trích đoạn kịch tính + lựa chọn "bẻ lái" của người chơi + tên truyện + watermark `Biên Niên Ký AI`.
- [x] **Quản trị Kịch bản (Admin Panel bảo vệ bằng quyền Admin):**
  - Form đơn giản (kế thừa từ Creator Studio ở bản gốc) chỉ dành cho tài khoản Admin để bạn tự thêm truyện mới, sửa mốc cốt truyện, gắn ảnh bìa/ảnh mốc, xem thống kê doanh thu/lượt chơi mà không cần sửa code.

---

## 4. Trải Nghiệm Hình Ảnh & Giao Diện (UI/UX — Dark Editorial)

- **Phong cách chủ đạo:** **Sách tương tác tối màu (Dark Editorial)**
  - Nền than ấm `#0F0E0D` – `#181614`, điểm nhấn vàng hổ phách / đồng cổ `#D4A359` – `#E0B46A`.
  - Typography: Font **Serif có chân** chuẩn dấu tiếng Việt (*Lora* / *Newsreader*) cho văn bản truyện + Font **Sans-serif** (*Be Vietnam Pro* / *Inter*) cho UI, chỉ số, thanh ví Xu và nút bấm.
- **Trải nghiệm Nạp Xu mượt mà (Zero-Friction Top-up):**
  - Thanh Header luôn hiển thị **Số dư Xu** + nút **Nạp Xu** nổi bật.
  - Khi hết Xu đúng đoạn gay cấn: mở **Modal Nạp Xu** ngay tại chỗ (không chuyển trang làm đứt mạch đọc) → Chọn gói → Hiện mã **VietQR động** → Tự động đóng modal & cộng Xu sau 3–5 giây khi chuyển khoản thành công.
- **Bố cục Đọc nhập vai (Reader Mode):**
  - Cột trung tâm `max-width: 720px`, khung tranh `16:9` bo góc viền đồng mảnh + loading shimmer khi đang vẽ + Lightbox phóng to.
  - Sidebar (Desktop) / Drawer (Mobile): **Chỉ số**, **Kho đồ (bấm dùng nhanh)**, **Nhật ký**.
  - Responsive mượt trên Mobile (`375px`) — vì **>85% traffic từ TikTok/Reels sẽ mở trên điện thoại**.

---

## 5. Kiến Trúc Kỹ Thuật, Database & Bộ 4 Truyện Mẫu Chuẩn Gu VN

- **Tech Stack tối giản (dễ vận hành 1 mình, chi phí khởi đầu ~0đ):**
  - **Fullstack Web:** Next.js (App Router + TypeScript + Tailwind CSS) — deploy trên Vercel.
  - **Database, Auth & Storage:** Supabase (PostgreSQL + Google OAuth + Storage lưu ảnh AI).
  - **Thanh toán VietQR tự động:** PayOS hoặc SePay (Webhook xác thực chữ ký + xử lý idempotent).
- **Cấu trúc bảng Database cốt lõi (PostgreSQL / Supabase):**
  - `profiles`: `id`, `email`, `display_name`, `credits`, `last_checkin_at`, `role` (`user` | `admin`).
  - `scenarios`: `id`, `slug`, `title`, `genre`, `cover_image`, `art_style`, `config_json` (lore, stats, items, beats, endings), `is_published`.
  - `game_sessions`: `id`, `user_id`, `scenario_id`, `current_stats`, `inventory`, `flags`, `rolling_summary`, `status` (`playing` | `ended`), `ending_id`, `updated_at`.
  - `turns`: `id`, `session_id`, `turn_index`, `user_action`, `narrative`, `stat_changes`, `inventory_changes`, `suggested_actions`, `image_url`, `image_prompt`, `created_at`.
  - `transactions`: `id`, `user_id`, `order_code` (unique), `package_id`, `amount_vnd`, `credits_added`, `status` (`pending` | `paid` | `failed`), `provider_ref`, `created_at`.
  - `credit_logs`: `id`, `user_id`, `delta`, `reason` (`signup_bonus` | `daily_checkin` | `turn_text` | `turn_image` | `topup` | `refund`), `ref_id`, `created_at`.
- **Bộ 4 kịch bản mẫu tiếng Việt (tinh chỉnh theo tệp dễ viral TikTok & quen nạp xu nhất):**
  1. **Tu tiên / Xuyên không:** *Phế Vật Tông Môn — 7 Ngày Trước Đại Chiến* (Chỉ số: Sinh lực, Linh lực, Đạo tâm; Kho đồ: Ngọc giản cổ, Đan dược hồi linh, Kiếm gỗ đào).
  2. **Kinh dị tâm linh VN:** *Chuyến Xe Khách Cuối Đêm Qua Đèo Đá Trắng* (Chỉ số: Tỉnh táo, Nghi kỵ, Thời gian; Kho đồ: Bùa bình an, Đèn pin yếu pin, Điện thoại 12% pin).
  3. **Trinh thám bí ẩn:** *Biệt Thự Sương Mù Đêm Giao Thừa* (Chỉ số: Lý trí, Nghi vấn, Thời gian; Kho đồ: Kính lúp, Sổ tay, Chìa khóa tầng hầm).
  4. **Kiếm hiệp / Cung đấu:** *Huyết Lệnh Trấn Thanh Phong* (Chỉ số: Sinh lực, Nội lực, Danh vọng; Kho đồ: Thanh phong kiếm, Kim sang dược, Mật thư).

---

## 6. Lộ Trình Thực Thi Cho AI (Execution Phases)

1. **Phase 1 — Nền tảng Database, Auth & Tài nguyên Truyện mẫu:** Khởi tạo Next.js + Supabase schema (có RLS bảo mật), Google OAuth, bộ ảnh bìa + ảnh mốc cho 4 truyện mẫu, và `stateReducer` + `gmEngine` + `imageEngine` (hỗ trợ cả Gemini thật và `DEMO_MODE`).
2. **Phase 2 — Thư viện & Màn hình Đọc nhập vai (Mobile-first Dark Editorial):** Trang chủ lọc thể loại, luồng chơi thử 3 lượt không cần login → mời đăng nhập nhận 15 Xu, màn hình đọc có ảnh minh họa + nút vẽ AI (3 Xu) + Lightbox + Chỉ số + Kho đồ dùng nhanh + Nhật ký + Ending.
3. **Phase 3 — Hệ thống Ví Xu, VietQR tự động & Thẻ chia sẻ Viral:** API trừ/hoàn Xu atomic, Điểm danh hàng ngày, Modal Nạp Xu tạo mã VietQR (tích hợp PayOS/SePay + Webhook idempotent + chế độ giả lập webhook để test local), và tính năng xuất Share Card `9:16` / `1:1`.
4. **Phase 4 — Admin Form & Kiểm thử Nghiệm thu:** Trang Admin quản lý kịch bản (chỉ tài khoản `admin` truy cập được), chạy kiểm thử end-to-end toàn bộ luồng chơi & nạp tiền trên Desktop và Mobile.

---

## 7. Tiêu Chí Nghiệm Thu (Verification Harness)

AI **không được coi là hoàn thành** cho đến khi xác minh đạt đủ các tiêu chí sau:

- [ ] **Build sạch & Bảo mật khóa:** Không lỗi TypeScript/build/console; kiểm tra Network tab đảm bảo **không lộ AI API Key** xuống trình duyệt.
- [ ] **Luồng khách mới mượt mà:** Vào web bấm chơi ngay được 3 lượt miễn phí; đăng nhập Google 1 chạm nhận đúng 15 Xu và không mất tiến trình đang chơi dở.
- [ ] **Thư viện & Hình ảnh sắc nét:** Đủ 4 kịch bản mẫu với ảnh bìa & ảnh mở đầu tải chuẩn, lọc thể loại hoạt động tốt.
- [ ] **Vòng lặp AI GM + Tối ưu chi phí:** Chơi được hành động tự do & gợi ý nhanh; trừ đúng `1 Xu/lượt text`, `3 Xu/lượt vẽ ảnh AI`, `0 Xu/ảnh mốc có sẵn`; tự động hoàn Xu nếu API lỗi; Rolling Summary kích hoạt đúng khi phiên chơi dài.
- [ ] **Cơ chế RPG & Lưu bền vững:** Kho đồ bấm dùng được, chỉ số tăng/giảm có huy hiệu nổi, chỉ số sinh tồn về 0 kích hoạt Ending; F5 hoặc đổi thiết bị vẫn giữ nguyên lịch sử, ảnh đã vẽ, chỉ số và số dư Xu.
- [ ] **Thanh toán VietQR tự động & An toàn:** Tạo được mã VietQR theo gói nạp; khi bắn webhook thanh toán thành công, số dư Xu tự cập nhật trên UI trong vài giây; gửi trùng webhook cùng `order_code` **không bị cộng Xu 2 lần**.
- [ ] **Thẻ chia sẻ Viral (Share Card):** Xuất được ảnh PNG rõ nét (tỷ lệ `9:16`), không lỗi font tiếng Việt, sẵn sàng đăng TikTok/Story.
- [ ] **Dark Editorial & Mobile-First:** Hiển thị đẹp, không vỡ layout trên Mobile (`375px`) và Desktop (`1280px`), không có nút bấm giả (No Dead UI).
