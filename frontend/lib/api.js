const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080").replace(
  /\/$/,
  "",
);

const TOKEN_KEY = "b2b_token";

export function getToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* localStorage bị chặn (private mode) — bỏ qua, phiên không được duy trì */
  }
}

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

async function request(path, { method = "GET", body, auth = true, raw = false, timeoutMs = 30000 } = {}) {
  const headers = {};
  if (!raw && body !== undefined) headers["Content-Type"] = "application/json";

  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      signal: controller.signal,
      body:
        raw && body instanceof FormData
          ? body
          : body !== undefined
            ? JSON.stringify(body)
            : undefined,
    });

    const isJson = (res.headers.get("content-type") || "").includes("application/json");
    const payload = isJson ? await res.json().catch((error) => {
      if (controller.signal.aborted) throw error;
      return null;
    }) : null;

    if (!res.ok) {
      throw new ApiError(
        payload?.error || `Request failed (${res.status})`,
        res.status,
        payload,
      );
    }
    return payload;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new ApiError("Máy chủ phản hồi quá lâu. Vui lòng thử lại.", 408, null);
    }
    if (error instanceof TypeError) {
      throw new ApiError("Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối và thử lại.", 0, null);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/* Tải tệp nhị phân (vd. PDF) kèm Bearer token; lỗi JSON vẫn ném ApiError như request(). */
async function download(path) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { headers });
  if (!res.ok) {
    const isJson = (res.headers.get("content-type") || "").includes("application/json");
    const payload = isJson ? await res.json().catch(() => null) : null;
    throw new ApiError(payload?.error || `Request failed (${res.status})`, res.status, payload);
  }
  return res.blob();
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: "GET" }),
  post: (path, body, opts) => request(path, { ...opts, method: "POST", body }),
  put: (path, body, opts) => request(path, { ...opts, method: "PUT", body }),
  patch: (path, body, opts) => request(path, { ...opts, method: "PATCH", body }),
  delete: (path, opts) => request(path, { ...opts, method: "DELETE" }),
  upload: (path, formData) =>
    request(path, { method: "POST", body: formData, raw: true, timeoutMs: 120000 }),
  download,
};

export { API_URL };
