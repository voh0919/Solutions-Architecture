import { useMemo, useState, useEffect } from "react";
import { useAuthFetch } from "../hooks/useAuthFetch";
import { useDistricts } from "../hooks/useDistricts";
import { useNavigate, useParams } from "react-router-dom";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import SendIcon from "@mui/icons-material/Send";
import AddIcon from "@mui/icons-material/Add";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import CircularProgress from "@mui/material/CircularProgress";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

export default function FacilitiesAudit({ districtSlug, onBack, onNavigateToPre }) {
  const navigate = useNavigate();
  const params = useParams();
  const district = districtSlug ?? params.district;

  const { districts } = useDistricts();
  const liveDistrict = useMemo(
    () => districts.find((d) => d.slug === district),
    [districts, district]
  );
  const districtDisplayName = liveDistrict?.name?.toUpperCase()
    ?? district.replace(/-/g, " ").toUpperCase();

  const authFetch = useAuthFetch();

  const [dynamicDocs, setDynamicDocs] = useState([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadLabel, setUploadLabel] = useState("");
  const [uploadLink, setUploadLink] = useState("");
  const [uploading, setUploading] = useState(false);

  const [importDisclaimerOpen, setImportDisclaimerOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importedRows, setImportedRows] = useState([]);
  const [importReviewOpen, setImportReviewOpen] = useState(false);
  const [selectedImported, setSelectedImported] = useState({});
  const [selectedForImport, setSelectedForImport] = useState({});
  const [importProgress, setImportProgress] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    authFetch(`/api/facilities/docs?districtSlug=${district}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.docs)) setDynamicDocs(data.docs);
      })
      .catch(() => {});
  }, [district]);

  const toDriveEmbedUrl = (raw) => {
    const match = raw.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (match) return `https://drive.google.com/file/d/${match[1]}/preview`;
    return raw.trim();
  };

  const handleUpload = async () => {
    if (!uploadLink.trim() || !uploadLabel.trim()) return;
    setUploading(true);
    try {
      const embedUrl = toDriveEmbedUrl(uploadLink);
      const res = await authFetch("/api/facilities/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          districtSlug: district,
          label: uploadLabel.trim(),
          driveUrl: embedUrl,
        }),
      });
      const data = await res.json();
      if (data.doc) setDynamicDocs((prev) => [...prev, data.doc]);
      setUploadOpen(false);
      setUploadLabel("");
      setUploadLink("");
    } catch {
      /* ignore */
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await authFetch(`/api/facilities/doc/${id}`, { method: "DELETE" });
      setDynamicDocs((prev) => prev.filter((d) => d.id !== id));
    } catch {}
  };

  const handleContinueImport = async () => {
    const selected = allDocsForImport.filter((d) => selectedForImport[d.id]);
    if (selected.length === 0) {
      alert("No documents selected.");
      return;
    }
    setImporting(true);
    const allRows = [];
    try {
      for (let i = 0; i < selected.length; i++) {
        const doc = selected[i];
        setImportProgress({ current: i + 1, total: selected.length, label: doc.label });
        const body = { type: "drive", fileId: doc.fileId, label: doc.label };
        const resp = await authFetch("/api/preref/extract-single", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        let data;
        try {
          data = await resp.json();
        } catch {
          alert(`Extraction failed for "${doc.label}": server returned an empty response (HTTP ${resp.status}). Check the server logs.`);
          return;
        }
        if (!resp.ok || !data.ok) {
          alert(`Extraction failed for "${doc.label}": ` + (data.error ?? "Unknown error"));
          return;
        }
        if (Array.isArray(data.rows)) allRows.push(...data.rows);
      }
      const withKeys = allRows.map((r, i) => ({ ...r, _key: i }));
      setImportedRows(withKeys);
      setSelectedImported(Object.fromEntries(withKeys.map((r) => [r._key, true])));
      setImportDisclaimerOpen(false);
      setImportProgress(null);
      setImportReviewOpen(true);
    } catch (err) {
      console.error("Import failed:", err);
      alert("Import failed — check console");
    } finally {
      setImporting(false);
      setImportProgress(null);
    }
  };

  const confirmImport = async () => {
    const toAdd = importedRows
      .filter((r) => selectedImported[r._key])
      .map((r, i) => {
        const { _key, ...rest } = r;
        return { id: `temp-${Date.now()}-${i}`, ...rest };
      });

    if (toAdd.length === 0) {
      setImportReviewOpen(false);
      return;
    }

    try {
      const resp = await authFetch("/api/preref/rows", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ districtSlug: district, rows: toAdd }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        alert("Failed to save rows: " + (data.error ?? "Unknown error"));
        return;
      }
    } catch (err) {
      console.error("Failed to save imported rows:", err);
      alert("Failed to save rows — check console");
      return;
    }

    setImportReviewOpen(false);
    if (onNavigateToPre) onNavigateToPre();
    else navigate(`/${district}/pre-referendum`);
  };

  const allDocs = dynamicDocs.map((d) => ({
    id: d.id,
    label: d.label,
    url: d.filename,
    dynamic: true,
  }));

  const allDocsForImport = useMemo(() => {
    return dynamicDocs
      .map((d) => {
        const match = d.filename?.match(/\/d\/([a-zA-Z0-9_-]+)/);
        return match ? { id: String(d.id), type: "drive", fileId: match[1], label: d.label } : null;
      })
      .filter(Boolean);
  }, [dynamicDocs]);

  const openImportDialog = () => {
    setSelectedForImport(Object.fromEntries(allDocsForImport.map((d) => [d.id, true])));
    setImportDisclaimerOpen(true);
  };

  return (
    <Box sx={{ bgcolor: "var(--sa-card)", borderRadius: 3, boxShadow: "var(--sa-shadow)", overflow: "hidden" }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          alignItems: { xs: "flex-start", sm: "center" },
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "space-between",
          gap: 2,
          px: { xs: 2.5, md: 4.5 },
          pt: { xs: 2.5, md: 3 },
          pb: 2.5,
        }}
      >
        <Box>
          <Typography component="h2" className="sa-display" sx={{ color: "var(--sa-text)", letterSpacing: "-0.015em", fontWeight: 600, fontSize: { xs: 20, md: 22 } }}>
            Facilities Audit
          </Typography>
          <Typography sx={{ mt: 0.5, color: "var(--sa-text-muted)", fontSize: 13 }}>
            {allDocs.length} {allDocs.length === 1 ? "document" : "documents"}
          </Typography>
        </Box>

        <Box sx={{ display: "flex", gap: 1 }}>
          <Button
            variant="contained"
            startIcon={<SendIcon />}
            onClick={openImportDialog}
            disabled={importing}
            sx={{
              bgcolor: "var(--sa-btn-dark)",
              color: "#fff",
              "&:hover": { bgcolor: "var(--sa-btn-dark-hover)" },
            }}
          >
            {importing ? "Reading…" : "Import to Pre-Ref"}
          </Button>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setUploadOpen(true)}
            sx={{ bgcolor: "#f28c18", color: "var(--sa-on-accent)", "&:hover": { bgcolor: "#e07d10" } }}
          >
            Add document
          </Button>
        </Box>
      </Box>

      <Box sx={{ borderTop: "1px solid var(--sa-border)" }}>
        {allDocs.length === 0 && (
          <Box sx={{ textAlign: "center", py: 6, color: "var(--sa-text-muted)" }}>
            <DescriptionOutlinedIcon sx={{ fontSize: 32, opacity: 0.6 }} />
            <Typography sx={{ mt: 1, fontSize: 14 }}>No documents added yet.</Typography>
          </Box>
        )}
        {allDocs.map((doc) => {
          const open = previewDoc?.id === doc.id;
          return (
            <Box key={doc.id}>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 2,
                  px: { xs: 2.5, md: 4.5 },
                  py: 1.75,
                  bgcolor: open ? "var(--sa-hover)" : "transparent",
                  borderBottom: "1px solid var(--sa-border-dim)",
                  cursor: "pointer",
                  transition: "background-color 150ms ease",
                  "&:hover": { bgcolor: "var(--sa-hover)" },
                }}
                onClick={() => setPreviewDoc(open ? null : doc)}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: 2,
                      flexShrink: 0,
                      display: "grid",
                      placeItems: "center",
                      bgcolor: "var(--sa-accent-soft)",
                      color: "var(--sa-accent-text)",
                    }}
                  >
                    <DescriptionOutlinedIcon sx={{ fontSize: 18 }} />
                  </Box>
                  <Typography sx={{ fontWeight: 500, fontSize: 15, color: "var(--sa-text)" }} noWrap>
                    {doc.label}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, flexShrink: 0 }}>
                  {doc.dynamic && (
                    <Button
                      size="small"
                      color="error"
                      onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
                      sx={{ fontSize: 13, minWidth: 0, px: 1.25 }}
                    >
                      Remove
                    </Button>
                  )}
                  <ExpandMoreIcon
                    sx={{
                      color: "var(--sa-text-muted)",
                      transition: "transform 200ms ease",
                      transform: open ? "rotate(180deg)" : "none",
                    }}
                  />
                </Box>
              </Box>
              {open && (
                <Box sx={{ bgcolor: "var(--sa-base)", p: { xs: 1.5, md: 2.5 }, borderBottom: "1px solid var(--sa-border-dim)" }}>
                  <Box
                    component="iframe"
                    src={doc.url}
                    title={doc.label}
                    sx={{
                      display: "block",
                      width: "100%",
                      height: { xs: "55vh", md: "72vh" },
                      border: "1px solid var(--sa-border)",
                      borderRadius: 2,
                      bgcolor: "#fff",
                    }}
                  />
                </Box>
              )}
            </Box>
          );
        })}
      </Box>

      {/* PDF selection + disclaimer dialog */}
      <Dialog
        open={importDisclaimerOpen}
        onClose={() => !importing && setImportDisclaimerOpen(false)}
        maxWidth="sm"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 3, p: 1 } } }}
      >
        <DialogTitle>
          Import to Pre-Referendum
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          <DialogContentText sx={{ fontSize: 14 }}>
            Select which documents to analyze for <strong>{districtDisplayName}</strong>. An AI model will extract project line items from each one — you will review all results before anything is saved.
          </DialogContentText>

          <Box sx={{ display: "flex", gap: 1.5, mb: 0.5 }}>
            <Button
              size="small"
              disabled={importing}
              onClick={() =>
                setSelectedForImport(Object.fromEntries(allDocsForImport.map((d) => [d.id, true])))
              }
              sx={{ textTransform: "none", fontSize: 12, p: 0, minWidth: 0 }}
            >
              Select all
            </Button>
            <Button
              size="small"
              disabled={importing}
              onClick={() => setSelectedForImport({})}
              sx={{ textTransform: "none", fontSize: 12, p: 0, minWidth: 0 }}
            >
              Deselect all
            </Button>
          </Box>

          <Box sx={{ border: "1px solid var(--sa-border)", borderRadius: 1, overflow: "hidden" }}>
            {allDocsForImport.map((doc, idx) => (
              <Box
                key={doc.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  px: 1.5,
                  py: 0.75,
                  bgcolor: "transparent",
                  borderBottom: idx < allDocsForImport.length - 1 ? "1px solid var(--sa-border-dim)" : "none",
                  opacity: importing ? 0.6 : 1,
                }}
              >
                <Checkbox
                  checked={!!selectedForImport[doc.id]}
                  onChange={(e) =>
                    setSelectedForImport((prev) => ({ ...prev, [doc.id]: e.target.checked }))
                  }
                  disabled={importing}
                  size="small"
                  sx={{ p: 0.5 }}
                />
                <Typography sx={{ fontSize: 13, flex: 1, color: "var(--sa-text)" }}>{doc.label}</Typography>
                {importing &&
                  importProgress &&
                  allDocsForImport
                    .filter((d) => selectedForImport[d.id])
                    .slice(0, importProgress.current)
                    .some((d) => d.id === doc.id) && (
                    <Typography sx={{ fontSize: 11, color: "text.secondary" }}>done</Typography>
                  )}
                {importing && importProgress?.label === doc.label && (
                  <CircularProgress size={12} />
                )}
              </Box>
            ))}
          </Box>

          {importing && importProgress && (
            <DialogContentText sx={{ fontSize: 13, color: "text.secondary", display: "flex", alignItems: "center", gap: 1 }}>
              <CircularProgress size={13} />
              Analyzing {importProgress.current} of {importProgress.total}: <em>{importProgress.label}</em>…
            </DialogContentText>
          )}

          <DialogContentText sx={{ fontSize: 12, color: "text.secondary" }}>
            Note: AI extraction may not be perfect. Always review the results before confirming. No existing Pre-Referendum rows will be modified or deleted.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            onClick={() => setImportDisclaimerOpen(false)}
            disabled={importing}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleContinueImport}
            disabled={importing || Object.values(selectedForImport).every((v) => !v)}
            sx={{
              bgcolor: "var(--sa-btn-dark)",
              color: "#fff",
              fontWeight: 700,
              letterSpacing: 0.3,
              "&:hover": { bgcolor: "var(--sa-btn-dark-hover)" },
            }}
          >
            {importing
              ? <><CircularProgress size={14} sx={{ color: "inherit", mr: 1 }} />Analyzing…</>
              : `Analyze ${Object.values(selectedForImport).filter(Boolean).length} Doc${Object.values(selectedForImport).filter(Boolean).length !== 1 ? "s" : ""}`}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Review dialog */}
      <Dialog
        open={importReviewOpen}
        onClose={() => !importing && setImportReviewOpen(false)}
        maxWidth="md"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 3, p: 1 } } }}
      >
        <DialogTitle>
          Review extracted rows
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ fontSize: 13, mb: 2 }}>
            Found <strong>{importedRows.length}</strong> project items. Select which to add to the Pre-Referendum table.
          </DialogContentText>

          <Box sx={{ display: "flex", gap: 1, mb: 1.5 }}>
            <Button
              size="small"
              onClick={() =>
                setSelectedImported(Object.fromEntries(importedRows.map((r) => [r._key, true])))
              }
              sx={{ textTransform: "none", fontSize: 12 }}
            >
              Select All
            </Button>
            <Button
              size="small"
              onClick={() => setSelectedImported({})}
              sx={{ textTransform: "none", fontSize: 12 }}
            >
              Deselect All
            </Button>
          </Box>

          <Box sx={{ maxHeight: 400, overflowY: "auto", border: "1px solid var(--sa-border)", borderRadius: 1 }}>
            {importedRows.map((row) => (
              <Box
                key={row._key}
                sx={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 1,
                  px: 1.5,
                  py: 1,
                  bgcolor: "transparent",
                  borderBottom: "1px solid var(--sa-border-dim)",
                }}
              >
                <Checkbox
                  checked={!!selectedImported[row._key]}
                  onChange={(e) =>
                    setSelectedImported((prev) => ({ ...prev, [row._key]: e.target.checked }))
                  }
                  size="small"
                  sx={{ mt: 0.25, p: 0.5 }}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", mb: 0.25 }}>
                    {row.priority && (
                      <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.2, color: "var(--sa-text-dim)" }}>
                        #{row.priority}
                      </Typography>
                    )}
                    {row.reportTag && (
                      <Typography sx={{ fontSize: 11, letterSpacing: 0.2, color: "var(--sa-text-muted)" }}>
                        {row.reportTag}
                      </Typography>
                    )}
                    {row.cost && (
                      <Typography sx={{ fontSize: 11, fontWeight: 700, color: "#2e7d32" }}>
                        ${Number(row.cost).toLocaleString()}
                      </Typography>
                    )}
                  </Box>
                  <Typography sx={{ fontSize: 13, lineHeight: 1.4, color: "var(--sa-text)" }}>
                    {row.project}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            onClick={() => setImportReviewOpen(false)}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={confirmImport}
            sx={{
              bgcolor: "var(--sa-btn-dark)",
              color: "#fff",
              fontWeight: 700,
              letterSpacing: 0.3,
              "&:hover": { bgcolor: "var(--sa-btn-dark-hover)" },
            }}
          >
            Add {Object.values(selectedImported).filter(Boolean).length} Rows to Pre-Ref
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Add document
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
          <TextField
            label="Label"
            value={uploadLabel}
            onChange={(e) => setUploadLabel(e.target.value)}
            fullWidth
            size="small"
            placeholder="e.g. Site Survey"
          />
          <TextField
            label="Google Drive Link"
            value={uploadLink}
            onChange={(e) => setUploadLink(e.target.value)}
            fullWidth
            size="small"
            placeholder="https://drive.google.com/file/d/…/view"
            helperText="Paste any Google Drive share link — it will be embedded as a preview."
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => { setUploadOpen(false); setUploadLabel(""); setUploadLink(""); }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleUpload}
            disabled={!uploadLink.trim() || !uploadLabel.trim() || uploading}
            sx={{ bgcolor: "var(--sa-btn-dark)", "&:hover": { bgcolor: "var(--sa-btn-dark-hover)" } }}
          >
            {uploading ? <CircularProgress size={18} sx={{ color: "inherit" }} /> : "Add"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
