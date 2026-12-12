/**
 * endpoints.js — one function per backend route.
 * Pages call these instead of writing URLs everywhere.
 */
import { request } from "./client";

export const authApi = {
  register: (data) => request("/auth/register", { method: "POST", body: data }),
  login: (username, password) => request("/auth/login", { method: "POST", body: { username, password } }),
  me: () => request("/auth/me"),
  updateMe: (changes) => request("/auth/me", { method: "PATCH", body: changes }),
};

export const metaApi = {
  get: () => request("/meta"),
};

export const feedApi = {
  next: (excludeIds = [], limit = 8) =>
    request(`/feed?limit=${limit}&exclude=${encodeURIComponent(excludeIds.join(","))}`),
  interact: (itemId, kind) => request(`/feed/${itemId}/interact`, { method: "POST", body: { kind } }),
  liked: () => request("/feed/liked"),
};

export const booksApi = {
  list: () => request("/books"),
  chapter: (bookId, number) => request(`/books/${bookId}/chapters/${number}`),
};

export const friendsApi = {
  list: () => request("/friends"),
  requests: () => request("/friends/requests"),
  send: (username) => request("/friends/requests", { method: "POST", body: { username } }),
  accept: (id) => request(`/friends/requests/${id}/accept`, { method: "POST" }),
  decline: (id) => request(`/friends/requests/${id}/decline`, { method: "POST" }),
  remove: (userId) => request(`/friends/${userId}`, { method: "DELETE" }),
};
