import { NextRequest, NextResponse } from 'next/server';
import { issueAdminToken, verifyAdminCredentials } from '@/lib/server/admin-auth';

export async function POST(req: NextRequest) {
  let body: { username?: unknown; password?: unknown };
  try {
    body = (await req.json()) as { username?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: 'Geçersiz istek gövdesi.' }, { status: 400 });
  }
  const username = typeof body.username === 'string' ? body.username : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const result = verifyAdminCredentials(username, password);
  if (!result.valid || !result.username || !result.source) {
    return NextResponse.json({ ok: false, error: 'Kullanıcı adı veya şifre hatalı.' }, { status: 401 });
  }
  const token = issueAdminToken(result.username, result.source);
  return NextResponse.json(
    { ok: true, token, username: result.username, role: 'super_admin', source: result.source },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
