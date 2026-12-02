import { useMemo, useState, useEffect } from "react";
import { useAuthFetch } from "../hooks/useAuthFetch";
import { useDistricts } from "../hooks/useDistricts";
import { useNavigate, useParams } from "react-router-dom";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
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
    <Box sx={{ bgcolor: "var(--sa-card)", borderRadius: 2, pt: { xs: 2.5, md: 4.5 }, pb: { xs: 2.5, md: 4.5 }, px: { xs: 2, md: 4 } }}>
      <Typography
        sx={{
          color: "var(--sa-text)",
          textAlign: "center",
          letterSpacing: 8,
          fontWeight: 500,
          fontSize: { xs: 28, md: 40 },
          mb: 2,
        }}
      >
        Facilities Audit
      </Typography>

      <Paper sx={{ borderRadius: 1, overflow: "hidden", bgcolor: "#f6f6f6" }}>
        <Box
          sx={{
            bgcolor: "#dedede",
            px: 2,
            py: 1.25,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          

          <Box sx={{ display: "flex", gap: 1 }}>
            <Button
              size="small"
              variant="contained"
              onClick={openImportDialog}
              disabled={importing}
              sx={{
                bgcolor: "#2b2b2b",
                color: "#fff",
                fontSize: 11,
                letterSpacing: 1.5,
                fontWeight: 700,
                px: 2,
                "&:hover": { bgcolor: "#444" },
              }}
            >
              {importing ? "Reading…" : "IMPORT TO PRE-REF"}
            </Button>

            <Button
              size="small"
              variant="contained"
              onClick={() => setUploadOpen(true)}
              sx={{
                bgcolor: "#2b2b2b",
                color: "#fff",
                fontSize: 11,
                letterSpacing: 1.5,
                fontWeight: 700,
                px: 2,
                "&:hover": { bgcolor: "#444" },
              }}
            >
              + ADD DOCUMENT
            </Button>
          </Box>
        </Box>

        <Divider />

        <Box sx={{ bgcolor: "#fff" }}>
          {allDocs.length === 0 && (
            <Typography sx={{ color: "text.secondary", fontSize: 14, textAlign: "center", py: 4 }}>
              No documents added yet.
            </Typography>
          )}
          {allDocs.map((doc, idx) => (
            <Box key={doc.id}>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  px: 2.5,
                  py: 1.5,
                  bgcolor: previewDoc?.id === doc.id ? "#e8e8e8" : idx % 2 === 0 ? "#fafafa" : "#fff",
                  borderBottom: "1px solid rgba(0,0,0,0.07)",
                  cursor: "pointer",
                  "&:hover": { bgcolor: "#efefef" },
                }}
                onClick={() => setPreviewDoc(previewDoc?.id === doc.id ? null : doc)}
              >
                <Typography sx={{ fontWeight: 600, fontSize: 14, color: "#222", letterSpacing: 0.5 }}>
                  {doc.label}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Typography sx={{ fontSize: 11, color: "#888" }}>
                    {previewDoc?.id === doc.id ? "▲" : "▼"}
                  </Typography>
                  {doc.dynamic && (
                    <Button
                      size="small"
                      color="error"
                      onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
                      sx={{ fontSize: 11, minWidth: 0, px: 1.5 }}
                    >
                      Remove
                    </Button>
                  )}
                </Box>
              </Box>
              {previewDoc?.id === doc.id && (
                <Box sx={{ bgcolor: "#f0f0f0", pt: 3, pb: 3, px: 1.5, borderBottom: "1px solid rgba(0,0,0,0.07)" }}>
                  <Box
                    component="iframe"
                    src={doc.url}
                    title={doc.label}
                    sx={{
                      display: "block",
                      width: "100%",
                      height: { xs: "55vh", md: "72vh" },
                      border: "none",
                      borderRadius: 1,
                    }}
                  />
                </Box>
              )}
            </Box>
          ))}
        </Box>
      </Paper>

      {/* PDF selection + disclaimer dialog */}
      <Dialog
        open={importDisclaimerOpen}
        onClose={() => !importing && setImportDisclaimerOpen(false)}
        maxWidth="sm"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 3, p: 1 } } }}
      >
        <DialogTitle sx={{ fontWeight: 700, letterSpacing: 2, fontSize: 15 }}>
          IMPORT TO PRE-REFERENDUM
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

          <Box sx={{ border: "1px solid rgba(0,0,0,0.12)", borderRadius: 1, overflow: "hidden" }}>
            {allDocsForImport.map((doc, idx) => (
              <Box
                key={doc.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  px: 1.5,
                  py: 0.75,
                  bgcolor: idx % 2 === 0 ? "#fafafa" : "#fff",
                  borderBottom: idx < allDocsForImport.length - 1 ? "1px solid rgba(0,0,0,0.07)" : "none",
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
                <Typography sx={{ fontSize: 13, flex: 1, color: "#222" }}>{doc.label}</Typography>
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
              bgcolor: "#2b2b2b",
              color: "#fff",
              fontWeight: 700,
              letterSpacing: 1.5,
              "&:hover": { bgcolor: "#444" },
            }}
          >
            {importing
              ? <><CircularProgress size={14} sx={{ color: "#fff", mr: 1 }} />Analyzing…</>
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
        <DialogTitle sx={{ fontWeight: 700, letterSpacing: 2, fontSize: 15 }}>
          REVIEW EXTRACTED ROWS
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

          <Box sx={{ maxHeight: 400, overflowY: "auto", border: "1px solid rgba(0,0,0,0.12)", borderRadius: 1 }}>
            {importedRows.map((row, idx) => (
              <Box
                key={row._key}
                sx={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 1,
                  px: 1.5,
                  py: 1,
                  bgcolor: idx % 2 === 0 ? "#fafafa" : "#fff",
                  borderBottom: "1px solid rgba(0,0,0,0.07)",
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
                      <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: 1, color: "#555" }}>
                        #{row.priority}
                      </Typography>
                    )}
                    {row.reportTag && (
                      <Typography sx={{ fontSize: 11, letterSpacing: 1, color: "#888" }}>
                        {row.reportTag}
                      </Typography>
                    )}
                    {row.cost && (
                      <Typography sx={{ fontSize: 11, fontWeight: 700, color: "#2e7d32" }}>
                        ${Number(row.cost).toLocaleString()}
                      </Typography>
                    )}
                  </Box>
                  <Typography sx={{ fontSize: 13, lineHeight: 1.4, color: "#222" }}>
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
              bgcolor: "#2b2b2b",
              color: "#fff",
              fontWeight: 700,
              letterSpacing: 1.5,
              "&:hover": { bgcolor: "#444" },
            }}
          >
            Add {Object.values(selectedImported).filter(Boolean).length} Rows to Pre-Ref
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, letterSpacing: 2, fontSize: 15 }}>
          ADD DOCUMENT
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
            sx={{ bgcolor: "#2b2b2b", "&:hover": { bgcolor: "#444" } }}
          >
            {uploading ? <CircularProgress size={18} sx={{ color: "#fff" }} /> : "Add"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
