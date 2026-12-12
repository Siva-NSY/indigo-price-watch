const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

class ApiError extends Error {
  constructor(message, status, code, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  const res = await fetch(url, config);
  const contentType = res.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(
      payload?.error?.message || payload?.message || `Request failed (${res.status})`,
      res.status,
      payload?.error?.code || 'REQUEST_FAILED',
      payload
    );
  }

  return payload;
}

export const api = {
  getHealth: () => request('/health'),
  searchAirports: (q) => request(`/airports?q=${encodeURIComponent(q || '')}`),
  getRoutes: (page = 1, limit = 24) => request(`/routes?page=${page}&limit=${limit}`),
  searchRoutes: (q) => request(`/routes/search?q=${encodeURIComponent(q || '')}`),
  createRoute: (originCode, destinationCode) =>
    request('/routes', {
      method: 'POST',
      body: JSON.stringify({ originCode, destinationCode }),
    }),
  getRouteById: (id) => request(`/routes/${id}`),
  getRouteFlights: (id, params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') search.set(k, String(v));
    });
    const qs = search.toString();
    return request(`/routes/${id}/flights${qs ? `?${qs}` : ''}`);
  },
  getRouteAnalytics: (id) => request(`/routes/${id}/analytics`),
  getFlightById: (id) => request(`/flights/${id}`),
  getFlightHistory: (id, { range = 'ALL', from, to } = {}) => {
    const search = new URLSearchParams();
    if (range) search.set('range', range);
    if (from) search.set('from', from);
    if (to) search.set('to', to);
    return request(`/flights/${id}/history?${search.toString()}`);
  },
  getFlightAnalytics: (id) => request(`/flights/${id}/analytics`),
};

export { ApiError };
