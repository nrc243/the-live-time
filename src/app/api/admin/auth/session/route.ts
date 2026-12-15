import { NextResponse } from 'next/server';
import { hasValidAdminSessionCookie } from '@/lib/admin-auth';

export async function GET() {
  const authenticated = await hasValidAdminSessionCookie();
  return NextResponse.json({ authenticated });
}
