import { NextResponse } from 'next/server';
import { getAdminAuthStatus } from '@/lib/server/admin-auth';

export async function GET() {
  return NextResponse.json(getAdminAuthStatus(), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
