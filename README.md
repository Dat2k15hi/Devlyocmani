# Devly Ocmani — Triển khai lên GitHub & Vercel

Bộ mã nguồn đầy đủ gồm giao diện web và API backend không máy chủ (Serverless Functions) sẵn sàng đưa lên GitHub và triển khai trực tiếp lên Vercel.

## Tính năng chính
- **Tạo code, script & ứng dụng web chuẩn xác** (`/api/chat`): tự động trích xuất đoạn mã dài sang khung **Artifact** để xem trước HTML trực tiếp hoặc tải file về.
- **Tạo hình ảnh AI thật** (`/api/image`): tạo ảnh độ phân giải cao từ mô tả tiếng Việt hoặc tiếng Anh.
- **Tìm kiếm web & đọc trang web** (`/api/fetch-url` + chế độ **Tìm kiếm / Nghiên cứu**): tự động đọc nội dung khi bạn dán đường link `https://...` vào khung chat và đính kèm nguồn tham khảo.
- **Quản lý lịch sử, Bộ nhớ cá nhân, Chuyên gia AI, Thư viện tệp & ảnh**, 3 bảng màu (**Tối Obsidian**, **Sáng Ấm**, **Tím Đêm Aurora**), giọng nói **Live** và đăng nhập Google.

## Cấu trúc thư mục
```
devly-ocmani/
├── api/
│   ├── chat.js         # API hội thoại, tìm kiếm web & tạo code/script
│   ├── image.js        # API tạo ảnh AI thật
│   └── fetch-url.js    # API đọc nội dung trang web từ URL người dùng gửi
├── public/
│   └── index.html      # Giao diện web Devly Ocmani
├── package.json
├── vercel.json
├── .env.example
└── .gitignore
```

## Cách đưa lên GitHub & Vercel (chỉ 3 bước)

### Bước 1: Tạo repository trên GitHub
1. Đăng nhập GitHub và bấm **New repository** (ví dụ đặt tên `devly-ocmani`).
2. Giải nén file zip này và tải toàn bộ các file/thư mục bên trong lên repo (hoặc đẩy bằng Git):
   ```bash
   git init
   git add .
   git commit -m "Deploy Devly Ocmani"
   git branch -M main
   git remote add origin https://github.com/TEN_CUA_BAN/devly-ocmani.git
   git push -u origin main
   ```

### Bước 2: Kết nối với Vercel
1. Vào [vercel.com](https://vercel.com), đăng nhập bằng GitHub.
2. Bấm **Add New... → Project** → chọn repo `devly-ocmani`.

### Bước 3: Thêm biến môi trường & Deploy
Trong mục **Environment Variables** trên Vercel, thêm:
- `GEMINI_API_KEY`: Khóa API của bạn (lấy miễn phí tại Google AI Studio — bắt buộc để AI trả lời thông minh, tìm kiếm web và tạo code/script chuẩn).
- `AI_MODEL`: (tùy chọn) mặc định `gemini-2.5-flash`.
- `GOOGLE_CLIENT_ID`: (tùy chọn) nếu muốn gắn đăng nhập Google OAuth thật.

Sau đó bấm **Deploy**. Chờ khoảng 30 giây là bạn có đường link web **Devly Ocmani** hoạt động online 24/7!

## Lưu ý bảo mật
- Không bao giờ đưa file `.env` chứa khóa API thật lên GitHub công khai.
- Khóa API chỉ đặt trong **Environment Variables** của Vercel để trình duyệt người dùng không nhìn thấy.
