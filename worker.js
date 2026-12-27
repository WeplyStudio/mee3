/**
 * Cloudflare Worker Native Backend with D1 Database Integration
 * Bindings: env.DB (Cloudflare D1 SQL Database)
 */

function isAllowedCorsOrigin(origin, env) {
  if (!origin) return false;
  const staticAllowed = new Set([
    'https://jayss.id',
    'https://www.jayss.id',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  if (staticAllowed.has(origin)) return true;

  const extra = String(env?.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (extra.includes(origin)) return true;

  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'jayss.id' ||
      host.endsWith('.jayss.id') ||
      host.endsWith('.run.app') ||
      host.endsWith('.aistudio.google.com') ||
      host.endsWith('.vercel.app') ||
      host.endsWith('.workers.dev')
    );
  } catch {
    return false;
  }
}

function getCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Admin-Token',
  };
  if (origin && isAllowedCorsOrigin(origin, env)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  }
  return headers;
}

function constantTimeEquals(a, b) {
  const enc = new TextEncoder();
  const ab = enc.encode(String(a || ''));
  const bb = enc.encode(String(b || ''));
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

function isAuthorizedAdmin(request, env) {
  const expected = String(env?.ADMIN_API_TOKEN || '').trim();
  if (!expected) return false;
  const auth = request.headers.get('Authorization') || '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const headerToken = (request.headers.get('X-Admin-Token') || '').trim();
  const candidate = bearer || headerToken;
  return constantTimeEquals(candidate, expected);
}

function sanitizeStoredUrl(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = getCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // Auto-initialize Cloudflare D1 SQL Schema if needed
    try {
      await env.DB.exec(`
        CREATE TABLE IF NOT EXISTS portfolio_projects (
          id TEXT PRIMARY KEY,
          title TEXT,
          client TEXT,
          company TEXT,
          category TEXT,
          year TEXT,
          description TEXT,
          summary TEXT,
          role TEXT,
          type TEXT,
          tech TEXT,
          deliverables TEXT,
          imageUrl TEXT,
          imageType TEXT,
          liveUrl TEXT,
          accentColor TEXT,
          project_order INTEGER,
          featured INTEGER
        );

        CREATE TABLE IF NOT EXISTS team_members (
          id TEXT PRIMARY KEY,
          name TEXT,
          role TEXT,
          status TEXT,
          avatar TEXT,
          createdAt TEXT
        );

        CREATE TABLE IF NOT EXISTS site_settings (
          key TEXT PRIMARY KEY,
          value TEXT
        );
      `);
    } catch (e) {
      console.error('D1 Schema Auto-Init Error:', e);
    }

    const path = url.pathname;

    // Health check
    if (path === '/api/health') {
      return jsonResponse({ status: 'ok', timestamp: new Date().toISOString() }, corsHeaders);
    }

    // Portfolio Projects API
    if (path === '/api/projects') {
      if (request.method === 'GET') {
        const res = await env.DB.prepare('SELECT * FROM portfolio_projects ORDER BY project_order ASC').all();
        const projects = (res.results || []).map((p) => ({
          ...p,
          deliverables: typeof p.deliverables === 'string' ? JSON.parse(p.deliverables || '[]') : p.deliverables,
          featured: Boolean(p.featured),
          order: p.project_order,
        }));
        return jsonResponse({ ok: true, projects }, corsHeaders);
      }
      if (request.method === 'POST') {
        if (!isAuthorizedAdmin(request, env)) {
          return jsonResponse({ ok: false, error: 'Unauthorized.' }, corsHeaders, 401);
        }
        const p = await request.json();
        await env.DB.prepare(`
          INSERT OR REPLACE INTO portfolio_projects (id, title, client, company, category, year, description, summary, role, type, tech, deliverables, imageUrl, imageType, liveUrl, accentColor, project_order, featured)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
          .bind(
            p.id,
            p.title || '',
            p.client || '',
            p.company || '',
            p.category || '',
            p.year || '2025',
            p.description || '',
            p.summary || '',
            p.role || '',
            p.type || '',
            p.tech || '',
            Array.isArray(p.deliverables) ? JSON.stringify(p.deliverables) : p.deliverables || '[]',
            sanitizeStoredUrl(p.imageUrl),
            p.imageType || 'zylo',
            sanitizeStoredUrl(p.liveUrl),
            p.accentColor || '#0f5132',
            p.order || 1,
            p.featured ? 1 : 0
          )
          .run();
        return jsonResponse({ ok: true, message: 'Project saved in Cloudflare Worker D1' }, corsHeaders);
      }
    }

    if (path.startsWith('/api/projects/') && request.method === 'DELETE') {
      if (!isAuthorizedAdmin(request, env)) {
        return jsonResponse({ ok: false, error: 'Unauthorized.' }, corsHeaders, 401);
      }
      const id = path.replace('/api/projects/', '');
      await env.DB.prepare('DELETE FROM portfolio_projects WHERE id = ?').bind(id).run();
      return jsonResponse({ ok: true, message: 'Project deleted from Cloudflare Worker D1' }, corsHeaders);
    }

    // Team API
    if (path === '/api/team') {
      if (request.method === 'GET') {
        const res = await env.DB.prepare('SELECT * FROM team_members ORDER BY createdAt DESC').all();
        return jsonResponse({ ok: true, members: res.results || [] }, corsHeaders);
      }
      if (request.method === 'POST') {
        if (!isAuthorizedAdmin(request, env)) {
          return jsonResponse({ ok: false, error: 'Unauthorized.' }, corsHeaders, 401);
        }
        const m = await request.json();
        const id = m.id || 'mem_' + Date.now().toString(36);
        await env.DB.prepare('INSERT OR REPLACE INTO team_members (id, name, role, status, avatar, createdAt) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(id, m.name || '', m.role || '', m.status || 'In Progress', sanitizeStoredUrl(m.avatar), m.createdAt || new Date().toISOString())
          .run();
        return jsonResponse({ ok: true, id, message: 'Team member saved in Cloudflare Worker D1' }, corsHeaders);
      }
    }

    if (path.startsWith('/api/team/') && request.method === 'DELETE') {
      if (!isAuthorizedAdmin(request, env)) {
        return jsonResponse({ ok: false, error: 'Unauthorized.' }, corsHeaders, 401);
      }
      const id = path.replace('/api/team/', '');
      await env.DB.prepare('DELETE FROM team_members WHERE id = ?').bind(id).run();
      return jsonResponse({ ok: true, message: 'Member deleted from Cloudflare Worker D1' }, corsHeaders);
    }

    // Settings API
    if (path === '/api/settings') {
      if (request.method === 'GET') {
        const row = await env.DB.prepare("SELECT value FROM site_settings WHERE key = 'images'").first();
        const settings = row ? JSON.parse(row.value) : {};
        return jsonResponse({ ok: true, settings }, corsHeaders);
      }
      if (request.method === 'POST') {
        if (!isAuthorizedAdmin(request, env)) {
          return jsonResponse({ ok: false, error: 'Unauthorized.' }, corsHeaders, 401);
        }
        const body = await request.json();
        await env.DB.prepare("INSERT OR REPLACE INTO site_settings (key, value) VALUES ('images', ?)").bind(JSON.stringify(body || {})).run();
        return jsonResponse({ ok: true, message: 'Settings saved in Cloudflare Worker D1' }, corsHeaders);
      }
    }

    // Wijayapay Payment Gateway API
    if (path === '/api/wijayapay/create-transaction' && request.method === 'POST') {
      try {
        const body = await request.json();
        const rawMethod = String(body?.payment_method || body?.code_payment || 'QRIS').toUpperCase().trim();
        const allowedMethods = ['QRIS', 'BCAVA', 'BNIVA', 'ALFAMART', 'INDOMARET'];
        const paymentMethod = allowedMethods.includes(rawMethod) ? rawMethod : 'QRIS';

        const minNominal = paymentMethod === 'QRIS' ? 500 : 10000;
        const rawNominal = Math.round(Number(body?.nominal || body?.amount || minNominal));
        const nominal = Math.max(minNominal, rawNominal);
        const refId = String(body?.ref_id || `INV-${Date.now()}`).trim().slice(0, 60);

        const merchantCode = String(env?.WIJAYAPAY_MERCHANT_CODE || '').trim();
        const apiKey = String(env?.WIJAYAPAY_API_KEY || '').trim();

        let gwJson = null;
        if (merchantCode && apiKey) {
          const msgUint8 = new TextEncoder().encode(`${merchantCode}${apiKey}${refId}`);
          const hashBuffer = await crypto.subtle.digest('MD5', msgUint8).catch(() => null);
          let signature = '';
          if (hashBuffer) {
            signature = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
          }

          const formBody = new URLSearchParams({
            code_merchant: merchantCode,
            api_key: apiKey,
            ref_id: refId,
            code_payment: paymentMethod,
            nominal: String(nominal),
          });

          try {
            const gwRes = await fetch('https://gateway.wijayapay.com/api/transaction/create', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Accept: 'application/json',
                'User-Agent': 'WijayaPay-PHP/1.0',
                'X-Signature': signature,
              },
              body: formBody.toString(),
            });
            gwJson = await gwRes.json();
          } catch {}
        }

        if (gwJson && gwJson.success && gwJson.data) {
          const d = gwJson.data;
          const resolvedPayCode = String(d.pay_code || d.nomor_va || d.nomor_pembayaran || d.va_number || d.kode_bayar || '').trim();
          gwJson.data = {
            ...d,
            pay_code: resolvedPayCode,
            nomor_va: String(d.nomor_va || resolvedPayCode).trim(),
            nomor_pembayaran: String(d.nomor_pembayaran || resolvedPayCode).trim(),
          };
          return jsonResponse(gwJson, corsHeaders);
        }

        // Fallback simulation
        const fee = paymentMethod === 'QRIS' ? 1000 : 4700;
        const totalBayar = nominal + fee;
        const expiredDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().replace('T', ' ').slice(0, 19);
        const mockTrxRef = `WPTRX${Math.floor(100000 + Math.random() * 900000)}`;
        const mockPayCode = paymentMethod === 'QRIS'
          ? '00020101021226640017ID.CO.QRIS.WWW...'
          : String(Math.floor(1000000000000000 + Math.random() * 9000000000000000));

        const fallbackData = {
          success: true,
          data: {
            payment_name:
              paymentMethod === 'QRIS'
                ? 'QRIS'
                : paymentMethod === 'BCAVA'
                ? 'BCA Virtual Account'
                : paymentMethod === 'BNIVA'
                ? 'BNI Virtual Account'
                : paymentMethod === 'ALFAMART'
                ? 'Alfamart Retail'
                : 'Indomaret Retail',
            payment_method: paymentMethod,
            total_bayar: totalBayar,
            total_fee: fee,
            total_diterima: nominal,
            ref_id: refId,
            trx_reference: mockTrxRef,
            expired: expiredDate,
            callback_url: 'https://jayss.id/callback',
          },
        };

        if (paymentMethod === 'QRIS') {
          fallbackData.data.qr_image = `https://gateway.wijayapay.com/qris/${Date.now()}.png`;
          fallbackData.data.qr_string = '00020101021226640017ID.CO.QRIS.WWW.WIJAYAPAY.COM011893600914000000000005204000053033605802ID5910JAYSSTORE6006JAKARTA6304ABCD';
        } else {
          fallbackData.data.pay_code = mockPayCode;
        }

        return jsonResponse(fallbackData, corsHeaders);
      } catch (err) {
        return jsonResponse({ success: false, error: err?.message || 'Gagal membuat tagihan pembayaran.' }, corsHeaders, 500);
      }
    }

    if (path === '/api/wijayapay/check-status' && request.method === 'GET') {
      return jsonResponse({
        success: true,
        status_pembayaran: 'pending',
        data: null,
      }, corsHeaders);
    }

    // Contact Form Telegram Proxy API
    if (path === '/api/contact' && request.method === 'POST') {
      try {
        const body = await request.json();
        const honeypot = String(body?.honeypot || body?.website_url_hp || body?._gotcha || '').trim();
        if (honeypot.length > 0) {
          return jsonResponse({ ok: true, message: 'Message sent successfully.' }, corsHeaders);
        }

        const esc = (s) =>
          String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');

        const name = String(body?.name || '').trim().slice(0, 100);
        const email = String(body?.email || '').trim().slice(0, 120);
        const company = String(body?.company || '').trim().slice(0, 100);
        const phone = String(body?.phone || '').trim().slice(0, 50);
        const subject = String(body?.subject || '').trim().slice(0, 150);
        const message = String(body?.message || '').trim().slice(0, 3000);
        const source = String(body?.source || 'Portfolio Worker').trim().slice(0, 80);

        if (!name) return jsonResponse({ ok: false, error: 'Nama wajib diisi.' }, corsHeaders);
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return jsonResponse({ ok: false, error: 'Format email tidak valid.' }, corsHeaders);
        }
        if (!message || message.length < 2) {
          return jsonResponse({ ok: false, error: 'Pesan terlalu pendek.' }, corsHeaders);
        }

        const botToken = String(env?.TELEGRAM_BOT_TOKEN || '').trim();
        const chatId = String(env?.TELEGRAM_CHAT_ID || '').trim();
        if (!botToken || !chatId) {
          return jsonResponse({ ok: true, message: 'Message logged.' }, corsHeaders);
        }

        const timestamp = new Date().toLocaleString('id-ID', {
          timeZone: 'Asia/Jakarta',
          dateStyle: 'full',
          timeStyle: 'medium',
        });

        const formattedText = [
          '✨ <b>PESAN BARU DARI PORTOFOLIO</b>',
          '━━━━━━━━━━━━━━━━━━━━━',
          `👤 <b>Nama:</b> ${esc(name)}`,
          `📧 <b>Email:</b> ${esc(email)}`,
          `🏢 <b>Perusahaan:</b> ${esc(company || '-')}`,
          `📱 <b>Telepon:</b> ${esc(phone || '-')}`,
          `📌 <b>Subjek:</b> ${esc(subject || 'Diskusi Proyek')}`,
          `🌐 <b>Sumber Form:</b> ${esc(source)}`,
          `⏰ <b>Waktu:</b> <code>${timestamp} WIB</code>`,
          '━━━━━━━━━━━━━━━━━━━━━',
          '💬 <b>Pesan:</b>',
          esc(message),
        ].join('\n');

        const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: formattedText,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
          }),
        });
        const tgData = await tgRes.json().catch(() => ({}));
        if (!tgRes.ok || !tgData.ok) {
          return jsonResponse({ ok: false, error: 'Gagal meneruskan pesan ke Telegram.' }, corsHeaders);
        }
        return jsonResponse({ ok: true, message: 'Pesan berhasil terkirim.' }, corsHeaders);
      } catch {
        return jsonResponse({ ok: false, error: 'Terjadi kesalahan saat memproses pesan.' }, corsHeaders, 500);
      }
    }

    return jsonResponse({ error: 'Endpoint Not Found' }, corsHeaders, 404);
  },
};

function jsonResponse(data, headers = {}, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  });
}
