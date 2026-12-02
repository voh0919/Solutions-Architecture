import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import CircularProgress from "@mui/material/CircularProgress";
import CheckIcon from "@mui/icons-material/Check";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import { useAuthFetch } from "../hooks/useAuthFetch";
import { useDistricts } from "../hooks/useDistricts";
import { formatNominatimAddress } from "../utils/locationFormat";

const DISCLAIMERS = [
  "This platform is intended for internal use by Solutions Architecture authorized staff only. Unauthorized access or data entry is strictly prohibited.",
  "All information entered is used exclusively for facilities planning, pre-referendum analysis, and post-referendum reporting purposes on behalf of the named school district.",
  "Cost estimates and projections generated through this system are preliminary in nature and subject to change based on final design, bidding, and construction conditions. They do not constitute a contract or commitment.",
  "District data entered here will be accessible to all authenticated users of this platform. Do not enter confidential, personally identifiable, or legally privileged information beyond what is required for planning purposes.",
  "Creating a district record will initialize a Facilities Audit workspace, a Pre-Referendum planning spreadsheet, and a Post-Referendum tracking module. These tools are intended to support, not replace, professional engineering and legal review.",
  "By proceeding, you confirm that you are an authorized Solutions Architecture representative with permission to manage facilities and referendum data on behalf of this school district.",
];

const inputSx = {
  "& .MuiOutlinedInput-root": {
    color: "var(--sa-text)",
    "& fieldset": { borderColor: "var(--sa-input-border)" },
    "&:hover fieldset": { borderColor: "var(--sa-input-border)" },
    "&.Mui-focused fieldset": { borderColor: "rgba(242,140,24,0.8)" },
  },
  "& .MuiInputLabel-root": { color: "var(--sa-text-muted)" },
  "& .MuiInputLabel-root.Mui-focused": { color: "var(--sa-accent-text)" },
  "& .MuiInputBase-input::placeholder": { color: "var(--sa-input-border)", opacity: 1 },
};

const EMPTY = { name: "", location: "", studentCount: "", gradeRange: "", blurb: "" };

