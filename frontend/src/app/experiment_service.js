// Frontend implementation of the experiment service.
//
// The original code imported "../app/experiment_service", which is the
// backend Python module (backend/app/experiment_service.py) and cannot be
// resolved by Vite.  This module exposes the same functions, calling the
// REST endpoints defined in backend/app/main.py instead.

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "https://bean-vision-ai-api.onrender.com";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!response.ok) {
    throw new Error(`Request to ${path} failed with status ${response.status}`);
  }
  return response.json();
}

export async function listUserExperiments(_userEmail) {
  const data = await request("/api/experiments");
  return data.experiments || [];
}

export async function loadExperiment(experimentId, _userEmail) {
  return request(`/api/experiments/${encodeURIComponent(experimentId)}`);
}

export async function deleteExperiment(experimentId, _userEmail) {
  try {
    await request(`/api/experiments/${encodeURIComponent(experimentId)}`, {
      method: "DELETE",
    });
    return true;
  } catch (error) {
    console.error("Failed to delete experiment:", error);
    return false;
  }
}
