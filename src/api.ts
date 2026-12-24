export interface ApiOptions extends RequestInit {
  token?: string | null;
}

export async function apiRequest<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const { token, headers: customHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((customHeaders as Record<string, string>) || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${endpoint}`, { ...rest, headers });
  const contentType = res.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Request failed');
    }
    return data as T;
  }

  if (!res.ok) {
    throw new Error('Request failed');
  }

  return res as unknown as T;
}

export async function downloadAuthenticatedFile(
  endpoint: string,
  filename: string,
  token: string
): Promise<void> {
  const res = await fetch(`/api${endpoint}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Download failed' }));
    throw new Error(err.error || 'Download failed');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function formatINR(amount: number | string | undefined | null): string {
  const n = Number(amount || 0);
  return `₹${n.toLocaleString('en-IN')}`;
}

export function formatTime12h(timeStr: string | undefined | null): string {
  if (!timeStr) return '';
  const [hRaw, mRaw] = timeStr.slice(0, 5).split(':');
  const h = Number(hRaw);
  if (!Number.isFinite(h)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${(mRaw || '00').padStart(2, '0')} ${period}`;
}

