// Vercel Serverless Function: /api/fetch-url
// Đọc nội dung văn bản từ các trang web công khai người dùng gửi kèm trong chat.

function isBlockedHost(hostname) {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '::1' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
  return false;
}

function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<\/(p|div|li|h1|h2|h3|h4|br|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ hỗ trợ POST' });
  }

  try {
    const { url = '' } = req.body || {};
    let parsed;
    try {
      parsed = new URL(String(url).trim());
    } catch {
      return res.status(400).json({ error: 'URL không hợp lệ' });
    }

    if (!['http:', 'https:'].includes(parsed.protocol) || isBlockedHost(parsed.hostname)) {
      return res.status(400).json({ error: 'Không được phép truy cập địa chỉ này' });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const resp = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; DevlyOcmaniBot/1.0)'
      }
    });
    clearTimeout(timer);

    if (!resp.ok) {
      return res.status(502).json({ error: `Trang web trả về mã ${resp.status}` });
    }

    const raw = await resp.text();
    const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : parsed.hostname;
    const content = htmlToText(raw).slice(0, 6000);

    return res.status(200).json({
      url: parsed.toString(),
      title,
      content
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Không thể đọc trang web' });
  }
}
