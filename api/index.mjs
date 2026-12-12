// Vercel Serverless Function Entry Point for SkillsXchange API (/api/v1/*)
// Routes all /api/v1/* requests to the 100% Supabase backend handler.

import { createSupabaseApiHandler } from '../frontend/supabaseBackend.js';

let cachedHandler = null;

function getHandler() {
  if (!cachedHandler) {
    cachedHandler = createSupabaseApiHandler({
      serverless: true,
      supabaseUrl: process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '',
      supabaseKey:
        process.env.VITE_SUPABASE_ANON_KEY ||
        process.env.SUPABASE_ANON_KEY ||
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        '',
      sessionSecret: process.env.SESSION_SECRET || '',
    });
  }
  return cachedHandler;
}

function normalizeApiUrl(rawUrl = '') {
  if (rawUrl.startsWith('/api/v1')) return rawUrl;
  const parsed = new URL(rawUrl || '/', 'http://localhost');
  const rawSubpath = parsed.searchParams.get('__path') || '';
  const subpath = rawSubpath.replace(/^\/+/, '');
  parsed.searchParams.delete('__path');
  const remainingQuery = parsed.searchParams.toString();
  const basePath = subpath ? `/api/v1/${subpath}` : '/api/v1';
  return remainingQuery ? `${basePath}?${remainingQuery}` : basePath;
}

export default async function handler(req, res) {
  req.url = normalizeApiUrl(req.url);
  const apiHandler = getHandler();
  await apiHandler(req, res);
}
