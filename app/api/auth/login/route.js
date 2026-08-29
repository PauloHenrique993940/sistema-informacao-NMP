import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { get, run } from '../../../../lib/db';
import { hashPassword, sessionCookie } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const { username, password } = await request.json();
  const user = await get('SELECT * FROM users WHERE username = ?', [String(username || '').trim()]);
  const valid = user && crypto.timingSafeEqual(Buffer.from(user.password_hash, 'hex'), Buffer.from(hashPassword(password || ''), 'hex'));
  if (!valid) return NextResponse.json({ error: 'Usuário ou senha inválidos.' }, { status: 401 });
  const token = crypto.randomBytes(32).toString('hex');
  await run(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, CURRENT_TIMESTAMP + INTERVAL '8 hours')`,
    [token, user.id],
  );
  const response = NextResponse.json({ user: { username: user.username, name: user.name, role: user.role }, sessionToken: token });
  response.cookies.set(sessionCookie(token));
  response.headers.set('x-session-token', token);
  return response;
}
