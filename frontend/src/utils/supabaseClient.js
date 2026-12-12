/**
 * SkillsXchange — Direct Supabase REST & Auth Client
 *
 * Connects directly to your Supabase project using VITE_SUPABASE_URL
 * and VITE_SUPABASE_ANON_KEY (public anon key only; never put service_role keys in VITE_*).
 */

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  rawUrl &&
    anonKey &&
    !rawUrl.includes('your-project-ref') &&
    anonKey !== 'your_supabase_anon_public_key'
);

function buildHeaders(extraHeaders = {}, accessToken = null) {
  const headers = {
    apikey: anonKey,
    'Content-Type': 'application/json',
    ...extraHeaders,
  };
  const bearer = accessToken || (anonKey.split('.').length === 3 ? anonKey : null);
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }
  return headers;
}

export const supabaseClient = {
  url: rawUrl,
  isConfigured: isSupabaseConfigured,

  /**
   * Supabase Auth (GoTrue) helpers
   */
  auth: {
    async signUp({ email, password, data = {} }) {
      if (!isSupabaseConfigured) {
        return { data: null, error: { message: 'Supabase is not configured.' } };
      }
      const res = await fetch(`${rawUrl}/auth/v1/signup`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ email, password, data }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) return { data: null, error: json || { message: res.statusText } };
      return { data: json, error: null };
    },

    async signInWithPassword({ email, password }) {
      if (!isSupabaseConfigured) {
        return { data: null, error: { message: 'Supabase is not configured.' } };
      }
      const res = await fetch(`${rawUrl}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) return { data: null, error: json || { message: res.statusText } };
      return { data: json, error: null };
    },

    async getUser(accessToken) {
      if (!isSupabaseConfigured || !accessToken) {
        return { data: null, error: { message: 'Not authenticated.' } };
      }
      const res = await fetch(`${rawUrl}/auth/v1/user`, {
        method: 'GET',
        headers: buildHeaders({}, accessToken),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) return { data: null, error: json || { message: res.statusText } };
      return { data: json, error: null };
    },
  },

  /**
   * Perform PostgREST queries against any Supabase table:
   * e.g. supabaseClient.from('skills').select('*')
   */
  from(table) {
    const endpoint = `${rawUrl}/rest/v1/${encodeURIComponent(table)}`;

    return {
      async select(columns = '*', queryParams = {}, accessToken = null) {
        if (!isSupabaseConfigured) return { data: null, error: null };
        const params = new URLSearchParams({ select: columns, ...queryParams });
        const res = await fetch(`${endpoint}?${params.toString()}`, {
          method: 'GET',
          headers: buildHeaders({}, accessToken),
        });
        if (!res.ok) {
          return { data: null, error: await res.json().catch(() => ({ message: res.statusText })) };
        }
        return { data: await res.json(), error: null };
      },

      async insert(payload, accessToken = null) {
        if (!isSupabaseConfigured) return { data: null, error: null };
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: buildHeaders({ Prefer: 'return=representation' }, accessToken),
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          return { data: null, error: await res.json().catch(() => ({ message: res.statusText })) };
        }
        return { data: await res.json(), error: null };
      },

      async upsert(payload, onConflict = 'id', accessToken = null) {
        if (!isSupabaseConfigured) return { data: null, error: null };
        const res = await fetch(`${endpoint}?on_conflict=${encodeURIComponent(onConflict)}`, {
          method: 'POST',
          headers: buildHeaders(
            { Prefer: 'resolution=merge-duplicates,return=representation' },
            accessToken
          ),
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          return { data: null, error: await res.json().catch(() => ({ message: res.statusText })) };
        }
        return { data: await res.json(), error: null };
      },

      async remove(queryParams = {}, accessToken = null) {
        if (!isSupabaseConfigured) return { data: null, error: null };
        const params = new URLSearchParams(queryParams);
        const res = await fetch(`${endpoint}?${params.toString()}`, {
          method: 'DELETE',
          headers: buildHeaders({ Prefer: 'return=representation' }, accessToken),
        });
        if (!res.ok) {
          return { data: null, error: await res.json().catch(() => ({ message: res.statusText })) };
        }
        return { data: await res.json(), error: null };
      },
    };
  },
};

export default supabaseClient;
