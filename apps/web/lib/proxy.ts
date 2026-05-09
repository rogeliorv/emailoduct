import { NextResponse } from 'next/server';

import { getServerAuthToken } from './server-auth';

const API_URL = process.env.API_URL ?? 'http://localhost:7778';

async function buildHeaders(
  contentType?: string,
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (contentType) headers['Content-Type'] = contentType;

  const token = await getServerAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
}

/**
 * Forwards a JSON-bodied request (POST/PATCH) to the NestJS backend with
 * the caller's Clerk session token attached when available.
 */
export async function proxyJson(
  method: 'POST' | 'PATCH',
  path: string,
  body: unknown,
): Promise<NextResponse> {
  const headers = await buildHeaders('application/json');
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  return NextResponse.json(data, { status: res.status });
}

/**
 * Forwards a body-less request (DELETE) to the NestJS backend with auth.
 */
export async function proxyDelete(path: string): Promise<NextResponse> {
  const headers = await buildHeaders();
  const res = await fetch(`${API_URL}${path}`, {
    method: 'DELETE',
    headers,
  });
  const data = await res.json().catch(() => null);
  return NextResponse.json(data, { status: res.status });
}
