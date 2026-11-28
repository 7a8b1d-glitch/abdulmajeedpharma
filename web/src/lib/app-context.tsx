import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, getDeviceId } from "./api";
import type { DrugSummary } from "./types";

type Theme = "light" | "dark";

interface Toast {
  id: number;
  message: string;
  tone: "success" | "error";
}

interface AppState {
  theme: Theme;
  toggleTheme: () => void;
  favorites: DrugSummary[];
  favoriteSlugs: Set<string>;
  toggleFavorite: (drug: DrugSummary) => Promise<void>;
  favoritesLoading: boolean;
  toast: Toast | null;
  notify: (message: string, tone?: Toast["tone"]) => void;
  deviceId: string;
}

const AppCtx = createContext<AppState | null>(null);
const THEME_KEY = "aph.theme";

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === "light" || stored === "dark") return stored;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  const [favorites, setFavorites] = useState<DrugSummary[]>([]);
  const [favoritesLoading, setFavoritesLoading] = useState(true);
  const [toast, setToast] = useState<Toast | null>(null);
  const deviceId = useMemo(getDeviceId, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    let alive = true;
    api
      .favorites(deviceId)
      .then((items) => alive && setFavorites(items))
      .catch(() => undefined)
      .finally(() => alive && setFavoritesLoading(false));
    return () => {
      alive = false;
    };
  }, [deviceId]);

  const notify = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => setToast((cur) => (cur?.id === id ? null : cur)), 2400);
  }, []);

  const toggleTheme = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);

  const toggleFavorite = useCallback(
    async (drug: DrugSummary) => {
      const isFav = favorites.some((f) => f.slug === drug.slug);
      // optimistic update
      setFavorites((prev) => (isFav ? prev.filter((f) => f.slug !== drug.slug) : [drug, ...prev]));
      notify(isFav ? "أُزيل من المفضلة" : "أُضيف إلى المفضلة");
      try {
        await api.toggleFavorite(deviceId, drug.slug);
      } catch {
        setFavorites((prev) => (isFav ? [drug, ...prev] : prev.filter((f) => f.slug !== drug.slug)));
        notify("تعذر تحديث المفضلة", "error");
      }
    },
    [deviceId, favorites, notify]
  );

  const favoriteSlugs = useMemo(() => new Set(favorites.map((f) => f.slug)), [favorites]);

  const value: AppState = {
    theme,
    toggleTheme,
    favorites,
    favoriteSlugs,
    toggleFavorite,
    favoritesLoading,
    toast,
    notify,
    deviceId,
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
