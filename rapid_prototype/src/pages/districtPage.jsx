import { useMemo, useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";

import Box from "@mui/material/Box";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Typography from "@mui/material/Typography";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";

import { useDistricts } from "../hooks/useDistricts";

import ProjectHome from "./projectHome";
import FacilitiesAudit from "./facilitiesAudit";
import PreRef from "./preRef";
import PostRef from "./postRef";

// The three work sections are a real sequence: the audit feeds Pre-Referendum,
// which feeds Post-Referendum. Their tabs carry step numbers to say so.
const VIEW_TABS = [
  { value: "home",       label: "Overview",         icon: <HomeOutlinedIcon sx={{ fontSize: 16 }} /> },
  { value: "facilities", label: "Facilities audit", step: 1 },
  { value: "pre",        label: "Pre-referendum",   step: 2 },
  { value: "post",       label: "Post-referendum",  step: 3 },
];

export default function DistrictPage() {
  const { district } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { districts } = useDistricts();

  const districtMeta = districts.find((d) => d.slug === district);
  const districtLabel = districtMeta?.name ?? district.replace(/-/g, " ").toUpperCase();

  const titleCells = [
    ["Location", districtMeta?.location],
    ["Grades", districtMeta?.gradeRange],
    ["Students", districtMeta?.studentCount],
  ].filter(([, v]) => v && String(v).trim());

  const view = searchParams.get("view") || "home";

  const tabValue = useMemo(() => {
    const ok = VIEW_TABS.some((t) => t.value === view);
    return ok ? view : "home";
  }, [view]);

  useEffect(() => {
    const tabLabel = VIEW_TABS.find((t) => t.value === tabValue)?.label;
    const base = "Solutions Arch Contract Manager";
    if (tabValue === "home") {
      document.title = `${districtLabel} | ${base}`;
    } else {
      document.title = `${districtLabel} | ${tabLabel} | ${base}`;
    }
    return () => { document.title = base; };
  }, [districtLabel, tabValue]);

  const setView = (nextView) => {
    const next = new URLSearchParams(searchParams);
    if (nextView === "home") next.delete("view");
    else next.set("view", nextView);
    setSearchParams(next, { replace: true });
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>

      {/* Title block: like the ruled box on a drawing sheet */}
      <Box
        component="header"
        sx={{ bgcolor: "var(--sa-card)", borderRadius: 2, boxShadow: "var(--sa-shadow)", overflow: "hidden" }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) auto" },
            borderBottom: "1px solid var(--sa-border)",
          }}
        >
          <Box sx={{ px: { xs: 2.5, md: 4 }, py: { xs: 2.5, md: 3 }, display: "flex", alignItems: "center", minWidth: 0 }}>
            <Typography
              component="h1"
              className="sa-display"
              sx={{
                color: "var(--sa-text)",
                fontWeight: 700,
                fontSize: { xs: 26, md: 34 },
                lineHeight: 1.1,
                letterSpacing: "-0.015em",
              }}
            >
              {districtLabel}
            </Typography>
          </Box>

          {titleCells.length > 0 && (
            <Box
              component="dl"
              sx={{
                m: 0,
                display: "grid",
                gridTemplateColumns: `repeat(${titleCells.length}, auto)`,
                borderTop: { xs: "1px solid var(--sa-border)", md: "none" },
              }}
            >
              {titleCells.map(([term, value], i) => (
                <Box
                  key={term}
                  sx={{
                    px: { xs: 2.5, md: 3 },
                    py: { xs: 1.5, md: 2.25 },
                    borderLeft: { xs: i === 0 ? "none" : "1px solid var(--sa-border)", md: "1px solid var(--sa-border)" },
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                  }}
                >
                  <Box component="dt" sx={{ fontSize: 12, color: "var(--sa-text-muted)" }}>{term}</Box>
                  <Box
                    component="dd"
                    sx={{
                      m: 0,
                      mt: 0.25,
                      fontSize: 15,
                      fontWeight: 500,
                      color: "var(--sa-text)",
                      fontVariantNumeric: "tabular-nums",
                      maxWidth: { md: 260 },
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                    title={value}
                  >
                    {value}
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </Box>

        <Tabs
          value={tabValue}
          onChange={(_, next) => setView(next)}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="District sections"
          TabIndicatorProps={{ style: { backgroundColor: "#f28c18", height: 2 } }}
          sx={{
            minHeight: 48,
            "& .MuiTab-root": {
              color: "var(--sa-text-dim)",
              fontWeight: 600,
              letterSpacing: 0,
              fontSize: 14,
              minHeight: 48,
              py: 1,
              px: 2,
              gap: 1,
              "&:hover": { color: "var(--sa-text)" },
              "&.Mui-selected": { color: "var(--sa-text)" },
            },
            "& .MuiTab-root.overviewTab": {
              px: { xs: 2.5, md: 4 },
              borderRight: "1px solid var(--sa-border)",
              mr: 1,
              "&.Mui-selected svg": { color: "var(--sa-accent-text)" },
            },
            "& .stepNo": {
              width: 20,
              height: 20,
              borderRadius: "50%",
              display: "inline-grid",
              placeItems: "center",
              fontSize: 12,
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
              border: "1px solid var(--sa-input-border)",
              color: "var(--sa-text-muted)",
            },
            "& .Mui-selected .stepNo": { bgcolor: "#f28c18", borderColor: "#f28c18", color: "var(--sa-on-accent)" },
            "& .stepSep": { color: "var(--sa-text-muted)", fontSize: 16, lineHeight: 1, ml: 1.5, fontWeight: 400 },
            "& .MuiTabScrollButton-root": { color: "var(--sa-text-dim)" },
          }}
        >
          {VIEW_TABS.map((t) =>
            t.step ? (
              <Tab
                key={t.value}
                value={t.value}
                aria-label={`Step ${t.step}: ${t.label}`}
                label={
                  <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 1 }}>
                    <span className="stepNo" aria-hidden="true">{t.step}</span>
                    {t.label}
                    {t.step < 3 && <span className="stepSep" aria-hidden="true">›</span>}
                  </Box>
                }
              />
            ) : (
              <Tab key={t.value} value={t.value} label={t.label} icon={t.icon} iconPosition="start" className="overviewTab" />
            )
          )}
        </Tabs>
      </Box>

      {/* Section content */}
      {tabValue === "home" && (
        <ProjectHome districtSlug={district} onSelect={(next) => setView(next)} />
      )}
      {tabValue === "facilities" && (
        <FacilitiesAudit districtSlug={district} onBack={() => setView("home")} onNavigateToPre={() => setView("pre")} />
      )}
      {tabValue === "pre" && (
        <PreRef districtSlug={district} onBack={() => setView("home")} onNavigateToPost={() => setView("post")} />
      )}
      {tabValue === "post" && (
        <PostRef districtSlug={district} onBack={() => setView("home")} />
      )}
    </Box>
  );
}
