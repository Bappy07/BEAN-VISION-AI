import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000",
  timeout: 30000,
});

export const getModelStatus = () => api.get("/api/model/status").then((r) => r.data);

export const predictImage = (file, model = "resnet50") => {
  const form = new FormData();
  form.append("file", file);
  return api.post("/api/predict", form, { params: { model } }).then((r) => r.data);
};
