import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useNavigate } from "react-router-dom";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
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
          px: { xs: 0.5, md: 0.5 },
          pt: { xs: 2, md: 3 },
          pb: { xs: 1, md: 1.5 },
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: { xs: "flex-start", md: "flex-end" },
          justifyContent: "space-between",
          gap: 3,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Box sx={{ maxWidth: 620 }}>
          <Typography
            component="h1"
            className="sa-display"
            sx={{ fontSize: { xs: 32, md: 44 }, fontWeight: 700, letterSpacing: "-0.025em", lineHeight: 1.1, color: "var(--sa-text)" }}
          >
            District dashboards
          </Typography>
          <Typography sx={{ mt: 1.5, color: "var(--sa-text-dim)", fontSize: 16, lineHeight: 1.6 }}>
            Audit buildings, plan referendum costs and track construction for each district.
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
          Manage districts
        </Button>
      </Box>

      {/* District index: like the sheet index on a drawing set */}
      <Box
        component="section"
        aria-labelledby="district-index-title"
        sx={{ bgcolor: "var(--sa-card)", boxShadow: "var(--sa-shadow)", borderRadius: 2, overflow: "hidden" }}
      >
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, px: { xs: 2.5, md: 4 }, py: 2, borderBottom: "1px solid var(--sa-border)" }}>
          <Typography id="district-index-title" component="h2" className="sa-display" sx={{ fontSize: 18, fontWeight: 700, color: "var(--sa-text)" }}>
            Districts
          </Typography>
          <Typography sx={{ fontSize: 14, color: "var(--sa-text-muted)", fontVariantNumeric: "tabular-nums" }}>{sortedDistricts.length}</Typography>
        </Box>

        {sortedDistricts.length === 0 && (
          <Box sx={{ px: { xs: 2.5, md: 4 }, py: 5 }}>
            <Typography sx={{ fontWeight: 600, color: "var(--sa-text)" }}>No districts yet</Typography>
            <Typography sx={{ mt: 0.5, fontSize: 14, color: "var(--sa-text-muted)" }}>
              Add your first district from Manage districts.
            </Typography>
          </Box>
        )}

        {sortedDistricts.length > 0 && (
          <Box role="list">
            {/* column heads, desktop only */}
            <Box
              aria-hidden="true"
              sx={{
                display: { xs: "none", md: "grid" },
                gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1.6fr) 110px 110px 24px",
                gap: 3,
                px: 4,
                py: 1.25,
                fontSize: 12,
                color: "var(--sa-text-muted)",
                borderBottom: "1px solid var(--sa-border-dim)",
              }}
            >
              <span>District</span><span>Location</span><span>Grades</span><span>Students</span><span />
            </Box>

            {sortedDistricts.map((d) => (
              <Box
                key={d.slug}
                role="listitem"
                onClick={() => navigate(`/${d.slug}`)}
                tabIndex={0}
                aria-label={`Open ${d.name}`}
                onKeyDown={(e) => e.key === "Enter" && navigate(`/${d.slug}`)}
                sx={{
                  cursor: "pointer",
                  display: "grid",
                  gridTemplateColumns: { xs: "minmax(0, 1fr) 24px", md: "minmax(0, 1.4fr) minmax(0, 1.6fr) 110px 110px 24px" },
                  alignItems: "center",
                  gap: { xs: 1.5, md: 3 },
                  px: { xs: 2.5, md: 4 },
                  py: { xs: 1.75, md: 1.5 },
                  borderBottom: "1px solid var(--sa-border-dim)",
                  "&:last-of-type": { borderBottom: "none" },
                  transition: "background-color 120ms ease",
                  "&:hover": { bgcolor: "var(--sa-hover)", "& .goArrow": { color: "var(--sa-accent-text)" } },
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600, fontSize: 16, color: "var(--sa-text)", lineHeight: 1.3 }} noWrap>
                    {d.name}
                  </Typography>
                  <Typography sx={{ display: { xs: "block", md: "none" }, mt: 0.25, fontSize: 13, color: "var(--sa-text-muted)" }} noWrap>
                    {[d.location, d.gradeRange && `Grades ${d.gradeRange}`].filter(Boolean).join(", ")}
                  </Typography>
                </Box>
                <Typography sx={{ display: { xs: "none", md: "block" }, fontSize: 14, color: "var(--sa-text-dim)" }} noWrap>
                  {d.location || "Not set"}
                </Typography>
                <Typography sx={{ display: { xs: "none", md: "block" }, fontSize: 14, color: "var(--sa-text-dim)", fontVariantNumeric: "tabular-nums" }}>
                  {d.gradeRange || "Not set"}
                </Typography>
                <Typography sx={{ display: { xs: "none", md: "block" }, fontSize: 14, color: "var(--sa-text-dim)", fontVariantNumeric: "tabular-nums" }}>
                  {d.studentCount || "Not set"}
                </Typography>
                <ArrowForwardIcon className="goArrow" sx={{ fontSize: 18, color: "var(--sa-text-muted)", transition: "color 120ms ease" }} />
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}
