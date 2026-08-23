import { NextResponse } from 'next/server';
import { authenticate } from '../../../../lib/auth';
import { run } from '../../../../lib/db';

export const dynamic = 'force-dynamic';

const fields = ['title', 'category', 'priority', 'text', 'date'];

export async function PUT(request, { params }) {
  const body = await request.json();
  const allowedFields = fields.filter((field) => body[field] !== undefined);
  const values = allowedFields.map((field) => body[field]);

  const result = await run(
    `UPDATE infos SET ${allowedFields.map((field) => `${field} = ?`).join(', ')} WHERE id = ?`,
    [...values, params.id],
  );

  return NextResponse.json({ updated: result.changes });
}

export async function DELETE(request, { params }) {
  const result = await run('DELETE FROM infos WHERE id = ?', [params.id]);
  return NextResponse.json({ deleted: result.changes });
}
