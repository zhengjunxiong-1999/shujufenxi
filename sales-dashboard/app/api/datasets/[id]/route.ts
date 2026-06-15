import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { withAuth } from '@/lib/with-auth';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await withAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { id } = await params;
  const rows = await sql`
    SELECT id, name, type, row_count, data, created_at, updated_at
    FROM datasets
    WHERE id = ${id} AND user_id = ${authResult.user.userId}
  `;
  if (rows.length === 0) {
    return NextResponse.json({ error: '数据集不存在' }, { status: 404 });
  }
  return NextResponse.json({ dataset: rows[0] });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await withAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { id } = await params;
  const { name, data } = await request.json();

  const rows = await sql`
    UPDATE datasets
    SET name = COALESCE(${name}, name),
        data = COALESCE(${data ? JSON.stringify(data) : null}, data),
        row_count = COALESCE(${data ? data.length : null}, row_count),
        updated_at = NOW()
    WHERE id = ${id} AND user_id = ${authResult.user.userId}
    RETURNING id, name, type, row_count, created_at, updated_at
  `;
  if (rows.length === 0) {
    return NextResponse.json({ error: '数据集不存在' }, { status: 404 });
  }
  return NextResponse.json({ dataset: rows[0] });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await withAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { id } = await params;
  const rows = await sql`
    DELETE FROM datasets
    WHERE id = ${id} AND user_id = ${authResult.user.userId}
    RETURNING id
  `;
  if (rows.length === 0) {
    return NextResponse.json({ error: '数据集不存在' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
