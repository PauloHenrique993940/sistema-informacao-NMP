import { NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';

export const dynamic = 'force-static';

export async function GET() {
  const filePath = path.join(process.cwd(), 'docs', 'openapi.json');
  const spec = await readFile(filePath, 'utf-8');
  return new NextResponse(spec, { headers: { 'Content-Type': 'application/json' } });
}
