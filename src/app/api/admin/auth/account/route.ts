import { NextResponse } from 'next/server';
import { hasValidAdminSessionCookie } from '@/lib/admin-auth';
import {
  getAdminAccount,
  hashAdminPassword,
  saveAdminAccount,
  verifyPasswordAgainstHash,
} from '@/lib/admin-credentials';

export async function GET() {
  if (!(await hasValidAdminSessionCookie())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const account = await getAdminAccount();
  return NextResponse.json({
    username: account.username,
    email: account.email,
    updatedAt: account.updatedAt,
  });
}

export async function PATCH(request: Request) {
  if (!(await hasValidAdminSessionCookie())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const currentPassword = String(body?.currentPassword || '').trim();
    const nextUsername = String(body?.username || '').trim();
    const nextEmail = String(body?.email || '').trim().toLowerCase();
    const newPassword = String(body?.newPassword || '').trim();

    if (!currentPassword) {
      return NextResponse.json({ error: 'Current password is required to save account changes.' }, { status: 400 });
    }

    const account = await getAdminAccount();
    if (!verifyPasswordAgainstHash(currentPassword, account.passwordHash)) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 });
    }

    if (!nextUsername || nextUsername.length < 3) {
      return NextResponse.json({ error: 'Username must be at least 3 characters.' }, { status: 400 });
    }

    if (newPassword && newPassword.length < 8) {
      return NextResponse.json({ error: 'New password must be at least 8 characters.' }, { status: 400 });
    }

    const updatedHash = newPassword ? hashAdminPassword(newPassword) : account.passwordHash;
    const saved = await saveAdminAccount({
      username: nextUsername,
      email: nextEmail || account.email,
      passwordHash: updatedHash,
    });

    if (!saved.ok) {
      return NextResponse.json(
        { error: saved.error || 'Failed to persist updated admin credentials.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      username: saved.account.username,
      email: saved.account.email,
      updatedAt: saved.account.updatedAt,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid account update request.' }, { status: 400 });
  }
}
