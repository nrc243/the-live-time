import { NextResponse } from 'next/server';
import { createPasswordResetToken, getAdminAccount } from '@/lib/admin-credentials';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const identifier = String(body?.identifier || '').trim().toLowerCase();
    const account = await getAdminAccount();

    const matches =
      !identifier ||
      identifier === account.username.toLowerCase() ||
      identifier === account.email.toLowerCase();

    if (!matches) {
      // Return generic success so account enumeration is not exposed
      return NextResponse.json({
        ok: true,
        message: 'If the account exists, a reset token has been generated.',
      });
    }

    const resetToken = createPasswordResetToken(account);
    const webhookUrl = (process.env.ADMIN_RESET_WEBHOOK_URL || '').trim();
    let delivered = false;

    if (webhookUrl) {
      try {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: account.email,
            username: account.username,
            resetToken,
            expiresInMinutes: 15,
          }),
        });
        delivered = res.ok;
      } catch {
        delivered = false;
      }
    }

    return NextResponse.json({
      ok: true,
      delivered,
      message: delivered
        ? `Reset token dispatched to ${account.email} (valid for 15 minutes).`
        : 'No email webhook configured yet. Use the token below within 15 minutes to set a new password.',
      resetToken,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to process forgot-password request.' }, { status: 400 });
  }
}
