import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from './auth';

export interface AuthUser {
  userId: number;
  username: string;
}

export async function withAuth(request: NextRequest): Promise<{ user: AuthUser } | NextResponse> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const token = authHeader.slice(7);
  const user = await verifyToken(token);
  if (!user) {
    return NextResponse.json({ error: '登录已过期' }, { status: 401 });
  }

  return { user };
}
