import { NextResponse } from 'next/server';
import { authenticate, recordHistory } from '../../../lib/auth';
import { all, run } from '../../../lib/db';
import { parseJsonBody, validateFields } from '../../../lib/validate';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const fields = ['title', 'category', 'priority', 'text', 'date'];

export async function GET() {
  const rows = await all('SELECT * FROM infos');
  return NextResponse.json(rows);
}

export async function POST(request) {
  const user = await authenticate(request);
  if (!user) return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
  const { body, error } = await parseJsonBody(request);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const allowedFields = fields.filter((field) => body[field] !== undefined);
  if (!validateFields(body, allowedFields)) {
    return NextResponse.json({ error: 'Dados inválidos ou muito extensos.' }, { status: 400 });
  }
  const values = allowedFields.map((field) => body[field]);

  const result = await run(
    `INSERT INTO infos (${allowedFields.join(',')}) VALUES (${allowedFields.map(() => '?').join(',')})`,
    values,
  );

  await recordHistory(user, 'Criação', `Informação ${body.title || result.id} criada.`);
  return NextResponse.json({ id: result.id }, { status: 201 });
}
