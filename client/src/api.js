const API = (import.meta.env.VITE_API_URL || "http://localhost:3000") + "/api";

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error(
      "Unable to reach the server. Please check that the API is running and try again."
    );
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.errors = Array.isArray(data.errors) ? data.errors : [];
    throw err;
  }
  return data;
}

export function getRequests(filters = {}) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (filters.document_type_id) {
    params.set("document_type_id", String(filters.document_type_id));
  }
  const qs = params.toString();
  return request(`/document-requests${qs ? `?${qs}` : ""}`);
}

export function getRequest(id) {
  return request(`/document-requests/${encodeURIComponent(id)}`);
}

export function createRequest(payload) {
  return request("/document-requests", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateRequest(id, payload) {
  return request(`/document-requests/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteRequest(id) {
  return request(`/document-requests/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function getResidents() {
  return request("/residents");
}

export function getDocumentTypes() {
  return request("/document-types");
}

export function getOfficials() {
  return request("/officials");
}
