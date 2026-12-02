import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useNavigate } from "react-router-dom";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";

import { useDistricts } from "../hooks/useDistricts";

export default function Home() {
  const navigate = useNavigate();
  const { districts, navDistricts } = useDistricts();

  const sortedDistricts = [
    ...navDistricts,
    ...districts.filter((d) => !navDistricts.some((n) => n.slug === d.slug)),
  ];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      {/* Header */}
      <Box
        sx={{
          bgcolor: "var(--sa-card)",
          borderRadius: 3,
          boxShadow: "var(--sa-shadow)",
          px: { xs: 3, md: 5 },
          py: { xs: 4, md: 5 },
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: { xs: "flex-start", md: "flex-end" },
          justifyContent: "space-between",
          gap: 3,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Box sx={{ position: "absolute", inset: "0 0 auto 0", height: 3, bgcolor: "var(--orange)" }} />
        <Box sx={{ maxWidth: 620 }}>
          <Typography sx={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--sa-accent-text)" }}>
            Solutions Architecture
          </Typography>
          <Typography
            component="h1"
            sx={{ mt: 1, fontSize: { xs: 30, md: 40 }, fontWeight: 700, letterSpacing: "-0.025em", lineHeight: 1.1, color: "var(--sa-text)" }}
          >
            District dashboards
          </Typography>
          <Typography sx={{ mt: 1.5, color: "var(--sa-text-dim)", fontSize: 16, lineHeight: 1.6 }}>
            Centralized district dashboards for facilities audits,
            pre-referendum planning, and post-referendum reporting.
          </Typography>
        </Box>
        <Button
          onClick={() => navigate("/districts")}
          variant="outlined"
          startIcon={<SettingsOutlinedIcon />}
          sx={{
            flexShrink: 0,
            borderColor: "var(--sa-input-border)",
            color: "var(--sa-text)",
            fontSize: 14,
            px: 2,
            py: 1,
            "&:hover": { borderColor: "var(--orange)", bgcolor: "var(--sa-accent-soft)" },
          }}
        >
          Manage Districts
        </Button>
      </Box>

      {/* Districts */}
      <Box>
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mb: 1.5, px: 0.5 }}>
          <Typography sx={{ fontSize: 13, fontWeight: 600, color: "var(--sa-text)" }}>Districts</Typography>
          <Typography sx={{ fontSize: 13, color: "var(--sa-text-muted)" }}>{sortedDistricts.length}</Typography>
        </Box>
        {sortedDistricts.length === 0 && (
          <Box sx={{ bgcolor: "var(--sa-card)", boxShadow: "var(--sa-shadow)", borderRadius: 2.5, p: 4, textAlign: "center" }}>
            <Typography sx={{ fontWeight: 600, color: "var(--sa-text)" }}>No districts yet</Typography>
            <Typography sx={{ mt: 0.5, fontSize: 14, color: "var(--sa-text-muted)" }}>
              Add your first district from Manage Districts.
            </Typography>
          </Box>
        )}
        {sortedDistricts.length > 0 && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" },
              gap: 2,
            }}
          >
            {sortedDistricts.map((d) => (
              <Box
                key={d.slug}
                onClick={() => navigate(`/${d.slug}`)}
                role="link"
                tabIndex={0}
                aria-label={`Open ${d.name}`}
                onKeyDown={(e) => e.key === "Enter" && navigate(`/${d.slug}`)}
                sx={{
                  cursor: "pointer",
                  minWidth: 0,
                  bgcolor: "var(--sa-card)",
                  boxShadow: "var(--sa-shadow)",
                  borderRadius: 2.5,
                  p: 2.5,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 2,
                  transition: "box-shadow 150ms ease, transform 150ms ease",
                  "&:hover": {
                    boxShadow: "0 0 0 1px var(--orange), 0 8px 24px rgba(0,0,0,0.12)",
                    transform: "translateY(-1px)",
                    "& .goArrow": { color: "var(--sa-accent-text)", transform: "translateX(2px)" },
                  },
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    bgcolor: "var(--sa-accent-soft)",
                    color: "var(--sa-accent-text)",
                    fontWeight: 700,
                    fontSize: 16,
                  }}
                >
                  {d.name?.trim()?.[0]?.toUpperCase()}
                </Box>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography sx={{ fontWeight: 600, fontSize: 16, color: "var(--sa-text)", lineHeight: 1.3 }}>
                    {d.name}
                  </Typography>
                  {d.location && (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.75 }}>
                      <LocationOnOutlinedIcon sx={{ fontSize: 14, color: "var(--sa-text-muted)" }} />
                      <Typography sx={{ fontSize: 13, color: "var(--sa-text-muted)" }} noWrap>
                        {d.location}
                      </Typography>
                    </Box>
                  )}
                </Box>
                <ArrowForwardIcon
                  className="goArrow"
                  sx={{ fontSize: 18, color: "var(--sa-text-muted)", flexShrink: 0, mt: 1.25, transition: "all 150ms ease" }}
                />
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}
