import { NextResponse } from 'next/server';
import { all } from '../../../lib/db';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export async function GET() {
  const [processes, materials, infos, history] = await Promise.all([
    all('SELECT * FROM processes'),
    all('SELECT * FROM materials'),
    all('SELECT * FROM infos'),
    all('SELECT * FROM history ORDER BY id DESC'),
  ]);
  return NextResponse.json({ processes, materials: materials.map(item => ({ ...item, received: Boolean(item.received) })), infos, history });
}
