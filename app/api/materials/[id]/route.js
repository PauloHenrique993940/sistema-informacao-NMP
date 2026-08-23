import { NextResponse } from 'next/server';
import { authenticate } from '../../../../lib/auth';
import { run } from '../../../../lib/db';

export const dynamic = 'force-dynamic';

const fields = ['code', 'name', 'process', 'qty', 'supplier', 'date', 'received', 'receivedDate', 'notes'];

export async function PUT(request, { params }) {
  const body = await request.json();
  const allowedFields = fields.filter((field) => body[field] !== undefined);
  const values = allowedFields.map((field) => (field === 'received' ? (body[field] ? 1 : 0) : body[field]));

  const result = await run(
    `UPDATE materials SET ${allowedFields.map((field) => `${field} = ?`).join(', ')} WHERE id = ?`,
    [...values, params.id],
  );

  return NextResponse.json({ updated: result.changes });
}

export async function DELETE(request, { params }) {
  const result = await run('DELETE FROM materials WHERE id = ?', [params.id]);
  return NextResponse.json({ deleted: result.changes });
}
