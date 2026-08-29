import { NextResponse } from 'next/server';
import { authenticate, recordHistory } from '../../../lib/auth';
import { all, run } from '../../../lib/db';

export const dynamic = 'force-dynamic';

const fields = ['code', 'name', 'process', 'qty', 'supplier', 'date', 'received', 'receivedDate', 'notes'];

export async function GET() {
  const rows = await all('SELECT * FROM materials');
  return NextResponse.json(rows.map((row) => ({ ...row, received: Boolean(row.received) })));
}

export async function POST(request) {
  const user = await authenticate(request);
  if (!user) return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
  const body = await request.json();
  const allowedFields = fields.filter((field) => body[field] !== undefined);
  const values = allowedFields.map((field) => (field === 'received' ? (body[field] ? 1 : 0) : body[field]));

  const result = await run(
    `INSERT INTO materials (${allowedFields.join(',')}) VALUES (${allowedFields.map(() => '?').join(',')})`,
    values,
  );

  await recordHistory(user, 'Criação', `Material ${body.name || result.id} criado.`);
  return NextResponse.json({ id: result.id }, { status: 201 });
}
