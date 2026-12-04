import { securityHeaders } from './_lib/security.js';

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (!url.pathname.startsWith('/api/')) return context.next();
  const response = await context.next();
  return securityHeaders(response);
}
