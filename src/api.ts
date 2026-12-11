import { Dispatch, SetStateAction, useCallback, useEffect, useState } from "react";

export type Row = Record<string, any>;

export type StudentSettings = {
  publicProfileVisible?: boolean;
  hideFromLeaderboard?: boolean;
  anonymousLeaderboard?: boolean;
  showEmail?: boolean;
  showPhone?: boolean;
  showCourseStatsOnProfile?: boolean;
  showCredentialsOnProfile?: boolean;
  openToWork?: boolean;
  hideFromPublicDirectory?: boolean;
  courseNotifications?: boolean;
  dailyStudyReminder?: boolean;
};

export type User = {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  photo: string;
  skills: string[];
  experience: string;
  portfolio: string;
  social: Record<string, string>;
  position: string;
  department: string;
  status: string;
  role: string;
  joined: string;
  company?: string;
  address?: string;
  managerId?: string;
  perms?: Record<string, string>;
  courseMentorOnly?: boolean;
  loginHistory?: Row[];
  showOnSite?: boolean;
  bio?: string;
  firstName?: string;
  lastName?: string;
  page?: Row;
  profileSlug?: string;
  whatsapp?: string;
  cvUrl?: string;
  publicProfileStatus?: "none" | "pending" | "approved" | "rejected" | string;
  publicProfileRequestedAt?: string;
  publicProfileAppliedAt?: string;
  publicProfileReviewedAt?: string;
  publicProfileReviewedBy?: string;
  publicProfileNote?: string;
  studentSettings?: StudentSettings;
  experiences?: { id?: string; role: string; company: string; period: string; location?: string; summary?: string }[];
  projects?: {
    id?: string;
    title: string;
    headline?: string;
    tech: string;
    image?: string;
    liveUrl?: string;
    repoUrl?: string;
    role?: string;
    timeline?: string;
    summary?: string;
    features?: string[];
  }[];
  education?: { id?: string; degree: string; institution: string; period: string; grade?: string }[];
  certificates?: { id?: string; title: string; issuer: string; year: string; credentialUrl?: string; image?: string }[];
  streak?: {
    currentStreak: number;
    longestStreak: number;
    totalActiveDays: number;
    totalActivities: number;
    activeToday: boolean;
    calendar: Record<string, number>;
  };
};

export type Notice = {
  id: string;
  title: string;
  body: string;
  kind: "notice" | "announcement";
  pinned?: boolean;
  date: string;
  author: string;
};

export type Application = {
  id: string;
  ref?: string;
  photo?: string;
  name: string;
  email: string;
  phone: string;
  city?: string;
  gender?: string;
  department: string;
  position: string;
  jobType?: string;
  availability?: string;
  expectedSalary?: string;
  experience: string;
  lastCompany?: string;
  education?: string;
  skills: string;
  cv: string;
  portfolio?: string;
  github?: string;
  linkedin?: string;
  facebook?: string;
  why: string;
  message?: string;
  status: string;
  date: string;
};

export type Contact = {
  id: string;
  name: string;
  email: string;
  message: string;
  date: string;
};

export type Settings = {
  siteName: string;
  tagline: string;
  email: string;
  phone: string;
  address: string;
  hours?: string;
  facebook?: string;
  linkedin?: string;
  github?: string;
  whatsapp?: string;
};

let memoryToken = "";

type AuthListener = () => void;
const authListeners = new Set<AuthListener>();

export const emitAuthChange = () => {
  for (const fn of authListeners) fn();
};

export const setToken = (tok: string) => {
  memoryToken = tok || "";
};

export const getToken = () => memoryToken;

export function safeHref(raw?: string): string {
  const s = String(raw ?? "").trim();
  if (!s) return "";
  if (s.startsWith("#")) return s;
  try {
    const u = new URL(s);
    if (u.protocol === "http:" || u.protocol === "https:" || u.protocol === "mailto:" || u.protocol === "tel:") {
      return s;
    }
  } catch {
    // invalid URL
  }
  return "";
}

export function safeImg(raw?: string): string {
  const s = String(raw ?? "").trim();
  if (!s) return "";
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.protocol === "http:" || u.protocol === "https:") return s;
  } catch {
    // invalid URL
  }
  return "";
}

export type ToastItem = { id: number; kind: "ok" | "err"; text: string };
type ToastListener = (items: ToastItem[]) => void;
let toasts: ToastItem[] = [];
let toastSeq = 1;
const toastListeners = new Set<ToastListener>();

function emitToasts() {
  for (const fn of toastListeners) fn(toasts);
}

export function pushToast(kind: "ok" | "err", text: string) {
  const id = toastSeq++;
  toasts = [...toasts, { id, kind, text }].slice(-4);
  emitToasts();
  window.setTimeout(() => {
    dismissToast(id);
  }, 4200);
}

export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emitToasts();
}

export const toastOk = (text: string) => pushToast("ok", text);
export const toastErr = (text: string) => pushToast("err", text);

export function useToasts(): ToastItem[] {
  const [items, setItems] = useState<ToastItem[]>(toasts);
  useEffect(() => {
    toastListeners.add(setItems);
    return () => {
      toastListeners.delete(setItems);
    };
  }, []);
  return items;
}

const RAW_API_BASE = String(import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");

export function apiUrl(path: string): string {
  return `${RAW_API_BASE}/api${path}`;
}

export function resolveApiMediaUrl(rawUrl?: string): string {
  const s = String(rawUrl ?? "").trim();
  if (!s) return "";
  if (s.startsWith("/api/") && RAW_API_BASE) {
    return `${RAW_API_BASE}${s}`;
  }
  return s;
}

export async function api<T = any>(path: string, method = "GET", body?: unknown): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }
  const r = await fetch(apiUrl(path), {
    method,
    cache: "no-store",
    credentials: RAW_API_BASE ? "include" : "same-origin",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const ct = r.headers.get("content-type") || "";
  if (r.ok && ct.includes("text/html")) {
    throw new Error("Unexpected server response.");
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? "Something went wrong.");
  return j as T;
}

export function useLoad<T>(path: string, init: T): [T, () => Promise<void>, Dispatch<SetStateAction<T>>] {
  const [data, setData] = useState<T>(init);
  const reload = useCallback(() => {
    if (!path) return Promise.resolve();
    return api<T>(path)
      .then((res) => {
        if (res !== undefined && res !== null) setData(res);
      })
      .catch(() => {});
  }, [path]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return [data, reload, setData];
}

export function useSessionUser(): { user: User | null; loading: boolean; refresh: () => void } {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    api<User>("/me")
      .then((u) => setUser(u))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
    authListeners.add(refresh);
    return () => {
      authListeners.delete(refresh);
    };
  }, [refresh]);

  return { user, loading, refresh };
}

export const can = (u: User | null | undefined, module: string, action: string) =>
  !!u && (u.role === "super_admin" || (u.perms?.[module] ?? "").includes(action));
