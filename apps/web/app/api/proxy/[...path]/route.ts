import { type NextRequest, NextResponse } from 'next/server';

import { getServerAuthToken } from '@/lib/server-auth';

const API_URL = process.env.API_URL ?? 'http://localhost:7778';

async function handle(req: NextRequest, path: string[]): Promise<NextResponse> {
  const targetPath = `/api/${path.join('/')}`;
  const search = req.nextUrl.search;
  const url = `${API_URL}${targetPath}${search}`;

  const headers: Record<string, string> = {};
  const token = await getServerAuthToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const ct = req.headers.get('content-type');
  if (ct) headers['Content-Type'] = ct;

  let body: BodyInit | undefined;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    body = await req.text();
  }

  const res = await fetch(url, {
    method: req.method,
    headers,
    body,
  });
  const text = await res.text();
  // Pass through arbitrary JSON or text responses verbatim with the same status.
  return new NextResponse(text, {
    status: res.status,
    headers: {
      'Content-Type': res.headers.get('content-type') ?? 'application/json',
    },
  });
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const { path } = await ctx.params;
  return handle(req, path);
}
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const { path } = await ctx.params;
  return handle(req, path);
}
export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const { path } = await ctx.params;
  return handle(req, path);
}
export async function PUT(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const { path } = await ctx.params;
  return handle(req, path);
}
export async function DELETE(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const { path } = await ctx.params;
  return handle(req, path);
}