export default function AddDistrictModal({ open, onClose }) {
  const navigate = useNavigate();
  const authFetch = useAuthFetch();
  const { refetch } = useDistricts();

  const [form, setForm] = useState(EMPTY);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [locationOptions, setLocationOptions] = useState([]);
  const [locationInputValue, setLocationInputValue] = useState("");
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);

  useEffect(() => {
    if (locationInputValue.length < 3) { setLocationOptions([]); return; }
    const timer = setTimeout(async () => {
      setLocationLoading(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=us&q=${encodeURIComponent(locationInputValue)}&limit=5`,
          { headers: { "Accept-Language": "en" } }
        );
        const data = await res.json();
        setLocationOptions(
          data
            .map((item) => formatNominatimAddress(item.address))
            .filter(Boolean)
        );
      } catch {
        setLocationOptions([]);
      } finally {
        setLocationLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [locationInputValue]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleClose = () => {
    setForm(EMPTY);
    setAgreed(false);
    setError("");
    setLocationInputValue("");
    setLocationOptions([]);
    setLocationOpen(false);
    onClose();
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError("District name is required."); return; }
    setLoading(true);
    setError("");
    try {
      const res = await authFetch("/api/districts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Failed to create district."); return; }
      await refetch();
      handleClose();
      navigate(`/${data.district.slug}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: "var(--sa-card)",
          color: "var(--sa-text)",
          borderRadius: 3,
          border: "1px solid var(--sa-border)",
        },
      }}
    >
      <DialogContent sx={{ p: 0 }}>
        {/* Header */}
        <Box sx={{ bgcolor: "var(--sa-card)", px: 4, py: 3, borderBottom: "1px solid var(--sa-border)" }}>
          <Typography sx={{ letterSpacing: 0.5, fontWeight: 700, fontSize: 11, color: "var(--sa-text-muted)", mb: 0.75 }}>
            Solutions Architecture
          </Typography>
          <Typography sx={{ fontSize: 22, fontWeight: 700, letterSpacing: 0.4 }}>
            Add new district
          </Typography>
          <Box sx={{ width: 48, height: 2, bgcolor: "var(--sa-accent-text)", mt: 1.5 }} />
        </Box>

        <Box sx={{ px: 4, py: 4, display: "flex", flexDirection: "column", gap: 4 }}>

          {/* Disclaimers */}
          <Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}>
              <WarningAmberIcon sx={{ color: "var(--sa-accent-text)", fontSize: 18 }} />
              <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: "var(--sa-accent-text)" }}>
                Important notices
              </Typography>
            </Box>

            <Box
              sx={{
                bgcolor: "rgba(242,140,24,0.05)",
                border: "1px solid rgba(242,140,24,0.18)",
                borderRadius: 2,
                px: 3,
                py: 2.5,
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              {DISCLAIMERS.map((text, i) => (
                <Box key={i} sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
                  <Typography sx={{ color: "rgba(242,140,24,0.6)", fontSize: 12, lineHeight: 1, mt: 0.25, flexShrink: 0, fontWeight: 700 }}>
                    {i + 1}.
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: "var(--sa-text-dim)", lineHeight: 1.8, letterSpacing: 0 }}>
                    {text}
                  </Typography>
                </Box>
              ))}
            </Box>

            <Box
              onClick={() => setAgreed((v) => !v)}
              sx={{ display: "flex", alignItems: "center", gap: 1.5, mt: 2.5, cursor: "pointer", userSelect: "none" }}
            >
              <Box
                sx={{
                  width: 20,
                  height: 20,
                  borderRadius: 1,
                  border: "2px solid",
                  borderColor: agreed ? "rgba(242,140,24,0.9)" : "var(--sa-input-border)",
                  bgcolor: agreed ? "rgba(242,140,24,0.12)" : "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 150ms ease",
                  flexShrink: 0,
                }}
              >
                {agreed && <CheckIcon sx={{ fontSize: 13, color: "rgba(242,140,24,0.95)" }} />}
              </Box>
              <Typography sx={{ fontSize: 12, color: "var(--sa-text-dim)", letterSpacing: 0, lineHeight: 1.6 }}>
                I have read and understood the above notices and confirm I am an authorized Solutions Architecture representative permitted to create this district record.
              </Typography>
            </Box>
          </Box>

          <Divider sx={{ borderColor: "var(--sa-border)" }} />

          {/* District Info Form */}
          <Box>
            <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: "var(--sa-text-muted)", mb: 3 }}>
              District information
            </Typography>

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2.5 }}>
              <TextField
                label="District Name *"
                value={form.name}
                onChange={set("name")}
                fullWidth
                sx={inputSx}
              />
              <Autocomplete
                freeSolo
                open={locationOpen && locationOptions.length > 0}
                onOpen={() => setLocationOpen(true)}
                onClose={() => setLocationOpen(false)}
                options={locationOptions}
                loading={locationLoading}
                inputValue={locationInputValue}
                onInputChange={(_, newValue) => {
                  setLocationInputValue(newValue);
                  setForm((f) => ({ ...f, location: newValue }));
                }}
                onChange={(_, newValue) => {
                  const val = typeof newValue === "string" ? newValue : "";
                  setLocationInputValue(val);
                  setForm((f) => ({ ...f, location: val }));
                }}
                filterOptions={(x) => x}
                slotProps={{
                  paper: {
                    sx: {
                      bgcolor: "var(--sa-card)",
                      color: "var(--sa-text)",
                      border: "1px solid var(--sa-input-border)",
                      "& .MuiAutocomplete-option": {
                        fontSize: 13,
                        color: "var(--sa-text)",
                        '&:hover, &[aria-selected="true"], &.Mui-focused': {
                          bgcolor: "rgba(242,140,24,0.15)",
                        },
                      },
                    },
                  },
                  popper: { style: { zIndex: 1500 } },
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Address / Location"
                    placeholder="e.g. 14-00 Berdan Ave, Fair Lawn, NJ 07410"
                    fullWidth
                    sx={inputSx}
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {locationLoading ? <CircularProgress size={14} sx={{ color: "var(--sa-text-muted)" }} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
              />
              <TextField
                label="Total Student Enrollment"
                value={form.studentCount}
                onChange={set("studentCount")}
                placeholder="e.g. 5,200"
                fullWidth
                sx={inputSx}
              />
              <TextField
                label="Grade Range"
                value={form.gradeRange}
                onChange={set("gradeRange")}
                placeholder="e.g. K–12"
                fullWidth
                sx={inputSx}
              />
              <TextField
                label="District Description"
                value={form.blurb}
                onChange={set("blurb")}
                placeholder="Brief overview of the district and its capital improvement program..."
                fullWidth
                multiline
                rows={4}
                sx={{ ...inputSx, gridColumn: { md: "1 / -1" } }}
              />
            </Box>
          </Box>

          {error && (
            <Typography sx={{ fontSize: 12, color: "var(--sa-danger-text)", letterSpacing: 0 }}>
              {error}
            </Typography>
          )}

          {/* Actions */}
          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
            <Button
              onClick={handleClose}
              sx={{
                color: "var(--sa-text-dim)",
                letterSpacing: 0.3,
                fontSize: 11,
                fontWeight: 700,
                px: 2,
                "&:hover": { color: "var(--sa-text)" },
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!agreed || !form.name.trim() || loading}
              sx={{
                bgcolor: "#f28c18",
                color: "var(--sa-text)",
                fontWeight: 700,
                letterSpacing: 0.4,
                fontSize: 11,
                px: 4,
                py: 1.2,
                borderRadius: 2,
                minWidth: 160,
                boxShadow: "none",
                "&:hover": { bgcolor: "#e07d10", boxShadow: "none" },
                "&.Mui-disabled": { bgcolor: "rgba(242,140,24,0.25)", color: "var(--sa-text-muted)" },
              }}
            >
              {loading ? <CircularProgress size={15} sx={{ color: "var(--sa-text-muted)" }} /> : "Create district"}
            </Button>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
