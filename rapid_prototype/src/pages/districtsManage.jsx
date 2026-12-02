import { useState, useEffect } from "react";
import { useNavigate, Link as RouterLink } from "react-router-dom";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import ListSubheader from "@mui/material/ListSubheader";
import MenuItem from "@mui/material/MenuItem";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import AddIcon from "@mui/icons-material/Add";
import DeleteForeverIcon from "@mui/icons-material/DeleteForever";
import DownloadIcon from "@mui/icons-material/Download";
import EditIcon from "@mui/icons-material/Edit";
import FolderZipIcon from "@mui/icons-material/FolderZip";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import SaveIcon from "@mui/icons-material/Save";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import TableChartIcon from "@mui/icons-material/TableChart";
import DomainAddIcon from "@mui/icons-material/DomainAdd";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";

import { useDistricts } from "../hooks/useDistricts";
import { useAuthFetch } from "../hooks/useAuthFetch";
import { formatNominatimAddress } from "../utils/locationFormat";

// ── Shared TextField sx (uses CSS vars so it works in both modes) ─────────────

const inputSx = (extraInputSx = {}) => ({
  "& .MuiOutlinedInput-root": {
    bgcolor: "var(--sa-input-bg)",
    borderRadius: 2,
    "& fieldset": { borderColor: "var(--sa-input-border)" },
    "&:hover fieldset": { borderColor: "var(--sa-input-border-hover)" },
    "&.Mui-focused fieldset": { borderColor: "#f28c18" },
  },
  "& .MuiInputLabel-root": { color: "var(--sa-text-muted)", fontSize: 12, letterSpacing: 0.2 },
  "& .MuiInputLabel-root.Mui-focused": { color: "var(--sa-accent-text)" },
  "& input": { color: "var(--sa-text)", ...extraInputSx },
  "& input::placeholder": { color: "var(--sa-text-muted)", opacity: 1 },
  "& textarea": { color: "var(--sa-text)" },
  "& textarea::placeholder": { color: "var(--sa-text-muted)", opacity: 1 },
});

// ── Reusable export button row ────────────────────────────────────────────────

