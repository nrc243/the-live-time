import { NextResponse } from 'next/server';
import {
  getAdminAccount,
  hashAdminPassword,
  saveAdminAccount,
  verifyPasswordResetToken,
} from '@/lib/admin-credentials';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = String(body?.token || '').trim();
    const newPassword = String(body?.newPassword || '').trim();

    if (!token || !newPassword) {
      return NextResponse.json({ error: 'Reset token and new password are required.' }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return NextResponse.json({ error: 'New password must be at least 8 characters.' }, { status: 400 });
    }

    const account = await getAdminAccount();
    const verified = verifyPasswordResetToken(token, account);
    if (!verified) {
      return NextResponse.json({ error: 'Invalid or expired reset token.' }, { status: 400 });
    }

    const saved = await saveAdminAccount({
      username: account.username,
      email: account.email,
      passwordHash: hashAdminPassword(newPassword),
    });

    if (!saved.ok) {
      return NextResponse.json(
        { error: saved.error || 'Could not save new password.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, message: 'Password reset complete. You can now sign in.' });
  } catch {
    return NextResponse.json({ error: 'Unable to reset password.' }, { status: 400 });
  }
}
