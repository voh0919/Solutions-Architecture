import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { useAuthFetch } from "../hooks/useAuthFetch";
import { DISTRICTS } from "../data/districts";

const DistrictsContext = createContext({ districts: DISTRICTS, refetch: () => {} });

export function DistrictsProvider({ children }) {
  const [districts, setDistricts] = useState(DISTRICTS);
  const { isAuthenticated } = useAuth0();
  const authFetch = useAuthFetch();

  const fetchDistricts = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await authFetch("/api/districts");
      const data = await res.json();
      if (data.ok && data.districts.length > 0) {
        setDistricts(data.districts.map((d) => ({ slug: d.slug, label: d.name.toUpperCase(), ...d })));
      }
    } catch (e) {
      console.error("Failed to fetch districts", e);
    }
  }, [isAuthenticated, authFetch]);

  useEffect(() => { fetchDistricts(); }, [fetchDistricts]);

  return (
    <DistrictsContext.Provider value={{ districts, refetch: fetchDistricts }}>
      {children}
    </DistrictsContext.Provider>
  );
}

export const useDistricts = () => useContext(DistrictsContext);
