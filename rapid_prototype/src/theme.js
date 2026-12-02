import { createTheme } from "@mui/material/styles";

// Archivo: a grotesque with a width axis. Headings run semi-condensed, like the
// lettering on a drawing sheet; body text stays at normal width.
const FONT = '"Archivo", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const DISPLAY = { fontStretch: "87.5%" };
const ORANGE = "#f28c18";

// One theme for the whole app. Colors that change with light/dark mode come
// from the CSS variables in index.css, so components and sx props stay in sync.
export function buildTheme(mode = "light") {
  const dark = mode === "dark";
  return createTheme({
    palette: {
      mode,
      primary: { main: ORANGE, dark: "#e07d10", contrastText: "#1d1305" },
      error: { main: dark ? "#ef5350" : "#d32f2f" },
      background: {
        default: dark ? "#121315" : "#f5f5f3",
        paper: dark ? "#1d1e21" : "#ffffff",
      },
      text: {
        primary: dark ? "#f3f3f4" : "#17181b",
        secondary: dark ? "rgba(243,243,244,0.7)" : "rgba(23,24,27,0.68)",
      },
      divider: dark ? "rgba(255,255,255,0.09)" : "rgba(23,24,27,0.10)",
    },
    shape: { borderRadius: 4 },
    typography: {
      fontFamily: FONT,
      fontWeightMedium: 500,
      h1: { ...DISPLAY, fontWeight: 700, letterSpacing: "-0.02em" },
      h2: { ...DISPLAY, fontWeight: 700, letterSpacing: "-0.02em" },
      h3: { ...DISPLAY, fontWeight: 700, letterSpacing: "-0.015em" },
      h4: { ...DISPLAY, fontWeight: 700, letterSpacing: "-0.015em" },
      h5: { fontWeight: 600, letterSpacing: "-0.01em" },
      h6: { fontWeight: 600, letterSpacing: "-0.005em" },
      button: { fontWeight: 600, letterSpacing: 0, textTransform: "none" },
      overline: { fontWeight: 600, letterSpacing: "0.06em" },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: { body: { fontFamily: FONT } },
      },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: "none" } },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 8, textTransform: "none", letterSpacing: 0, fontWeight: 600, boxShadow: "none", "&:hover": { boxShadow: "none" } },
          textPrimary: { color: "var(--sa-accent-text)" },
          outlinedPrimary: { color: "var(--sa-accent-text)", borderColor: "rgba(242,140,24,0.55)" },
          sizeSmall: { padding: "4px 12px" },
          sizeMedium: { padding: "7px 16px" },
        },
      },
      MuiIconButton: {
        styleOverrides: { root: { borderRadius: 8 } },
      },
      MuiTab: {
        styleOverrides: {
          root: { textTransform: "none", letterSpacing: 0, fontWeight: 600, fontSize: 14, minHeight: 48 },
        },
      },
      MuiTabs: {
        styleOverrides: { indicator: { height: 2, borderRadius: 2 } },
      },
      MuiTableCell: {
        styleOverrides: {
          root: { borderColor: "var(--sheet-border)", fontVariantNumeric: "tabular-nums" },
          head: { fontWeight: 600 },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 14, border: "1px solid var(--sa-border)", boxShadow: dark ? "0 24px 48px rgba(0,0,0,0.55)" : "0 24px 48px rgba(16,24,40,0.14)" },
        },
      },
      MuiDialogTitle: {
        styleOverrides: { root: { fontWeight: 600, fontSize: 18, letterSpacing: "-0.01em" } },
      },
      MuiMenu: {
        styleOverrides: {
          paper: { borderRadius: 10, border: "1px solid var(--sa-border)", boxShadow: dark ? "0 12px 32px rgba(0,0,0,0.5)" : "0 12px 32px rgba(16,24,40,0.12)" },
        },
      },
      MuiMenuItem: {
        styleOverrides: { root: { fontSize: 14, borderRadius: 6, margin: "2px 6px" } },
      },
      MuiOutlinedInput: {
        styleOverrides: { root: { borderRadius: 8 } },
      },
      MuiTooltip: {
        styleOverrides: { tooltip: { fontSize: 12, fontWeight: 500, borderRadius: 6, padding: "6px 10px" } },
      },
      MuiListItemText: {
        styleOverrides: { primary: { fontSize: 14 } },
      },
      MuiChip: {
        styleOverrides: { root: { fontWeight: 600, borderRadius: 999 } },
      },
    },
  });
}

export const theme = buildTheme("light");
