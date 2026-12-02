const API_BASE = window.location.origin.startsWith("http")
  ? window.location.origin
  : "http://localhost:3000";

const DEFAULT_STATUS_TEXT = {
  200: "OK",
  201: "Created",
  204: "No Content",
  400: "Bad Request",
  404: "Not Found",
  500: "Internal Server Error",
};

export class HttpError extends Error {
  constructor({ status, statusText, method, url, message }) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.statusText = statusText;
    this.method = method;
    this.url = url;
  }
}

async function request(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const url = `${API_BASE}/${path}`;
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const statusText = response.statusText || DEFAULT_STATUS_TEXT[response.status] || "";

  if (!response.ok) {
    let bodySnippet = "";
    try {
      const text = await response.text();
      if (text) bodySnippet = text.slice(0, 120);
    } catch {
      // Ignore response read failure
    }
    const baseMsg = `HTTP ${response.status}${statusText ? ` ${statusText}` : ""}`;
    throw new HttpError({
      status: response.status,
      statusText,
      method,
      url: `/${path}`,
      message: bodySnippet ? `${baseMsg}: ${bodySnippet}` : baseMsg,
    });
  }

  let data = null;
  if (response.status !== 204) {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  }

  return {
    data,
    http: {
      status: response.status,
      statusText,
      method,
      url: `/${path}`,
    },
  };
}

export const apiClient = {
  list(resource) {
    return request(resource);
  },
  getById(resource, id) {
    return request(`${resource}/${encodeURIComponent(id)}`);
  },
  create(resource, payload) {
    return request(resource, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(resource, id, payload) {
    return request(`${resource}/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  remove(resource, id) {
    return request(`${resource}/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
