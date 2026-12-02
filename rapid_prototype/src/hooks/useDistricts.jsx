import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { useAuthFetch } from "./useAuthFetch";
import { DISTRICTS as STATIC_DISTRICTS } from "../data/districts";

const toApiShape = (d) => ({ ...d, name: d.name ?? d.label });

function favoritesKey(userId) {
  return `sa_favorite_districts_${userId ?? "anonymous"}`;
}

function loadFavorites(userId) {
  try {
    return new Set(JSON.parse(localStorage.getItem(favoritesKey(userId)) ?? "[]"));
  } catch {
    return new Set();
  }
}

function saveFavorites(set, userId) {
  localStorage.setItem(favoritesKey(userId), JSON.stringify([...set]));
}

const DistrictsContext = createContext({
  districts: [],
  navDistricts: [],
  favorites: new Set(),
  toggleFavorite: () => {},
  addDistrict: async () => {},
  updateDistrict: async () => {},
  deleteDistrict: async () => {},
  loading: false,
});

export function DistrictsProvider({ children }) {
  const { isAuthenticated, user } = useAuth0();
  const userId = user?.sub ?? null;
  const authFetch = useAuthFetch();
  const [districts, setDistricts] = useState(() => STATIC_DISTRICTS.map(toApiShape));
  const [loading, setLoading] = useState(false);
  const [favorites, setFavorites] = useState(() => loadFavorites(userId));

  useEffect(() => {
    setFavorites(loadFavorites(userId));
  }, [userId]);

  const fetchDistricts = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await authFetch("/api/districts");
      const data = await res.json();
      if (data.ok && data.districts.length > 0) setDistricts(data.districts);
    } catch (e) {
      console.error("Failed to fetch districts:", e);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authFetch]);

  useEffect(() => { fetchDistricts(); }, [fetchDistricts]);

  const toggleFavorite = (slug) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      saveFavorites(next, userId);
      return next;
    });
  };

  const navDistricts = districts.filter((d) => favorites.has(d.slug));

  const addDistrict = async (name, location = "", blurb = "") => {
    const res = await authFetch("/api/districts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), location, blurb }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Failed to create district");
    setDistricts((prev) => [...prev, data.district].sort((a, b) => a.name.localeCompare(b.name)));
    return data.district;
  };

  const updateDistrict = async (slug, { name, location, blurb }) => {
    const res = await authFetch(`/api/districts/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, location, blurb }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Failed to update district");
    setDistricts((prev) =>
      prev.map((d) => (d.slug === slug ? { ...d, ...data.district } : d))
        .sort((a, b) => a.name.localeCompare(b.name))
    );
    return data.district;
  };

  const deleteDistrict = async (slug) => {
    const res = await authFetch(`/api/districts/${encodeURIComponent(slug)}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error ?? "Failed to delete district");
    }
    setDistricts((prev) => prev.filter((d) => d.slug !== slug));
    setFavorites((prev) => {
      const next = new Set(prev);
      next.delete(slug);
      saveFavorites(next, userId);
      return next;
    });
  };

  return (
    <DistrictsContext.Provider value={{ districts, navDistricts, favorites, toggleFavorite, addDistrict, updateDistrict, deleteDistrict, loading, refetch: fetchDistricts }}>
      {children}
    </DistrictsContext.Provider>
  );
}

export function useDistricts() {
  return useContext(DistrictsContext);
}
