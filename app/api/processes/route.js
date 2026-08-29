import { NextResponse } from 'next/server';
import { authenticate, recordHistory } from '../../../lib/auth';
import { all, get, run } from '../../../lib/db';

export const dynamic = 'force-dynamic';

const fields = ['id', 'name', 'title', 'responsible', 'startDate', 'deadline', 'status', 'priority', 'notes'];

export async function GET() {
  const rows = await all('SELECT * FROM processes');
  return NextResponse.json(rows);
}

export async function POST(request) {
  const user = await authenticate(request);
  if (!user) return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
  const body = await request.json();
  const existing = await get('SELECT id FROM processes WHERE id = ?', [body.id]);
  if (existing) {
    return NextResponse.json(
      { error: 'Já existe um processo cadastrado com este número.' },
      { status: 409 },
    );
  }
  const allowedFields = fields.filter((field) => body[field] !== undefined);
  const values = allowedFields.map((field) => body[field]);

  const result = await run(
    `INSERT INTO processes (${allowedFields.join(',')}) VALUES (${allowedFields.map(() => '?').join(',')})`,
    values,
  );

  await recordHistory(user, 'Criação', `Processo #${body.id || result.id} criado.`);
  return NextResponse.json({ id: result.id }, { status: 201 });
}