function ExportButtons({ slug, authFetch }) {
  const [zipLoading, setZipLoading] = useState(false);
  const [preLoading, setPreLoading] = useState(false);
  const [postLoading, setPostLoading] = useState(false);

  const downloadZip = async () => {
    setZipLoading(true);
    try {
      const res = await authFetch(`/api/districts/${encodeURIComponent(slug)}/export/zip`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-export.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert("ZIP download failed — check console");
      console.error(e);
    } finally {
      setZipLoading(false);
    }
  };

  const exportSheets = async (type, setLoading) => {
    setLoading(true);
    try {
      const endpoint = type === "pre" ? "/api/preref/export" : "/api/postref/export";
      const res = await authFetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ districtSlug: slug }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        alert("Export failed: " + (data.detail ?? data.error ?? "Unknown error"));
        return;
      }
      window.open(data.url, "_blank");
    } catch (e) {
      alert("Export failed — check console");
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Button
        variant="outlined"
        startIcon={zipLoading ? <CircularProgress size={13} sx={{ color: "inherit" }} /> : <FolderZipIcon sx={{ fontSize: 15 }} />}
        onClick={downloadZip}
        disabled={zipLoading}
        sx={{
          justifyContent: "flex-start", fontWeight: 700, letterSpacing: 0.3, fontSize: 12,
          borderRadius: 2, borderColor: "var(--sa-border)", color: "var(--sa-text-dim)",
          "&:hover": { borderColor: "var(--sa-text)", color: "var(--sa-text)", bgcolor: "var(--sa-hover)" },
        }}
      >
        {zipLoading ? "Downloading…" : "Download ZIP (Pre-Ref + Post-Ref CSVs)"}
      </Button>

      <Button
        variant="outlined"
        startIcon={preLoading ? <CircularProgress size={13} sx={{ color: "inherit" }} /> : <TableChartIcon sx={{ fontSize: 15 }} />}
        endIcon={<OpenInNewIcon sx={{ fontSize: 13 }} />}
        onClick={() => exportSheets("pre", setPreLoading)}
        disabled={preLoading}
        sx={{
          justifyContent: "flex-start", fontWeight: 700, letterSpacing: 0.3, fontSize: 12,
          borderRadius: 2, borderColor: "var(--sa-border)", color: "var(--sa-text-dim)",
          "&:hover": { borderColor: "var(--sa-text)", color: "var(--sa-text)", bgcolor: "var(--sa-hover)" },
        }}
      >
        {preLoading ? "Exporting…" : "Export Pre-Referendum → Google Sheets"}
      </Button>

      <Button
        variant="outlined"
        startIcon={postLoading ? <CircularProgress size={13} sx={{ color: "inherit" }} /> : <TableChartIcon sx={{ fontSize: 15 }} />}
        endIcon={<OpenInNewIcon sx={{ fontSize: 13 }} />}
        onClick={() => exportSheets("post", setPostLoading)}
        disabled={postLoading}
        sx={{
          justifyContent: "flex-start", fontWeight: 700, letterSpacing: 0.3, fontSize: 12,
          borderRadius: 2, borderColor: "var(--sa-border)", color: "var(--sa-text-dim)",
          "&:hover": { borderColor: "var(--sa-text)", color: "var(--sa-text)", bgcolor: "var(--sa-hover)" },
        }}
      >
        {postLoading ? "Exporting…" : "Export Post-Referendum → Google Sheets"}
      </Button>
    </Box>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function DistrictsManage() {
  const navigate = useNavigate();
  const authFetch = useAuthFetch();
  const { districts, favorites, toggleFavorite, addDistrict, updateDistrict, deleteDistrict, loading } = useDistricts();

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newBlurb, setNewBlurb] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");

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

  const openAdd = () => { setAddOpen(true); setAddError(""); };
  const closeAdd = () => { if (adding) return; setAddOpen(false); setNewName(""); setNewLocation(""); setNewBlurb(""); setAddError(""); setLocationInputValue(""); setLocationOptions([]); setLocationOpen(false); };

  const [dlAnchor, setDlAnchor] = useState(null);
  const [dlSlug, setDlSlug] = useState(null);

  const [editSlug, setEditSlug] = useState(null);
  const [editName, setEditName] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editBlurb, setEditBlurb] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const openEdit = (d) => {
    setEditSlug(d.slug);
    setEditName(d.name ?? "");
    setEditLocation(d.location ?? "");
    setEditBlurb(d.blurb ?? "");
    setEditError("");
  };
  const closeEdit = () => { setEditSlug(null); setEditError(""); };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setEditSaving(true);
    setEditError("");
    try {
      await updateDistrict(editSlug, { name: editName, location: editLocation, blurb: editBlurb });
      closeEdit();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setEditSaving(false);
    }
  };

  const [confirmSlug, setConfirmSlug] = useState(null);
  const [confirmInput, setConfirmInput] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setAdding(true);
    setAddError("");
    try {
      await addDistrict(newName, newLocation, newBlurb);
      closeAdd();
    } catch (err) {
      setAddError(err.message);
    } finally {
      setAdding(false);
    }
  };

  const openDelete = (slug) => { setConfirmSlug(slug); setConfirmInput(""); };
  const closeDelete = () => { setConfirmSlug(null); setConfirmInput(""); };

  const handleDelete = async () => {
    if (!confirmSlug) return;
    setDeleting(true);
    try {
      await deleteDistrict(confirmSlug);
      closeDelete();
    } catch (err) {
      alert(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const confirmDistrict = districts.find((d) => d.slug === confirmSlug);
  const confirmName = confirmDistrict?.name ?? confirmSlug ?? "";
  const deleteEnabled = !deleting && confirmInput.trim().toUpperCase() === confirmName.trim().toUpperCase();

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>

      {/* Header */}
      <Box sx={{
        bgcolor: "var(--sa-card)", borderRadius: 3, boxShadow: "var(--sa-shadow)",
        px: { xs: 2.5, md: 4.5 }, pt: { xs: 2.5, md: 3 }, pb: 2.5,
        display: "flex", alignItems: "center", gap: 2,
      }}>
        <Typography component="h1" className="sa-display" sx={{
          color: "var(--sa-text)", letterSpacing: "-0.02em", fontWeight: 700,
          fontSize: { xs: 22, md: 28 }, flex: 1,
        }}>
          Manage districts
        </Typography>
        <Typography sx={{ color: "var(--sa-text-muted)", fontSize: 13, textAlign: "right", lineHeight: 1.6 }}>
          {districts.length} district{districts.length !== 1 ? "s" : ""}<br />
          <span style={{ fontSize: 12 }}>
            {favorites.size > 0 ? `${favorites.size} favorited in nav` : <><StarBorderIcon sx={{ fontSize: 12, verticalAlign: "middle", mb: "1px" }} /> to pin to nav</>}
          </span>
        </Typography>
      </Box>

      {/* Add district — trigger button */}
      <Box
        onClick={openAdd}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && openAdd()}
        sx={{
          bgcolor: "var(--sa-card)", borderRadius: 3,
          px: { xs: 2.5, md: 4.5 }, py: 2.25,
          display: "flex", alignItems: "center", gap: 2,
          border: "1px dashed rgba(242,140,24,0.45)",
          cursor: "pointer",
          transition: "border-color 150ms ease, background-color 150ms ease",
          "&:hover": { borderColor: "rgba(242,140,24,0.7)", bgcolor: "rgba(242,140,24,0.04)" },
        }}
      >
        <Box sx={{
          width: 38, height: 38, borderRadius: "50%",
          bgcolor: "rgba(242,140,24,0.15)",
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          <AddIcon sx={{ color: "var(--sa-accent-text)", fontSize: 20 }} />
        </Box>
        <Box>
          <Typography sx={{ color: "var(--sa-text)", fontWeight: 600, fontSize: 15 }}>
            New district
          </Typography>
          <Typography sx={{ color: "var(--sa-text-muted)", fontSize: 13, mt: 0.25 }}>
            Add a district with its location and overview
          </Typography>
        </Box>
      </Box>

      {/* Add district — dialog */}
      <Dialog
        open={addOpen}
        onClose={closeAdd}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, bgcolor: "var(--sa-card)" } }}
      >
        <Box sx={{ bgcolor: "var(--sa-card)", borderBottom: "1px solid var(--sa-border)", px: 3, py: 2.25, display: "flex", alignItems: "center", gap: 1.5 }}>
          <DomainAddIcon sx={{ color: "var(--sa-accent-text)", fontSize: 22, flexShrink: 0 }} />
          <Typography sx={{ color: "var(--sa-text)", fontWeight: 600, fontSize: 18, letterSpacing: "-0.01em" }}>
            New district
          </Typography>
        </Box>

        <Box component="form" onSubmit={handleAdd} sx={{ px: 3.5, py: 3, display: "flex", flexDirection: "column", gap: 2.5 }}>
          <TextField
            label="District name"
            value={newName}
            onChange={(e) => { setNewName(e.target.value); setAddError(""); }}
            placeholder="e.g. Fair Lawn"
            size="small"
            required
            fullWidth
            autoFocus
            error={Boolean(addError)}
            helperText={addError}
            disabled={adding}
            sx={{ ...inputSx({ fontSize: 13, fontWeight: 700, letterSpacing: 0.4 }) }}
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
              setNewLocation(newValue);
            }}
            onChange={(_, newValue) => {
              const val = typeof newValue === "string" ? newValue : "";
              setLocationInputValue(val);
              setNewLocation(val);
            }}
            disabled={adding}
            filterOptions={(x) => x}
            slotProps={{
              paper: {
                sx: {
                  bgcolor: "var(--sa-card)",
                  border: "1px solid var(--sa-input-border)",
                  "& .MuiAutocomplete-option": {
                    fontSize: 13,
                    color: "var(--sa-text)",
                    '&:hover, &[aria-selected="true"], &.Mui-focused': {
                      bgcolor: "rgba(242,140,24,0.12)",
                    },
                  },
                },
              },
              popper: { style: { zIndex: 1500 } },
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Address / location"
                placeholder="e.g. 14-00 Berdan Ave, Fair Lawn, NJ"
                size="small"
                fullWidth
                sx={{ ...inputSx({ fontSize: 13, letterSpacing: 0.2 }) }}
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
            label="District overview"
            value={newBlurb}
            onChange={(e) => setNewBlurb(e.target.value)}
            placeholder="Briefly describe the district and its capital program…"
            size="small"
            fullWidth
            multiline
            minRows={4}
            disabled={adding}
            sx={{ ...inputSx(), "& .MuiOutlinedInput-root": { bgcolor: "var(--sa-input-bg)", borderRadius: 2, "& fieldset": { borderColor: "var(--sa-input-border)" }, "&:hover fieldset": { borderColor: "var(--sa-input-border-hover)" }, "&.Mui-focused fieldset": { borderColor: "#f28c18" } }, "& .MuiInputLabel-root": { color: "var(--sa-text-muted)", fontSize: 12, letterSpacing: 0.2 }, "& .MuiInputLabel-root.Mui-focused": { color: "var(--sa-accent-text)" }, "& textarea": { color: "var(--sa-text)", fontSize: 13, letterSpacing: 0, lineHeight: 1.8 }, "& textarea::placeholder": { color: "var(--sa-text-muted)", opacity: 1 } }}
          />

          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.5, mt: 0.5 }}>
            <Button onClick={closeAdd} disabled={adding}
              sx={{ color: "var(--sa-text-dim)", fontWeight: 700, letterSpacing: 0.3, "&:hover": { color: "var(--sa-text)" } }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={adding || !newName.trim()}
              startIcon={adding ? <CircularProgress size={14} sx={{ color: "inherit" }} /> : <AddIcon />}
              sx={{
                bgcolor: "#f28c18", color: "var(--sa-on-accent)", fontWeight: 700, letterSpacing: 0.4, px: 3,
                boxShadow: "none",
                "&:hover": { bgcolor: "#e07d10", boxShadow: "none" },
                "&.Mui-disabled": { bgcolor: "var(--sa-hover-strong)", color: "var(--sa-text-muted)" },
              }}
            >
              {adding ? "Creating…" : "Create district"}
            </Button>
          </Box>
        </Box>
      </Dialog>

      {/* District list */}
      <Box sx={{ bgcolor: "var(--sa-card)", borderRadius: 3, boxShadow: "var(--sa-shadow)", px: { xs: 2.5, md: 4.5 }, py: 3 }}>
        <Typography sx={{ color: "var(--sa-text)", fontSize: 15, fontWeight: 600, mb: 2 }}>
          All districts
        </Typography>

        {loading && <Typography sx={{ color: "var(--sa-text-muted)", fontSize: 14 }}>Loading…</Typography>}
        {!loading && districts.length === 0 && (
          <Typography sx={{ color: "var(--sa-text-muted)", fontSize: 14 }}>
            No districts yet. Use "New district" above to add one.
          </Typography>
        )}

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          {districts.map((d) => (
            <Box key={d.slug}
              onClick={() => navigate(`/${d.slug}`)}
              sx={{
                display: "flex", alignItems: "center", gap: { xs: 0.25, sm: 1.5 },
                px: { xs: 1.5, sm: 2.5 }, py: 1.5, borderRadius: 2.5,
                "& .MuiIconButton-root": { p: { xs: 0.75, sm: 1 } },
                bgcolor: "transparent",
                border: "1px solid var(--sa-border)",
                cursor: "pointer",
                transition: "border-color 150ms ease, background-color 150ms ease",
                "&:hover": { borderColor: "#f28c18", bgcolor: "var(--sa-accent-soft)" },
              }}>
              <Box sx={{ flex: 1 }}>
                <Typography
                  component={RouterLink}
                  to={`/${d.slug}`}
                  onClick={(e) => e.stopPropagation()}
                  sx={{
                    color: "var(--sa-text)", fontWeight: 600, fontSize: 15, textDecoration: "none",
                    "&:focus-visible": { outline: "2px solid var(--orange)", outlineOffset: 2, borderRadius: 1 },
                  }}
                >
                  {d.name}
                </Typography>
                <Typography sx={{ color: "var(--sa-text-muted)", fontSize: 12, mt: 0.25, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
                  /{d.slug}
                </Typography>
              </Box>

              <Tooltip
                title={favorites.has(d.slug) ? "Remove from nav bar" : "Star to pin as a tab in the nav bar"}
                placement="top"
                arrow
              >
                <IconButton onClick={(e) => { e.stopPropagation(); toggleFavorite(d.slug); }}
                  aria-label={favorites.has(d.slug) ? `Unfavorite ${d.name}` : `Favorite ${d.name}`}
                  sx={{ borderRadius: 2, color: favorites.has(d.slug) ? "#f28c18" : "var(--sa-text-muted)",
                    "&:hover": { color: "var(--sa-accent-text)", bgcolor: "rgba(242,140,24,0.1)" } }}>
                  {favorites.has(d.slug) ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}
                </IconButton>
              </Tooltip>

              <IconButton onClick={(e) => { e.stopPropagation(); openEdit(d); }}
                aria-label={`Edit ${d.name}`}
                sx={{ borderRadius: 2, color: "var(--sa-text-dim)",
                  "&:hover": { color: "var(--sa-accent-text)", bgcolor: "rgba(242,140,24,0.1)" } }}>
                <EditIcon fontSize="small" />
              </IconButton>

              <IconButton
                onClick={(e) => { e.stopPropagation(); setDlAnchor(e.currentTarget); setDlSlug(d.slug); }}
                aria-label={`Export options for ${d.name}`}
                sx={{ borderRadius: 2, color: "var(--sa-text-dim)",
                  "&:hover": { color: "var(--sa-text)", bgcolor: "var(--sa-hover-strong)" } }}>
                <DownloadIcon fontSize="small" />
              </IconButton>

              <IconButton onClick={(e) => { e.stopPropagation(); openDelete(d.slug); }}
                sx={{ color: "error.main", borderRadius: 2,
                  "&:hover": { bgcolor: "rgba(211,47,47,0.12)" } }}
                aria-label={`Delete ${d.name}`}>
                <DeleteForeverIcon fontSize="small" />
              </IconButton>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Download menu */}
      <Menu
        anchorEl={dlAnchor}
        open={Boolean(dlAnchor)}
        onClose={() => { setDlAnchor(null); setDlSlug(null); }}
        PaperProps={{ sx: {
          borderRadius: 2, minWidth: 280,
          bgcolor: "var(--sa-card)", color: "var(--sa-text)",
          border: "1px solid var(--sa-border)",
        }}}
      >
        <ListSubheader
          role="presentation"
          disableSticky
          sx={{ px: 2, pt: 1, pb: 0.5, lineHeight: 1.5, bgcolor: "transparent", fontSize: 12, fontWeight: 600, color: "var(--sa-text-muted)" }}
        >
          Export data
        </ListSubheader>

        <SpinnerMenuItem
          icon={<FolderZipIcon fontSize="small" />}
          label="Download ZIP (Pre-Ref + Post-Ref CSVs)"
          onAction={async () => {
            const res = await authFetch(`/api/districts/${encodeURIComponent(dlSlug)}/export/zip`);
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = `${dlSlug}-export.zip`; a.click();
            URL.revokeObjectURL(url);
          }}
        />

        <Divider sx={{ borderColor: "var(--sa-border-dim)", my: 0.5 }} />

        <SpinnerMenuItem
          icon={<TableChartIcon fontSize="small" sx={{ color: "#4285f4" }} />}
          endIcon={<OpenInNewIcon sx={{ fontSize: 12, opacity: 0.5 }} />}
          label="Pre-Referendum → Google Sheets"
          onAction={async () => {
            const res = await authFetch("/api/preref/export", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ districtSlug: dlSlug }),
            });
            const data = await res.json();
            if (!res.ok || !data.url) throw new Error(data.detail ?? data.error ?? "Export failed");
            window.open(data.url, "_blank");
          }}
        />

        <SpinnerMenuItem
          icon={<TableChartIcon fontSize="small" sx={{ color: "#34a853" }} />}
          endIcon={<OpenInNewIcon sx={{ fontSize: 12, opacity: 0.5 }} />}
          label="Post-Referendum → Google Sheets"
          onAction={async () => {
            const res = await authFetch("/api/postref/export", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ districtSlug: dlSlug }),
            });
            const data = await res.json();
            if (!res.ok || !data.url) throw new Error(data.detail ?? data.error ?? "Export failed");
            window.open(data.url, "_blank");
          }}
        />
      </Menu>

      {/* Edit dialog */}
      <Dialog
        open={Boolean(editSlug)}
        onClose={() => !editSaving && closeEdit()}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, bgcolor: "var(--sa-card)" } }}
      >
        <Box sx={{ bgcolor: "var(--sa-card)", borderBottom: "1px solid var(--sa-border)", px: 3, py: 2.25, display: "flex", alignItems: "center", gap: 2 }}>
          <EditIcon sx={{ color: "var(--sa-accent-text)", fontSize: 26, flexShrink: 0 }} />
          <Typography sx={{ color: "var(--sa-text)", fontWeight: 700, fontSize: 17, letterSpacing: 0.4, flex: 1 }}>
            Edit district
          </Typography>
        </Box>

        <Box component="form" onSubmit={handleSaveEdit} sx={{ px: 3.5, py: 3, display: "flex", flexDirection: "column", gap: 2.5 }}>
          <TextField
            label="District name"
            value={editName}
            onChange={(e) => { setEditName(e.target.value); setEditError(""); }}
            size="small"
            required
            fullWidth
            error={Boolean(editError)}
            helperText={editError}
            disabled={editSaving}
            sx={{ ...inputSx({ fontSize: 13, fontWeight: 700, letterSpacing: 0.4 }) }}
          />
          <TextField
            label="Address / location"
            value={editLocation}
            onChange={(e) => setEditLocation(e.target.value)}
            size="small"
            fullWidth
            disabled={editSaving}
            sx={{ ...inputSx({ fontSize: 13, letterSpacing: 0.2 }) }}
          />
          <TextField
            label="District overview"
            value={editBlurb}
            onChange={(e) => setEditBlurb(e.target.value)}
            size="small"
            fullWidth
            multiline
            minRows={3}
            disabled={editSaving}
            sx={{ ...inputSx(), "& .MuiOutlinedInput-root": { bgcolor: "var(--sa-input-bg)", borderRadius: 2, "& fieldset": { borderColor: "var(--sa-input-border)" }, "&:hover fieldset": { borderColor: "var(--sa-input-border-hover)" }, "&.Mui-focused fieldset": { borderColor: "#f28c18" } }, "& .MuiInputLabel-root": { color: "var(--sa-text-muted)", fontSize: 12, letterSpacing: 0.2 }, "& .MuiInputLabel-root.Mui-focused": { color: "var(--sa-accent-text)" }, "& textarea": { color: "var(--sa-text)", fontSize: 13, letterSpacing: 0, lineHeight: 1.7 } }}
          />

          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.5, mt: 0.5 }}>
            <Button onClick={closeEdit} disabled={editSaving}
              sx={{ color: "var(--sa-text-dim)", fontWeight: 700, letterSpacing: 0.3, "&:hover": { color: "var(--sa-text)" } }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={editSaving || !editName.trim()}
              startIcon={editSaving ? <CircularProgress size={14} sx={{ color: "inherit" }} /> : <SaveIcon />}
              sx={{
                bgcolor: "#f28c18", color: "var(--sa-on-accent)", fontWeight: 700, letterSpacing: 0.4, px: 3,
                boxShadow: "none",
                "&:hover": { bgcolor: "#e07d10", boxShadow: "none" },
                "&.Mui-disabled": { bgcolor: "var(--sa-hover-strong)", color: "var(--sa-text-muted)" },
              }}
            >
              {editSaving ? "Saving…" : "Save"}
            </Button>
          </Box>
        </Box>
      </Dialog>

      {/* Delete dialog */}
      <Dialog
        open={Boolean(confirmSlug)}
        onClose={() => !deleting && closeDelete()}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, bgcolor: "var(--sa-card)", display: "flex", flexDirection: "column", maxHeight: "90vh" } }}
      >
        {/* Warning header — always red, never themed */}
        <Box sx={{ bgcolor: "rgba(211,47,47,0.12)", borderBottom: "1px solid rgba(211,47,47,0.35)", px: 3, py: 2.5, display: "flex", alignItems: "center", gap: 2 }}>
          <Box sx={{ width: 44, height: 44, borderRadius: "50%", bgcolor: "rgba(211,47,47,0.16)", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <WarningAmberIcon sx={{ color: "error.main", fontSize: 24 }} />
          </Box>
          <Box>
            <Typography sx={{ color: "var(--sa-text)", fontWeight: 600, fontSize: 18, letterSpacing: "-0.01em" }}>
              Permanent deletion warning
            </Typography>
            <Typography sx={{ color: "var(--sa-text-dim)", fontSize: 13, mt: 0.25 }}>
              This action is irreversible. All data will be permanently erased.
            </Typography>
          </Box>
        </Box>

        <Box sx={{ px: 3.5, py: 3, overflowY: "auto" }}>

          <Typography sx={{ color: "var(--sa-text-muted)", fontSize: 13, mb: 0.5 }}>
            You are deleting
          </Typography>
          <Typography sx={{ color: "var(--sa-text)", fontWeight: 700, fontSize: 22, letterSpacing: "-0.01em", mb: 2.5 }}>
            {confirmName}
          </Typography>

          <Box sx={{ bgcolor: "rgba(211,47,47,0.07)", border: "1px solid rgba(211,47,47,0.3)",
            borderRadius: 2.5, px: 2.5, py: 2, mb: 3 }}>
            <Typography sx={{ color: "var(--sa-danger-text)", fontSize: 13, fontWeight: 600, mb: 1.5 }}>
              The following will be permanently erased:
            </Typography>
            {[
              "All Pre-Referendum rows — priorities, project descriptions, cost estimates",
              "All Post-Referendum rows — project tracking, actuals, final costs, over/under",
              "All Facilities Audit documents — uploaded PDFs and AI-extracted data",
              "The district record itself and all associated configuration",
            ].map((item) => (
              <Box key={item} sx={{ display: "flex", gap: 1.5, alignItems: "flex-start", mb: 1 }}>
                <Typography sx={{ color: "error.main", fontSize: 14, lineHeight: 1.4, flexShrink: 0 }}>✕</Typography>
                <Typography sx={{ color: "var(--sa-text-dim)", fontSize: 13, lineHeight: 1.6 }}>
                  {item}
                </Typography>
              </Box>
            ))}
          </Box>

          <Typography sx={{ color: "var(--sa-text)", fontWeight: 600, fontSize: 14, mb: 1.5 }}>
            Back up your data before deleting (recommended)
          </Typography>
          {confirmSlug && <ExportButtons slug={confirmSlug} authFetch={authFetch} />}

          <Divider sx={{ borderColor: "var(--sa-border-dim)", my: 3 }} />

          <Typography sx={{ color: "var(--sa-text-dim)", fontSize: 13, letterSpacing: 0, mb: 1 }}>
            Type <strong style={{ color: "var(--sa-accent-text)" }}>{confirmName}</strong> to confirm:
          </Typography>
          <TextField
            value={confirmInput}
            onChange={(e) => setConfirmInput(e.target.value)}
            placeholder={confirmName}
            size="small"
            fullWidth
            disabled={deleting}
            sx={{
              mb: 3,
              ...inputSx({ fontSize: 13, fontWeight: 700, letterSpacing: 0.4 }),
              "& .MuiOutlinedInput-root": {
                bgcolor: "var(--sa-input-bg)", borderRadius: 2,
                "& fieldset": { borderColor: "var(--sa-input-border)" },
                "&:hover fieldset": { borderColor: "rgba(176,100,100,0.5)" },
                "&.Mui-focused fieldset": { borderColor: "#b00020" },
              },
            }}
          />

          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.5 }}>
            <Button onClick={closeDelete} disabled={deleting}
              sx={{ color: "var(--sa-text-dim)", fontWeight: 700, letterSpacing: 0.3, "&:hover": { color: "var(--sa-text)" } }}>
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleDelete}
              disabled={!deleteEnabled}
              startIcon={deleting ? <CircularProgress size={14} sx={{ color: "inherit" }} /> : <DeleteForeverIcon />}
              sx={{
                bgcolor: "#b00020", color: "#fff", fontWeight: 700, letterSpacing: 0.4, px: 3,
                boxShadow: "none",
                "&:hover": { bgcolor: "#d32f2f", boxShadow: "none" },
                "&.Mui-disabled": { bgcolor: "var(--sa-hover-strong)", color: "var(--sa-text-muted)" },
              }}
            >
              {deleting ? "Deleting…" : "Permanently delete"}
            </Button>
          </Box>
        </Box>
      </Dialog>
    </Box>
  );
}

// ── Menu item that shows a spinner while its async action runs ────────────────

function SpinnerMenuItem({ icon, label, endIcon, onAction }) {
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await onAction();
    } catch (e) {
      alert(e.message ?? "Action failed");
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <MenuItem onClick={handle} disabled={loading}
      sx={{ gap: 1, py: 1.25, "&:hover": { bgcolor: "var(--sa-hover)" } }}>
      <ListItemIcon sx={{ color: "inherit", minWidth: 32 }}>
        {loading ? <CircularProgress size={16} sx={{ color: "var(--sa-text)" }} /> : icon}
      </ListItemIcon>
      <ListItemText
        primary={label}
        primaryTypographyProps={{ fontSize: 13, fontWeight: 600, letterSpacing: 0, color: "var(--sa-text)" }}
      />
      {!loading && endIcon}
    </MenuItem>
  );
}
