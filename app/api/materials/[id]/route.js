import { NextResponse } from 'next/server';
import { authenticate, recordHistory } from '../../../../lib/auth';
import { run } from '../../../../lib/db';
import { parseJsonBody, validateFields } from '../../../../lib/validate';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const fields = ['code', 'name', 'process', 'qty', 'supplier', 'date', 'received', 'receivedDate', 'notes'];

export async function PUT(request, { params }) {
  const user = await authenticate(request);
  if (!user) return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
  const { body, error } = await parseJsonBody(request);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const allowedFields = fields.filter((field) => body[field] !== undefined);
  if (!validateFields(body, allowedFields)) {
    return NextResponse.json({ error: 'Dados inválidos ou muito extensos.' }, { status: 400 });
  }
  const values = allowedFields.map((field) => (field === 'received' ? (body[field] ? 1 : 0) : body[field]));

  const result = await run(
    `UPDATE materials SET ${allowedFields.map((field) => `${field} = ?`).join(', ')} WHERE id = ?`,
    [...values, params.id],
  );

  await recordHistory(user, 'Atualização', `Material #${params.id} atualizado.`);
  return NextResponse.json({ updated: result.changes });
}

export async function DELETE(request, { params }) {
  const user = await authenticate(request);
  if (!user) return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
  const result = await run('DELETE FROM materials WHERE id = ?', [params.id]);
  await recordHistory(user, 'Exclusão', `Material #${params.id} excluído.`);
  return NextResponse.json({ deleted: result.changes });
}
