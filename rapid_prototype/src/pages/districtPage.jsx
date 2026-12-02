import { useMemo, useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";

import Box from "@mui/material/Box";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Typography from "@mui/material/Typography";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import DomainIcon from "@mui/icons-material/Domain";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";

import { useDistricts } from "../hooks/useDistricts";

import ProjectHome from "./projectHome";
import FacilitiesAudit from "./facilitiesAudit";
import PreRef from "./preRef";
import PostRef from "./postRef";

const VIEW_TABS = [
  { value: "home",       label: "Overview",         icon: <HomeOutlinedIcon sx={{ fontSize: 16 }} /> },
  { value: "facilities", label: "Facilities Audit",  icon: <DomainIcon sx={{ fontSize: 16 }} /> },
  { value: "pre",        label: "Pre-Referendum",    icon: <ArticleOutlinedIcon sx={{ fontSize: 16 }} /> },
  { value: "post",       label: "Post-Referendum",   icon: <FactCheckOutlinedIcon sx={{ fontSize: 16 }} /> },
];

export default function DistrictPage() {
  const { district } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { districts } = useDistricts();

  const districtMeta = districts.find((d) => d.slug === district);
  const districtLabel = districtMeta?.name ?? district.replace(/-/g, " ").toUpperCase();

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

      {/* District title + section tabs, one header card */}
      <Box sx={{ bgcolor: "var(--sa-card)", borderRadius: 3, boxShadow: "var(--sa-shadow)", overflow: "hidden" }}>
        <Box sx={{ px: { xs: 2.5, md: 4 }, pt: { xs: 2.5, md: 3 }, pb: 1 }}>
          <Typography sx={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--sa-text-muted)" }}>
            District
          </Typography>
          <Typography
            component="h1"
            sx={{
              mt: 0.5,
              color: "var(--sa-text)",
              letterSpacing: "-0.02em",
              fontWeight: 700,
              fontSize: { xs: 22, md: 28 },
              lineHeight: 1.2,
            }}
          >
            {districtLabel}
          </Typography>
        </Box>
        <Tabs
          value={tabValue}
          onChange={(_, next) => setView(next)}
          variant="scrollable"
          scrollButtons="auto"
          TabIndicatorProps={{ style: { backgroundColor: "#f28c18", height: 2 } }}
          sx={{
            px: { xs: 1, md: 2.5 },
            borderTop: "1px solid var(--sa-border-dim)",
            minHeight: 48,
            "& .MuiTab-root": {
              color: "var(--sa-text-dim)",
              fontWeight: 600,
              letterSpacing: 0,
              fontSize: 14,
              minHeight: 48,
              py: 1,
              px: 1.75,
              gap: 0.75,
              "&:hover": { color: "var(--sa-text)" },
              "&.Mui-selected": { color: "var(--sa-text)" },
              "&.Mui-selected svg": { color: "var(--sa-accent-text)" },
            },
            "& .MuiTabScrollButton-root": { color: "var(--sa-text-dim)" },
          }}
        >
          {VIEW_TABS.map((t) => (
            <Tab key={t.value} value={t.value} label={t.label} icon={t.icon} iconPosition="start" />
          ))}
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
