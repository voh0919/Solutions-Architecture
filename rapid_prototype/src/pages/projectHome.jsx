import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useDistricts } from "../hooks/useDistricts";

function genericBlurb(name) {
  return `Solutions Architecture is managing a comprehensive renovation and capital improvement program for ${name}. Work encompasses facilities condition assessments, mechanical and electrical system upgrades, roof and building envelope repairs, ADA compliance improvements, and interior renovations across all district buildings. Projects are phased to minimize disruption to school operations and are tracked from pre-referendum planning through post-referendum completion.`;
}

function GoogleMapEmbed({ query }) {
  const src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed&z=14`;
  return (
    <Box
      sx={{
        width: "100%",
        height: 260,
        borderRadius: 2,
        overflow: "hidden",
        border: "1px solid var(--sa-border)",
      }}
    >
      <iframe
        title="District map"
        src={src}
        width="100%"
        height="100%"
        style={{ border: 0, display: "block" }}
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </Box>
  );
}

export default function ProjectHome({ districtSlug, onSelect }) {
  const { districts } = useDistricts();

  const liveDistrict = districts.find((d) => d.slug === districtSlug);

  const info = {
    title: liveDistrict?.name || districtSlug,
    location: liveDistrict?.location ?? "",
    blurb: liveDistrict?.blurb || genericBlurb(liveDistrict?.name || districtSlug),
    studentCount: liveDistrict?.studentCount ?? "",
    gradeRange: liveDistrict?.gradeRange ?? "",
  };

  return (
    <Box
      sx={{
        bgcolor: "var(--sa-card)",
        borderRadius: 2,
        px: { xs: 3, md: 7 },
        py: { xs: 6, md: 10 },
      }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1.05fr 0.95fr" },
          gap: { xs: 4, md: 6 },
          alignItems: "start",
        }}
      >
        <Box sx={{ color: "var(--sa-text)" }}>
          <Typography
            sx={{
              letterSpacing: 5,
              fontSize: 18,
              fontWeight: 800,
              mb: 1.5,
            }}
          >
            District Overview
          </Typography>

          <Typography
            sx={{
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: 1.2,
              lineHeight: 1.15,
              textTransform: "uppercase",
            }}
          >
            {info.title}
          </Typography>

          <Typography sx={{ mt: 1, fontSize: 12, letterSpacing: 2.2, color: "var(--sa-text-muted)" }}>
            {info.location}
          </Typography>

          {(info.studentCount || info.gradeRange) && (
            <Box sx={{ display: "flex", gap: 3, mt: 1.5 }}>
              {info.gradeRange && (
                <Typography sx={{ fontSize: 11, letterSpacing: 2, color: "rgba(242,140,24,0.85)", fontWeight: 700 }}>
                  GRADES {info.gradeRange}
                </Typography>
              )}
              {info.studentCount && (
                <Typography sx={{ fontSize: 11, letterSpacing: 2, color: "var(--sa-text-muted)" }}>
                  {info.studentCount} STUDENTS
                </Typography>
              )}
            </Box>
          )}

          <Typography
            sx={{
              mt: 3,
              color: "var(--sa-text-dim)",
              letterSpacing: 1.4,
              fontSize: 12,
              lineHeight: 1.9,
              maxWidth: 560,
            }}
          >
            {info.blurb}
          </Typography>

          <Typography
            sx={{
              mt: 3,
              color: "var(--sa-text-dim)",
              letterSpacing: 1.4,
              fontSize: 12,
              lineHeight: 1.9,
            }}
          >
          </Typography>

          {typeof onSelect === "function" && (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
                gap: 1.5,
                mt: 3.5,
              }}
            >
              {[
                { key: "facilities", label: "Facilities Audit",  desc: "Building condition assessments and inspection findings" },
                { key: "pre",        label: "Pre-Referendum",    desc: "Project scope, cost estimates, and referendum planning" },
                { key: "post",       label: "Post-Referendum",   desc: "Construction progress and final reported costs" },
              ].map(({ key, label, desc }) => (
                <Box
                  key={key}
                  onClick={() => onSelect(key)}
                  sx={{
                    cursor: "pointer",
                    borderRadius: 2,
                    border: "1px solid var(--sa-border)",
                    px: 2,
                    py: 1.75,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1,
                    transition: "border-color 150ms ease, background-color 150ms ease",
                    "&:hover": { borderColor: "#f28c18", bgcolor: "rgba(242,140,24,0.04)" },
                  }}
                >
                  <Box>
                    <Typography sx={{ fontWeight: 800, letterSpacing: 1.5, fontSize: 11, color: "var(--sa-text)", textTransform: "uppercase" }}>
                      {label}
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: "var(--sa-text-dim)", mt: 0.4, letterSpacing: 0.3, lineHeight: 1.5 }}>
                      {desc}
                    </Typography>
                  </Box>
                  <ArrowForwardIcon sx={{ fontSize: 14, color: "var(--sa-text-dim)", flexShrink: 0 }} />
                </Box>
              ))}
            </Box>
          )}
        </Box>

        {info.location && (
          <Box>
            <Typography
              sx={{
                color: "var(--sa-text-dim)",
                letterSpacing: 3.5,
                fontSize: 12,
                mb: 1.5,
                textTransform: "uppercase",
              }}
            >
              Location
            </Typography>
            <GoogleMapEmbed query={info.location} />
          </Box>
        )}
      </Box>
    </Box>
  );
}
