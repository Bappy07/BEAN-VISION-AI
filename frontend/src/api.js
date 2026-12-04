import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://bean-vision-ai-api.onrender.com";

const api = axios.create({
  baseURL: API_BASE_URL,
  // 120s to tolerate Render free-tier cold starts (service wake + model load).
  timeout: 120000,
});

export const getModelStatus = () => api.get("/api/model/status").then((r) => r.data);

export const predictImage = (file, model = "resnet50") => {
  const form = new FormData();
  form.append("file", file);
  return api.post("/api/predict", form, { params: { model } }).then((r) => r.data);
};
