import { NextRequest, NextResponse } from 'next/server';

/**
 * Server-side proxy προς το astra.
 *
 * - Ο browser καλεί `/api/astra/*` (ίδιο origin, χωρίς CORS).
 * - Το `ASTRA_API_KEY` μένει στον server και δεν εκτίθεται ποτέ στο client.
 * - Κάθε αίτημα επαληθεύεται ως admin session μέσω του medilab API.
 */

const ASTRA_API_URL = (process.env.ASTRA_API_URL || 'http://localhost:3310/api').replace(/\/+$/, '');
const ASTRA_API_KEY = (process.env.ASTRA_API_KEY || '').trim();
const MEDILAB_API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '');

const ADMIN_CHECK_TTL_MS = 30_000;
const verifiedTokens = new Map<string, number>();

async function isAdmin(authorization: string | null): Promise<boolean> {
  if (!authorization) return false;

  const cachedUntil = verifiedTokens.get(authorization);
  if (cachedUntil && cachedUntil > Date.now()) return true;

  try {
    const res = await fetch(`${MEDILAB_API_URL}/auth/admin/me`, {
      headers: { Authorization: authorization },
      cache: 'no-store',
    });
    if (!res.ok) {
      verifiedTokens.delete(authorization);
      return false;
    }
    verifiedTokens.set(authorization, Date.now() + ADMIN_CHECK_TTL_MS);
    return true;
  } catch {
    return false;
  }
}

async function proxy(request: NextRequest, params: { path: string[] }): Promise<NextResponse> {
  if (!(await isAdmin(request.headers.get('authorization')))) {
    return NextResponse.json({ error: 'Απαιτείται σύνδεση διαχειριστή.' }, { status: 401 });
  }

  const target = `${ASTRA_API_URL}/${params.path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;

  const headers: Record<string, string> = { Accept: 'application/json' };
  const contentType = request.headers.get('content-type');
  if (contentType) headers['Content-Type'] = contentType;
  if (ASTRA_API_KEY) headers['x-api-key'] = ASTRA_API_KEY;

  let body: string | undefined;
  if (!['GET', 'HEAD'].includes(request.method)) {
    body = await request.text();
  }

  try {
    const res = await fetch(target, {
      method: request.method,
      headers,
      body: body && body.length > 0 ? body : undefined,
      cache: 'no-store',
    });

    const text = await res.text();
    // 204/304 δεν επιτρέπεται να έχουν body ή Content-Type.
    if (res.status === 204 || res.status === 304) {
      return new NextResponse(null, { status: res.status });
    }
    return new NextResponse(text, {
      status: res.status,
      headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          `Αδυναμία σύνδεσης με την υπηρεσία astra (${ASTRA_API_URL}). ` +
          `Βεβαιωθείτε ότι τρέχει. ${(err as Error).message}`,
      },
      { status: 502 },
    );
  }
}

type RouteContext = { params: { path: string[] } };

export async function GET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return proxy(request, context.params);
}

export async function POST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return proxy(request, context.params);
}

export async function PATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return proxy(request, context.params);
}

export async function DELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return proxy(request, context.params);
}
