import { useCallback } from "react";
import { useAuth0 } from "@auth0/auth0-react";

export function useAuthFetch() {
  const { getAccessTokenSilently } = useAuth0();

  return useCallback(
    async (url, options = {}) => {
      let token;
      try {
        token = await getAccessTokenSilently({
          authorizationParams: { audience: "https://solutions-architecture-api" },
        });
      } catch (err) {
        console.error("useAuthFetch: failed to get access token", err);
        throw err;
      }
      if (!token) {
        throw new Error("useAuthFetch: getAccessTokenSilently returned no token");
      }
      return fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${token}`,
        },
      });
    },
    [getAccessTokenSilently]
  );
}
