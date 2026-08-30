import { NextResponse } from 'next/server';
import { authenticate } from '../../../../lib/auth';
import { run } from '../../../../lib/db';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const config = {
  processes: { table: 'processes', fields: ['name','title','responsible','startDate','deadline','status','priority','notes'] },
  materials: { table: 'materials', fields: ['code','name','process','qty','supplier','date','received','receivedDate','notes'] },
  infos: { table: 'infos', fields: ['title','category','priority','text','date'] },
  history: { table: 'history', fields: ['date','user','action','detail'] },
};
const MAX_FIELD_LENGTH = 4000;

function isValidValue(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.length <= MAX_FIELD_LENGTH;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'boolean') return true;
  return false;
}

export async function PUT(request, { params }) {
  const user = await authenticate(request);
  const item = config[params.resource];
  if (!user) return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
  if (!item) return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Requisição inválida.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Requisição inválida.' }, { status: 400 });
  }
  const fields = item.fields.filter(field => body[field] !== undefined);
  if (fields.some(field => !isValidValue(body[field]))) {
    return NextResponse.json({ error: 'Dados inválidos ou muito extensos.' }, { status: 400 });
  }
  const values = fields.map(field => item.table === 'materials' && field === 'received' ? (body[field] ? 1 : 0) : body[field]);
  const result = await run(`UPDATE ${item.table} SET ${fields.map(field => `${field} = ?`).join(', ')} WHERE id = ?`, [...values, params.id]);
  return NextResponse.json({ updated: result.changes });
}

export async function DELETE(request, { params }) {
  const user = await authenticate(request);
  const item = config[params.resource];
  if (!user) return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
  if (!item) return NextResponse.json({ error: 'Recurso não encontrado.' }, { status: 404 });
  const result = await run(`DELETE FROM ${item.table} WHERE id = ?`, [params.id]);
  return NextResponse.json({ deleted: result.changes });
}
