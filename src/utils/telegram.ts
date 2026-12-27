/**
 * Server-Side Proxy Telegram Notification Service
 * Dispatches exclusively via server-side proxies (/api/contact or Cloudflare Worker)
 * so bot tokens and chat IDs remain strictly on the server.
 */

const CF_WORKER_URL = 'https://hello-world-sparkling-meadow-630c.matchboxdevelopment.workers.dev';

export interface ContactMessagePayload {
  name: string;
  email: string;
  message: string;
  company?: string;
  phone?: string;
  subject?: string;
  source?: string;
  honeypot?: string;
  formLoadTime?: number;
}

export interface SendNotificationResult {
  success: boolean;
  error?: string;
}

/**
 * Dispatches contact message through backend proxy endpoints
 */
export async function sendTelegramNotification(
  payload: ContactMessagePayload
): Promise<SendNotificationResult> {
  // If honeypot is filled, silent drop
  if (payload.honeypot && payload.honeypot.trim().length > 0) {
    return { success: true };
  }

  const contactUrls = [
    '/api/contact',
    `${CF_WORKER_URL}/api/contact`,
  ];

  let lastServerError: string | undefined;

  for (const url of contactUrls) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          name: payload.name,
          email: payload.email,
          message: payload.message,
          company: payload.company,
          phone: payload.phone,
          subject: payload.subject,
          source: payload.source || 'Portfolio Website',
          honeypot: payload.honeypot || '',
          formLoadTime: payload.formLoadTime || Date.now(),
        }),
      });

      clearTimeout(timeoutId);

      // Skip missing route (e.g. legacy Worker without /api/contact) without overwriting a real error
      if (response.status === 404 || response.status === 405) {
        continue;
      }

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        if (data && data.ok) {
          return { success: true };
        }
        if (data && typeof data.error === 'string' && data.error.trim()) {
          const msg = data.error.trim();
          if (msg.toLowerCase() !== 'endpoint not found') {
            lastServerError = msg;
            // For primary /api/contact 2xx/4xx validation or Telegram responses, return directly
            if (response.status < 500 && url === '/api/contact') {
              return { success: false, error: msg };
            }
          }
        }
      }
    } catch {
      // Try next proxy endpoint in list
    }
  }

  return {
    success: false,
    error: lastServerError || 'Gagal mengirim pesan melalui server. Silakan coba kembali.',
  };
}
