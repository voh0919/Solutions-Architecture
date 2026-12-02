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
    <Box
      sx={{
        bgcolor: "var(--sa-card)",
        borderRadius: 2,
        px: { xs: 4, md: 10 },
        pt: { xs: 10, md: 16 },
        pb: { xs: 6, md: 10 },
      }}
    >
      {/* Hero */}
      <Box sx={{ textAlign: "center", mb: { xs: 10, md: 14 } }}>
        <Typography
          sx={{
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: { xs: 52, md: 90 },
            letterSpacing: 6,
            color: "var(--sa-text)",
            lineHeight: 1,
          }}
        >
          SOLUTIONS
        </Typography>
        <Typography
          sx={{
            mt: 1,
            fontSize: { xs: 18, md: 22 },
            letterSpacing: 7,
            color: "var(--sa-text)",
            opacity: 0.7,
          }}
        >
          ARCHITECTURE
        </Typography>
        <Box sx={{ width: 200, height: 2, bgcolor: "#f28c18", mx: "auto", mt: 3, borderRadius: 1 }} />
        <Typography
          sx={{
            mt: 4,
            color: "var(--sa-text-dim)",
            fontSize: 17,
            maxWidth: 540,
            mx: "auto",
            lineHeight: 1.9,
            letterSpacing: 0.2,
          }}
        >
          Centralized district dashboards for facilities audits,
          pre-referendum planning, and post-referendum reporting.
        </Typography>
      </Box>

      {/* Districts */}
      <Box>
        <Box sx={{ display: "flex", justifyContent: "center", mb: 3 }}>
          <Button
            onClick={() => navigate("/districts")}
            variant="outlined"
            endIcon={<SettingsOutlinedIcon />}
            sx={{
              borderColor: "rgba(242,140,24,0.4)",
              color: "#f28c18",
              textTransform: "none",
              fontSize: 15,
              fontWeight: 600,
              letterSpacing: 0.5,
              px: 4,
              py: 1.25,
              borderRadius: 2,
              "&:hover": { borderColor: "#f28c18", bgcolor: "rgba(242,140,24,0.05)" },
            }}
          >
            Manage Districts
          </Button>
        </Box>
        <Typography
          sx={{ fontSize: 11, fontWeight: 700, letterSpacing: 3.5, color: "var(--sa-text-muted)", textTransform: "uppercase", mb: 4, textAlign: "center" }}
        >
          Districts
        </Typography>
        {sortedDistricts.length > 0 && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: `repeat(${Math.min(sortedDistricts.length, 3)}, 1fr)` },
              gap: 2,
            }}
          >
            {sortedDistricts.map((d) => (
              <Box
                key={d.slug}
                onClick={() => navigate(`/${d.slug}`)}
                sx={{
                  cursor: "pointer",
                  borderLeft: "3px solid #f28c18",
                  pl: 2.5,
                  pr: 2,
                  py: 2.25,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 2,
                  borderRadius: "0 8px 8px 0",
                  transition: "background-color 150ms ease",
                  "&:hover": { bgcolor: "rgba(242,140,24,0.05)" },
                }}
              >
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: 17, color: "var(--sa-text)", letterSpacing: 0.2 }}>
                    {d.name}
                  </Typography>
                  {d.location && (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}>
                      <LocationOnOutlinedIcon sx={{ fontSize: 13, color: "var(--sa-text-muted)" }} />
                      <Typography sx={{ fontSize: 13, color: "var(--sa-text-muted)", letterSpacing: 0.2 }}>
                        {d.location}
                      </Typography>
                    </Box>
                  )}
                </Box>
                <ArrowForwardIcon sx={{ fontSize: 16, color: "#f28c18", flexShrink: 0, opacity: 0.7 }} />
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}
