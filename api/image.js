// Vercel Serverless Function: /api/image
// Tạo hình ảnh AI thật chất lượng cao từ mô tả tiếng Việt hoặc tiếng Anh.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ hỗ trợ POST' });
  }

  try {
    const { prompt = '' } = req.body || {};
    const clean = String(prompt).trim();
    if (!clean) {
      return res.status(400).json({ error: 'Thiếu mô tả hình ảnh' });
    }

    // Dùng dịch vụ tạo ảnh Flux công khai chất lượng cao (không bắt buộc API key trả phí)
    const seed = Math.floor(Math.random() * 1000000);
    const enhanced = `${clean}, ultra detailed, clean composition, cinematic lighting, high quality`;
    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhanced)}?width=1024&height=640&seed=${seed}&nologo=true&model=flux`;

    return res.status(200).json({
      imageUrl,
      prompt: clean
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Không thể tạo ảnh' });
  }
}
