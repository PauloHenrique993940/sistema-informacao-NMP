import { NextResponse } from 'next/server';
import { authenticate } from '../../../lib/auth';
import { all, run } from '../../../lib/db';

export const dynamic = 'force-dynamic';

const fields = ['id', 'name', 'title', 'responsible', 'startDate', 'deadline', 'status', 'priority', 'notes'];

export async function GET() {
  const rows = await all('SELECT * FROM processes');
  return NextResponse.json(rows);
}

export async function POST(request) {
  const body = await request.json();
  const allowedFields = fields.filter((field) => body[field] !== undefined);
  const values = allowedFields.map((field) => body[field]);

  const result = await run(
    `INSERT INTO processes (${allowedFields.join(',')}) VALUES (${allowedFields.map(() => '?').join(',')})`,
    values,
  );

  return NextResponse.json({ id: result.id }, { status: 201 });
}
