import { NextRequest, NextResponse } from 'next/server';
import { extractBearerToken, verifyAdminToken } from '@/lib/server/admin-auth';

export async function GET(req: NextRequest) {
  const token = extractBearerToken(req);
  if (!token) return NextResponse.json({ authenticated: false }, { status: 401 });
  const payload = verifyAdminToken(token);
  if (!payload) return NextResponse.json({ authenticated: false }, { status: 401 });
  return NextResponse.json(
    { authenticated: true, username: payload.sub, role: payload.role, source: payload.source, exp: payload.exp },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
