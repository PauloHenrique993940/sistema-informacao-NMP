import { NextResponse } from 'next/server';
import { authenticate } from '../../../lib/auth';
import { all, run } from '../../../lib/db';

export const dynamic = 'force-dynamic';

const fields = ['code', 'name', 'process', 'qty', 'supplier', 'date', 'received', 'receivedDate', 'notes'];

export async function GET() {
  const rows = await all('SELECT * FROM materials');
  return NextResponse.json(rows.map((row) => ({ ...row, received: Boolean(row.received) })));
}

export async function POST(request) {
  const body = await request.json();
  const allowedFields = fields.filter((field) => body[field] !== undefined);
  const values = allowedFields.map((field) => (field === 'received' ? (body[field] ? 1 : 0) : body[field]));

  const result = await run(
    `INSERT INTO materials (${allowedFields.join(',')}) VALUES (${allowedFields.map(() => '?').join(',')})`,
    values,
  );

  return NextResponse.json({ id: result.id }, { status: 201 });
}
