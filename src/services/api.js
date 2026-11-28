// API Service - Backend communication layer
import axios from "axios";
import { getIdToken } from "./auth";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

// Create axios instance
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
});

// Request interceptor: attach Firebase ID token to every request
api.interceptors.request.use(async (config) => {
  const token = await getIdToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle global errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API Error:", error.response?.data || error.message);
    return Promise.reject(error);
  }
);

/**
 * Upload an image and get breed prediction
 */
export const predictBreed = async (imageFile) => {
  const formData = new FormData();
  formData.append("file", imageFile);
  const response = await api.post("/api/predict/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

/**
 * Send a base64 image frame for real-time prediction
 * @param {string} imageB64 - base64 data URI (data:image/jpeg;base64,...)
 */
export const realtimePredict = async (imageB64, options = {}) => {
  const response = await api.post(
    "/api/realtime-predict/",
    { image_b64: imageB64, breed_hint: options.breedHint || undefined },
    {
      params: options.save ? { save: true } : undefined,
    }
  );
  return response.data;
};

/**
 * Send a voice/text query to the AI assistant
 * @param {{ text, language, breed, confidence }} payload
 */
export const voiceQuery = async (payload) => {
  const response = await api.post("/api/voice-query/", payload);
  return response.data;
};

/**
 * Fetch prediction history for the current user
 */
export const getPredictionHistory = async (params) => {
  const response = await api.get("/api/history/", { params });
  return response.data;
};

/** Add clearly labelled records for exercising the local demo workspace. */
export const seedSamplePredictions = async () => {
  const response = await api.post("/api/history/sample-data");
  return response.data;
};

/**
 * Get a single prediction record by ID
 */
export const getPredictionById = async (id) => {
  const response = await api.get(`/api/history/${id}`);
  return response.data;
};

/**
 * Record whether a prediction was correct
 */
export const submitPredictionFeedback = async (id, isCorrect, correctBreed = null) => {
  const response = await api.post(`/api/history/${id}/feedback`, {
    is_correct: isCorrect,
    correct_breed: correctBreed,
  });
  return response.data;
};

/**
 * Sync the signed-in user with the backend.
 */
export const syncUser = async (user) => {
  const response = await api.post("/api/auth/sync", {
    displayName: user?.displayName ?? null,
    photoURL: user?.photoURL ?? null,
  });
  return response.data;
};

/**
 * Breeds the loaded model can actually predict, with their info cards
 */
export const getBreeds = async () => {
  const response = await api.get("/api/breeds");
  return response.data;
};

/**
 * Backend + model status.
 */
export const getHealth = async () => {
  const response = await api.get("/health");
  return response.data;
};

/**
 * Delete a prediction record from history
 */
export const deletePrediction = async (id) => {
  await api.delete(`/api/history/${id}`);
};

/**
 * Fetch user analytics
 */
export const getUserAnalytics = async () => {
  const response = await api.get("/api/analytics/user");
  return response.data;
};

/**
 * Fetch admin dashboard statistics (includes breed distribution + daily counts)
 */
export const getAdminStats = async () => {
  const response = await api.get("/api/admin/stats");
  return response.data;
};

/**
 * Fetch all users list (admin-only)
 */
export const getAdminUsers = async () => {
  const response = await api.get("/api/admin/users");
  return response.data;
};

/**
 * Fetch training dataset manifest & per-breed image counts
 */
export const getDatasetSummary = async () => {
  const response = await api.get("/api/dataset");
  return response.data;
};

/**
 * Fetch breed-verified marketplace listings
 */
export const getMarketplaceListings = async () => {
  const response = await api.get("/api/marketplace");
  return response.data;
};

/**
 * Create a new scan-verified marketplace listing
 */
export const createMarketplaceListing = async (payload) => {
  const response = await api.post("/api/marketplace", payload);
  return response.data;
};

/**
 * Subscribe to real-time server events (predictions, live scans, marketplace updates)
 */
export const subscribeRealtimeStream = (handlersOrCallback = {}) => {
  if (typeof window === "undefined" || typeof EventSource === "undefined") {
    return () => {};
  }
  const isFn = typeof handlersOrCallback === "function";
  const handlers = isFn ? {} : handlersOrCallback;
  const emit = (type, payload) => {
    if (isFn) {
      handlersOrCallback({ type, data: payload });
    }
  };

  const source = new EventSource(`${BASE_URL}/api/realtime-stream`);
  source.addEventListener("connected", (e) => {
    try {
      const parsed = JSON.parse(e.data);
      handlers.onConnected?.(parsed);
      emit("connected", parsed);
    } catch {
      /* ignore parse error */
    }
  });
  source.addEventListener("prediction", (e) => {
    try {
      const parsed = JSON.parse(e.data);
      handlers.onPrediction?.(parsed);
      emit("prediction", parsed);
    } catch {
      /* ignore parse error */
    }
  });
  source.addEventListener("realtime_scan", (e) => {
    try {
      const parsed = JSON.parse(e.data);
      handlers.onRealtimeScan?.(parsed);
      emit("realtime_scan", parsed);
    } catch {
      /* ignore parse error */
    }
  });
  source.addEventListener("marketplace_listing", (e) => {
    try {
      const parsed = JSON.parse(e.data);
      handlers.onMarketplaceListing?.(parsed);
      emit("marketplace_listing", parsed);
    } catch {
      /* ignore parse error */
    }
  });
  return () => source.close();
};

export default api;
