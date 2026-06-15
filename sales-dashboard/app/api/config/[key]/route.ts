import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { withAuth } from '@/lib/with-auth';

export async function GET(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const authResult = await withAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { key } = await params;
  const rows = await sql`
    SELECT config_value FROM user_configs
    WHERE user_id = ${authResult.user.userId} AND config_key = ${key}
  `;
  if (rows.length === 0) {
    return NextResponse.json({ value: null });
  }
  return NextResponse.json({ value: rows[0].config_value });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const authResult = await withAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { key } = await params;
  const { value } = await request.json();

  await sql`
    INSERT INTO user_configs (user_id, config_key, config_value, updated_at)
    VALUES (${authResult.user.userId}, ${key}, ${JSON.stringify(value)}, NOW())
    ON CONFLICT (user_id, config_key)
    DO UPDATE SET config_value = ${JSON.stringify(value)}, updated_at = NOW()
  `;
  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const authResult = await withAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  const { key } = await params;
  await sql`
    DELETE FROM user_configs
    WHERE user_id = ${authResult.user.userId} AND config_key = ${key}
  `;
  return NextResponse.json({ success: true });
}
