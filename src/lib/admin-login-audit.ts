export interface AdminLoginLogEntry {
  id: string;
  identifier: string;
  success: boolean;
  reason: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

function getSupabaseRestConfig(): { url: string; key: string } | null {
  const rawUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!rawUrl || !key) return null;
  const url = rawUrl.replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
  return { url, key };
}

export async function sendAdminLoginAlert(entry: {
  identifier: string;
  success: boolean;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  // By default alert on failed login attempts; set ADMIN_ALERT_ON_SUCCESS=true to also alert on logins
  const alertOnSuccess = (process.env.ADMIN_ALERT_ON_SUCCESS || '').trim().toLowerCase() === 'true';
  if (entry.success && !alertOnSuccess) return;

  const toEmail = (
    process.env.ADMIN_ALERT_EMAIL ||
    process.env.ADMIN_EMAIL ||
    ''
  ).trim();
  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromEmail = (
    process.env.ALERT_FROM_EMAIL ||
    'The Live Time Alerts <alerts@thelivetime.com>'
  ).trim();
  const webhookUrl = (process.env.ADMIN_RESET_WEBHOOK_URL || '').trim();

  const timestamp = new Date().toISOString();
  const statusLabel = entry.success ? 'SUCCESSFUL ADMIN LOGIN' : 'FAILED ADMIN LOGIN ATTEMPT';
  const subject = `[${entry.success ? 'INFO' : 'ALERT'}] ${statusLabel} — ${entry.identifier || '(unknown)'}`;
  const textBody = [
    statusLabel,
    `Identifier: ${entry.identifier || '(empty)'}`,
    `Reason: ${entry.reason || '-'}`,
    `IP Address: ${entry.ipAddress || '-'}`,
    `User Agent: ${entry.userAgent || '-'}`,
    `Timestamp: ${timestamp}`,
  ].join('\n');

  const tasks: Promise<unknown>[] = [];

  if (resendApiKey && toEmail) {
    tasks.push(
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          subject,
          text: textBody,
        }),
      }).catch(() => {})
    );
  }

  if (webhookUrl) {
    tasks.push(
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: entry.success ? 'admin_login_success' : 'admin_login_failed',
          identifier: entry.identifier,
          success: entry.success,
          reason: entry.reason || null,
          ipAddress: entry.ipAddress || null,
          userAgent: entry.userAgent || null,
          to: toEmail || undefined,
          timestamp,
        }),
      }).catch(() => {})
    );
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

export async function recordAdminLoginAttempt(entry: {
  identifier: string;
  success: boolean;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  const cfg = getSupabaseRestConfig();
  if (!cfg) return;

  try {
    await fetch(`${cfg.url}/rest/v1/admin_login_logs`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify([
        {
          identifier: (entry.identifier || '(empty)').slice(0, 160),
          success: Boolean(entry.success),
          reason: entry.reason ? entry.reason.slice(0, 240) : null,
          ip_address: entry.ipAddress ? entry.ipAddress.slice(0, 80) : null,
          user_agent: entry.userAgent ? entry.userAgent.slice(0, 300) : null,
        },
      ]),
      cache: 'no-store',
    });
  } catch {
    // Non-blocking audit log
  }
}

export async function getRecentAdminLoginLogs(limit = 50): Promise<{
  logs: AdminLoginLogEntry[];
  error?: string;
}> {
  const cfg = getSupabaseRestConfig();
  if (!cfg) {
    return { logs: [], error: 'Supabase service role credentials are not configured.' };
  }

  try {
    const safeLimit = Math.min(Math.max(1, limit), 200);
    const res = await fetch(
      `${cfg.url}/rest/v1/admin_login_logs?select=id,identifier,success,reason,ip_address,user_agent,created_at&order=created_at.desc&limit=${safeLimit}`,
      {
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      }
    );

    if (!res.ok) {
      const text = await res.text();
      return {
        logs: [],
        error: `Could not read admin_login_logs (${res.status}): ${text.slice(0, 180)}`,
      };
    }

    const rows = (await res.json()) as AdminLoginLogEntry[];
    return { logs: Array.isArray(rows) ? rows : [] };
  } catch (err) {
    return {
      logs: [],
      error: err instanceof Error ? err.message : 'Failed to fetch login logs.',
    };
  }
}
