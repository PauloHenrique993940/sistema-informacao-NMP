import { NextResponse } from 'next/server';
import { authenticate, recordHistory } from '../../../../lib/auth';
import { run } from '../../../../lib/db';

export const dynamic = 'force-dynamic';

const fields = ['name', 'title', 'responsible', 'startDate', 'deadline', 'status', 'priority', 'notes'];

export async function PUT(request, { params }) {
  const user = await authenticate(request);
  if (!user) return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
  const body = await request.json();
  const allowedFields = fields.filter((field) => body[field] !== undefined);
  const values = allowedFields.map((field) => body[field]);

  const result = await run(
    `UPDATE processes SET ${allowedFields.map((field) => `${field} = ?`).join(', ')} WHERE id = ?`,
    [...values, params.id],
  );

  await recordHistory(user, 'Atualização', `Processo #${params.id} atualizado.`);
  return NextResponse.json({ updated: result.changes });
}

export async function DELETE(request, { params }) {
  const user = await authenticate(request);
  if (!user) return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
  const result = await run('DELETE FROM processes WHERE id = ?', [params.id]);
  await recordHistory(user, 'Exclusão', `Processo #${params.id} excluído.`);
  return NextResponse.json({ deleted: result.changes });
}
