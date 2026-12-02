import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { createTheme } from "@mui/material/styles";

const ColorModeContext = createContext({ mode: "dark", toggleColorMode: () => {} });

export function useColorMode() {
  return useContext(ColorModeContext);
}

function buildTheme(mode) {
  return createTheme({
    palette: {
      mode,
      primary: { main: "#f28c18" },
      background: {
        default: mode === "dark" ? "#1f1f1f" : "#f0f0f0",
        paper: mode === "dark" ? "#2b2b2b" : "#ffffff",
      },
    },
    typography: {
      fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial",
    },
  });
}

export function ColorModeProvider({ children }) {
  const [mode, setMode] = useState(
    () => localStorage.getItem("colorMode") ?? "dark"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", mode);
  }, [mode]);

  const toggleColorMode = () => {
    setMode((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("colorMode", next);
      return next;
    });
  };

  const theme = useMemo(() => buildTheme(mode), [mode]);

  return (
    <ColorModeContext.Provider value={{ mode, toggleColorMode }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
}
