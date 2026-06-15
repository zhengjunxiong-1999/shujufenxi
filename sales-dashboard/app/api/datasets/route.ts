import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { withAuth } from '@/lib/with-auth';

export async function GET(request: NextRequest) {
  const authResult = await withAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const rows = await sql`
    SELECT id, name, type, row_count, created_at, updated_at
    FROM datasets
    WHERE user_id = ${authResult.user.userId}
    ORDER BY updated_at DESC
  `;
  return NextResponse.json({ datasets: rows });
}

export async function POST(request: NextRequest) {
  const authResult = await withAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { name, type, data } = await request.json();
  if (!name || !type || !Array.isArray(data)) {
    return NextResponse.json({ error: '参数不完整' }, { status: 400 });
  }

  // 批量插入：分块处理大数据集
  const result = await sql`
    INSERT INTO datasets (user_id, name, type, data, row_count)
    VALUES (${authResult.user.userId}, ${name}, ${type}, ${JSON.stringify(data)}, ${data.length})
    RETURNING id, name, type, row_count, created_at, updated_at
  `;

  return NextResponse.json({ dataset: result[0] });
}
