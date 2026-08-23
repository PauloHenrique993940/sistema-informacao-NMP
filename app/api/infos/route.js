import { NextResponse } from 'next/server';
import { authenticate } from '../../../lib/auth';
import { all, run } from '../../../lib/db';

export const dynamic = 'force-dynamic';

const fields = ['title', 'category', 'priority', 'text', 'date'];

export async function GET() {
  const rows = await all('SELECT * FROM infos');
  return NextResponse.json(rows);
}

export async function POST(request) {
  const body = await request.json();
  const allowedFields = fields.filter((field) => body[field] !== undefined);
  const values = allowedFields.map((field) => body[field]);

  const result = await run(
    `INSERT INTO infos (${allowedFields.join(',')}) VALUES (${allowedFields.map(() => '?').join(',')})`,
    values,
  );

  return NextResponse.json({ id: result.id }, { status: 201 });
}
