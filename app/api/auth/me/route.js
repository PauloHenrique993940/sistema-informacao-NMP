import { NextResponse } from 'next/server';
import { authenticate } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export async function GET(request) {
  const user = await authenticate(request);
  return NextResponse.json({ user: user || null });
}
