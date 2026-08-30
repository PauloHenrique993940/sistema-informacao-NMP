import { NextResponse } from 'next/server';
import { authenticate, recordHistory } from '../../../lib/auth';
import { all, get, run } from '../../../lib/db';
import { parseJsonBody, validateFields } from '../../../lib/validate';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const fields = ['id', 'name', 'title', 'responsible', 'startDate', 'deadline', 'status', 'priority', 'notes'];

export async function GET() {
  const rows = await all('SELECT * FROM processes');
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
  const existing = await get('SELECT id FROM processes WHERE id = ?', [body.id]);
  if (existing) {
    return NextResponse.json(
      { error: 'Já existe um processo cadastrado com este número.' },
      { status: 409 },
    );
  }
  const values = allowedFields.map((field) => body[field]);

  const result = await run(
    `INSERT INTO processes (${allowedFields.join(',')}) VALUES (${allowedFields.map(() => '?').join(',')})`,
    values,
  );

  await recordHistory(user, 'Criação', `Processo #${body.id || result.id} criado.`);
  return NextResponse.json({ id: result.id }, { status: 201 });
}
