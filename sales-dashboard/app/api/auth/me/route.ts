import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/with-auth';

export async function GET(request: NextRequest) {
  const authResult = await withAuth(request);
  if (authResult instanceof NextResponse) return authResult;

  return NextResponse.json({ user: { id: authResult.user.userId, username: authResult.user.username } });
}
