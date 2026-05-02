import axios from "axios";
import { getSession } from "next-auth/react";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

// Interceptor: agrega el JWT en cada request automáticamente
api.interceptors.request.use(async (config) => {
  const session = await getSession();
  if (session?.backendToken) {
    config.headers.Authorization = `Bearer ${session.backendToken}`;
  }
  return config;
});

// Tickets
export const ticketsApi = {
  getAll: (params?: Record<string, string>) =>
    api.get("/api/tickets/", { params }).then((r) => r.data),
  getOne: (id: string) =>
    api.get(`/api/tickets/${id}`).then((r) => r.data),
  create: (data: object) =>
    api.post("/api/tickets/", data).then((r) => r.data),
  update: (id: string, data: object) =>
    api.patch(`/api/tickets/${id}`, data).then((r) => r.data),
  delete: (id: string) =>
    api.delete(`/api/tickets/${id}`).then((r) => r.data),
};

// Comments
export const commentsApi = {
  getAll: (ticketId: string) =>
    api.get(`/api/tickets/${ticketId}/comments/`).then((r) => r.data),
  create: (ticketId: string, content: string) =>
    api.post(`/api/tickets/${ticketId}/comments/`, { content }).then((r) => r.data),
  delete: (ticketId: string, commentId: string) =>
    api.delete(`/api/tickets/${ticketId}/comments/${commentId}`).then((r) => r.data),
};

// Attachments
export const attachmentsApi = {
  getAll: (ticketId: string) =>
    api.get(`/api/tickets/${ticketId}/attachments/`).then((r) => r.data),
  upload: (ticketId: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post(`/api/tickets/${ticketId}/attachments/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }).then((r) => r.data);
  },
  download: (ticketId: string, attachmentId: string, filename: string) =>
    api.get(`/api/tickets/${ticketId}/attachments/${attachmentId}/download`, {
      responseType: "blob",
    }).then((r) => {
      const url = window.URL.createObjectURL(new Blob([r.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);
    }),
  delete: (ticketId: string, attachmentId: string) =>
    api.delete(`/api/tickets/${ticketId}/attachments/${attachmentId}`).then((r) => r.data),
};

// Notifications
export const notificationsApi = {
  getAll: () =>
    api.get("/api/notifications/").then((r) => r.data),
  getUnreadCount: () =>
    api.get("/api/notifications/unread-count").then((r) => r.data),
  markAsRead: (id: string) =>
    api.patch(`/api/notifications/${id}/read`).then((r) => r.data),
  markAllAsRead: () =>
    api.patch("/api/notifications/read-all").then((r) => r.data),
};

// Users
export const usersApi = {
  getMe: () => api.get("/api/users/me").then((r) => r.data),
  getAll: () => api.get("/api/users/").then((r) => r.data),
};

export const auditApi = {
  getAll: (ticketId: string) =>
    api.get(`/api/tickets/${ticketId}/audit/`).then((r) => r.data),
};

export const metaApi = {
  getTicketOptions: () =>
    api.get("/api/tickets/meta/options").then((r) => r.data),
};

export default api;