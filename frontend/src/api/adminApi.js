import axiosInstance from "./axiosInstance";

/**
 * Extract a human-readable error message from an Axios error.
 */
export const getApiErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

// -------------------- AUTH --------------------
export const authApi = {
  login: async (credentials) => {
    const { data } = await axiosInstance.post("/auth/login", credentials);
    return data;
  },
  logout: async () => {
    const { data } = await axiosInstance.post("/auth/logout");
    return data;
  },
  getCurrentUser: async () => {
    const { data } = await axiosInstance.get("/auth/me");
    return data;
  },
  verifyAdmin: async () => {
    const { data } = await axiosInstance.get("/auth/admin");
    return data;
  },
};

// -------------------- PRODUCTS --------------------
export const productApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get("/products");
    return data;
  },
  getById: async (id) => {
    const { data } = await axiosInstance.get(`/products/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await axiosInstance.post("/products", payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await axiosInstance.put(`/products/${id}`, payload);
    return data;
  },
  delete: async (id) => {
    const { data } = await axiosInstance.delete(`/products/${id}`);
    return data;
  },
};

// -------------------- CATEGORIES --------------------
export const categoryApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get("/categories");
    return data;
  },
  getById: async (id) => {
    const { data } = await axiosInstance.get(`/categories/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await axiosInstance.post("/categories", payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await axiosInstance.put(`/categories/${id}`, payload);
    return data;
  },
  delete: async (id) => {
    const { data } = await axiosInstance.delete(`/categories/${id}`);
    return data;
  },
};

// -------------------- COLLECTIONS --------------------
export const collectionApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get("/collections");
    return data;
  },
  getById: async (id) => {
    const { data } = await axiosInstance.get(`/collections/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await axiosInstance.post("/collections", payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await axiosInstance.put(`/collections/${id}`, payload);
    return data;
  },
  delete: async (id) => {
    const { data } = await axiosInstance.delete(`/collections/${id}`);
    return data;
  },
};

// -------------------- ORDERS --------------------
export const orderApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get("/orders");
    return data;
  },
  getById: async (id) => {
    const { data } = await axiosInstance.get(`/orders/${id}`);
    return data;
  },
  updateStatus: async (id, status) => {
    const { data } = await axiosInstance.patch(`/orders/${id}/status`, { status });
    return data;
  },
};
