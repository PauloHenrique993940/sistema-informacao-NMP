import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { get, run } from '../../../../lib/db';
import { hashPassword, sessionCookie } from '../../../../lib/auth';
import { checkRateLimit, recordFailedAttempt, clearAttempts, getClientKey } from '../../../../lib/rateLimit';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export async function POST(request) {
  const clientKey = getClientKey(request);
  const limit = checkRateLimit(clientKey);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Muitas tentativas de login. Tente novamente mais tarde.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Requisição inválida.' }, { status: 400 });
  }

  const { username, password } = body || {};
  if (
    typeof username !== 'string' ||
    typeof password !== 'string' ||
    !username.trim() ||
    !password ||
    username.length > 100 ||
    password.length > 200
  ) {
    recordFailedAttempt(clientKey);
    return NextResponse.json({ error: 'Usuário ou senha inválidos.' }, { status: 401 });
  }

  const user = await get('SELECT * FROM users WHERE username = ?', [username.trim()]);
  const valid = user && crypto.timingSafeEqual(Buffer.from(user.password_hash, 'hex'), Buffer.from(hashPassword(password), 'hex'));
  if (!valid) {
    recordFailedAttempt(clientKey);
    return NextResponse.json({ error: 'Usuário ou senha inválidos.' }, { status: 401 });
  }
  clearAttempts(clientKey);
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
