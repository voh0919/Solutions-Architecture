import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, useNavigate } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { Auth0Provider } from "@auth0/auth0-react";

import App from "./App.jsx";
import { theme } from "./theme";
import "./index.css";

function Auth0ProviderWithNavigate({ children }) {
  const navigate = useNavigate();
  return (
    <Auth0Provider
      domain="dev-75uw0rwfxppedu43.us.auth0.com"
      clientId="bOueNzzQF1yrke1ybZJaFE3sWFQdDS3S"
      authorizationParams={{
        redirect_uri: window.location.origin + "/home",
        audience: "https://solutions-architecture-api",
      }}
      useRefreshTokens={true}
      cacheLocation="localstorage"
      onRedirectCallback={(appState) =>
        navigate(appState?.returnTo ?? "/home", { replace: true })
      }
    >
      {children}
    </Auth0Provider>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Auth0ProviderWithNavigate>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <App />
        </ThemeProvider>
      </Auth0ProviderWithNavigate>
    </BrowserRouter>
  </React.StrictMode>
);
