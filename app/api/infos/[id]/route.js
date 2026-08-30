import { NextResponse } from 'next/server';
import { authenticate, recordHistory } from '../../../../lib/auth';
import { run } from '../../../../lib/db';
import { parseJsonBody, validateFields } from '../../../../lib/validate';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const fields = ['title', 'category', 'priority', 'text', 'date'];

export async function PUT(request, { params }) {
  const user = await authenticate(request);
  if (!user) return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
  const { body, error } = await parseJsonBody(request);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const allowedFields = fields.filter((field) => body[field] !== undefined);
  if (!validateFields(body, allowedFields)) {
    return NextResponse.json({ error: 'Dados inválidos ou muito extensos.' }, { status: 400 });
  }
  const values = allowedFields.map((field) => body[field]);

  const result = await run(
    `UPDATE infos SET ${allowedFields.map((field) => `${field} = ?`).join(', ')} WHERE id = ?`,
    [...values, params.id],
  );

  await recordHistory(user, 'Atualização', `Informação #${params.id} atualizada.`);
  return NextResponse.json({ updated: result.changes });
}

export async function DELETE(request, { params }) {
  const user = await authenticate(request);
  if (!user) return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
  const result = await run('DELETE FROM infos WHERE id = ?', [params.id]);
  await recordHistory(user, 'Exclusão', `Informação #${params.id} excluída.`);
  return NextResponse.json({ deleted: result.changes });
}
