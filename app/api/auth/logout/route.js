import { NextResponse } from 'next/server';
import { run } from '../../../../lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const token = request.cookies.get('sessionToken')?.value;
  if (token) await run('DELETE FROM sessions WHERE token = ?', [token]);
  const response = NextResponse.json({ success: true });
  response.cookies.set({ name: 'sessionToken', value: '', expires: new Date(0), path: '/' });
  return response;
}
