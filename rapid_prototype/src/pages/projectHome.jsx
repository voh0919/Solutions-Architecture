import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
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
        height: 300,
        borderRadius: 2.5,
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
        borderRadius: 3,
        boxShadow: "var(--sa-shadow)",
        px: { xs: 3, md: 5 },
        py: { xs: 4, md: 5 },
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
          <Typography sx={{ fontSize: 18, fontWeight: 600, letterSpacing: "-0.01em" }}>
            District overview
          </Typography>

          {info.location && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mt: 1, color: "var(--sa-text-muted)" }}>
              <LocationOnOutlinedIcon sx={{ fontSize: 16 }} />
              <Typography sx={{ fontSize: 14 }}>{info.location}</Typography>
            </Box>
          )}

          {(info.studentCount || info.gradeRange) && (
            <Box sx={{ display: "flex", gap: 1, mt: 2, flexWrap: "wrap" }}>
              {info.gradeRange && (
                <Box sx={{ px: 1.25, py: 0.5, borderRadius: 999, bgcolor: "var(--sa-accent-soft)", color: "var(--sa-accent-text)", fontSize: 13, fontWeight: 600 }}>
                  Grades {info.gradeRange}
                </Box>
              )}
              {info.studentCount && (
                <Box sx={{ px: 1.25, py: 0.5, borderRadius: 999, bgcolor: "var(--sa-hover-strong)", color: "var(--sa-text-dim)", fontSize: 13, fontWeight: 500 }}>
                  {info.studentCount} students
                </Box>
              )}
            </Box>
          )}

          <Typography
            sx={{
              mt: 2.5,
              color: "var(--sa-text-dim)",
              fontSize: 15,
              lineHeight: 1.65,
              maxWidth: 560,
            }}
          >
            {info.blurb}
          </Typography>


          {typeof onSelect === "function" && (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: 1,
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
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && onSelect(key)}
                  sx={{
                    cursor: "pointer",
                    borderRadius: 2.5,
                    border: "1px solid var(--sa-border)",
                    px: 2.25,
                    py: 1.75,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 2,
                    transition: "border-color 150ms ease, background-color 150ms ease",
                    "&:hover": { borderColor: "#f28c18", bgcolor: "var(--sa-accent-soft)", "& .goArrow": { color: "var(--sa-accent-text)", transform: "translateX(2px)" } },
                  }}
                >
                  <Box>
                    <Typography sx={{ fontWeight: 600, fontSize: 15, color: "var(--sa-text)" }}>
                      {label}
                    </Typography>
                    <Typography sx={{ fontSize: 13, color: "var(--sa-text-muted)", mt: 0.25, lineHeight: 1.5 }}>
                      {desc}
                    </Typography>
                  </Box>
                  <ArrowForwardIcon className="goArrow" sx={{ fontSize: 18, color: "var(--sa-text-muted)", flexShrink: 0, transition: "all 150ms ease" }} />
                </Box>
              ))}
            </Box>
          )}
        </Box>

        {info.location && (
          <Box>
            <Typography
              sx={{
                color: "var(--sa-text-muted)",
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: "0.08em",
                mb: 1.25,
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
