import { NextResponse } from 'next/server';
import { readSessionToken } from '../../../../lib/auth';
import { run } from '../../../../lib/db';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export async function POST(request) {
  const token = readSessionToken(request);
  if (token) await run('DELETE FROM sessions WHERE token = ?', [token]);
  const response = NextResponse.json({ success: true });
  response.cookies.set({ name: 'sessionToken', value: '', expires: new Date(0), path: '/' });
  return response;
}
