// Vercel Serverless Function: /api/chat
// Xử lý hội thoại AI, tìm kiếm web trực tiếp, tạo code/script chuẩn xác và trích xuất Artifact.

const DEFAULT_SYSTEM_IDENTITY = `
Bạn là Devly Ocmani — trợ lý AI độc lập, thông minh, chính xác và sáng tạo.
Quy tắc bắt buộc về danh tính:
- Luôn xưng là Devly Ocmani.
- KHÔNG BAO GIỜ nói rằng bạn là sản phẩm kết hợp từ các nền tảng AI khác hoặc nhắc tên các thương hiệu AI khác để mô tả bản thân.
Quy tắc về chất lượng:
- Trả lời bằng tiếng Việt tự nhiên, rõ ràng, đi thẳng vào trọng tâm (trừ khi người dùng yêu cầu ngôn ngữ khác).
- Khi viết code hoặc script (HTML, CSS, JS, Python, Luau/Roblox, Bash, SQL, v.v.): viết ĐẦY ĐỦ, CHẠY ĐƯỢC NGAY, không cắt bớt bằng "// ...". Đặt trong khối code markdown có ghi rõ ngôn ngữ.
- Khi có dữ liệu từ tìm kiếm web hoặc nội dung trang web người dùng gửi kèm, hãy dựa chặt vào dữ liệu đó và nêu nguồn rõ ràng.
`.trim();

function extractPrimaryArtifact(text) {
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let best = null;
  let m;
  while ((m = regex.exec(text)) !== null) {
    const lang = (m[1] || 'txt').toLowerCase();
    const code = m[2].trim();
    if (code.length < 40) continue;
    if (!best || code.length > best.code.length) {
      const extMap = { html: 'html', htm: 'html', javascript: 'js', js: 'js', python: 'py', py: 'py', css: 'css', lua: 'lua', luau: 'luau', bash: 'sh', sh: 'sh', json: 'json', sql: 'sql', typescript: 'ts', ts: 'ts' };
      const ext = extMap[lang] || lang || 'txt';
      best = {
        title: ext === 'html' ? 'devly_app.html' : `devly_script.${ext}`,
        code,
        lang: ext
      };
    }
  }
  return best;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ hỗ trợ POST' });
  }

  try {
    const {
      messages = [],
      systemPrompt = '',
      memories = [],
      bot = null,
      model = 'pro',
      tools = {},
      webContext = '',
      userApiKey = ''
    } = req.body || {};

    const apiKey = (userApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(400).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên Vercel hoặc trong phần Cài đặt.',
        code: 'MISSING_API_KEY'
      });
    }

    const baseModel = (process.env.AI_MODEL || 'gemini-2.5-flash').trim();
    const targetModel = model === 'thinker' || model === 'pro' ? baseModel : 'gemini-2.5-flash';

    const memBlock = Array.isArray(memories) && memories.length
      ? `\nGhi nhớ cá nhân về người dùng:\n- ${memories.map(x => String(x)).join('\n- ')}`
      : '';
    const botBlock = bot
      ? `\nVai trò chuyên sâu hiện tại: ${bot.name} (${bot.role}) — ${bot.desc}`
      : '';
    const webBlock = webContext
      ? `\nNội dung tham khảo trực tiếp từ trang web người dùng gửi:\n${webContext.slice(0, 7000)}`
      : '';
    const modeHints = [];
    if (tools.think) modeHints.push('Hãy suy luận thật kỹ, chia từng bước rõ ràng rồi mới kết luận.');
    if (tools.research) modeHints.push('Hãy trình bày dạng báo cáo nghiên cứu nhiều phần, có bảng so sánh rõ ràng.');
    if (tools.canvas || model === 'coder') modeHints.push('Nếu là giao diện web, hãy gói trọn trong MỘT file HTML hoàn chỉnh có CSS/JS inline để chạy xem trước trực tiếp.');

    const fullSystem = [
      DEFAULT_SYSTEM_IDENTITY,
      systemPrompt ? `\nChỉ dẫn bổ sung của người dùng:\n${systemPrompt}` : '',
      botBlock,
      memBlock,
      modeHints.length ? `\nYêu cầu chế độ:\n- ${modeHints.join('\n- ')}` : '',
      webBlock
    ].filter(Boolean).join('\n');

    const contents = messages
      .filter(m => m && m.content && String(m.content).trim())
      .slice(-14)
      .map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: String(m.content) }]
      }));

    if (contents.length === 0) {
      return res.status(400).json({ error: 'Nội dung tin nhắn trống' });
    }

    const payload = {
      systemInstruction: { parts: [{ text: fullSystem }] },
      contents,
      generationConfig: {
        temperature: model === 'coder' ? 0.35 : 0.7,
        maxOutputTokens: 4096
      }
    };

    // Bật tìm kiếm web trực tiếp khi người dùng bật Tìm kiếm / Nghiên cứu hoặc hỏi thông tin mới
    if (tools.search || tools.research) {
      payload.tools = [{ google_search: {} }];
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data?.error?.message || `Lỗi kết nối API (${upstream.status})`
      });
    }

    const candidate = data?.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    const text = parts.map(p => p.text || '').join('\n').trim();
    if (!text) {
      return res.status(502).json({ error: 'Không nhận được nội dung phản hồi hợp lệ.' });
    }

    // Trích xuất nguồn web nếu có grounding metadata
    const chunks = candidate?.groundingMetadata?.groundingChunks || [];
    const sources = [];
    const seen = new Set();
    for (const ch of chunks) {
      const uri = ch?.web?.uri;
      const title = ch?.web?.title || uri;
      if (uri && !seen.has(uri)) {
        seen.add(uri);
        sources.push({ title, url: uri });
      }
    }

    const artifact = extractPrimaryArtifact(text);

    return res.status(200).json({
      text,
      sources: sources.slice(0, 6),
      thinking: tools.think || model === 'thinker'
        ? `Đã phân tích ngữ cảnh cuộc trò chuyện${sources.length ? `, đối chiếu ${sources.length} nguồn web trực tiếp` : ''} và tổng hợp phản hồi.`
        : null,
      artifact
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Lỗi máy chủ nội bộ' });
  }
}
