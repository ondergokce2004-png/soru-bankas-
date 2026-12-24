import { NextRequest, NextResponse } from 'next/server';
import { claimInitialAdminCredentials, issueAdminToken } from '@/lib/server/admin-auth';

export async function POST(req: NextRequest) {
  let body: { username?: unknown; password?: unknown };
  try {
    body = (await req.json()) as { username?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: 'Geçersiz istek gövdesi.' }, { status: 400 });
  }
  const username = typeof body.username === 'string' ? body.username : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const result = claimInitialAdminCredentials(username, password);
  if (!result.ok) return NextResponse.json(result, { status: 409 });
  const token = issueAdminToken(username.trim(), 'claimed');
  return NextResponse.json(
    { ok: true, token, username: username.trim(), role: 'super_admin', source: 'claimed' },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
