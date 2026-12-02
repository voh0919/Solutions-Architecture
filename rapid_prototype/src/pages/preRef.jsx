import { useMemo, useState, memo, useEffect, useRef } from "react";
import { useAuthFetch } from "../hooks/useAuthFetch";
import { useNavigate, useParams } from "react-router-dom";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";

import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";

import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import ListItemText from "@mui/material/ListItemText";
import ListItemIcon from "@mui/material/ListItemIcon";

import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";

import TextField from "@mui/material/TextField";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DoneIcon from "@mui/icons-material/Done";
import FilterListIcon from "@mui/icons-material/FilterList";
import SortIcon from "@mui/icons-material/Sort";
import CheckIcon from "@mui/icons-material/Check";
import DeleteIcon from "@mui/icons-material/Delete";
import SendIcon from "@mui/icons-material/Send";
import DownloadIcon from "@mui/icons-material/Download";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import { useDistricts } from "../hooks/useDistricts";
import { formatCellDisplay } from "../utils/formatCell";


const DISTRICTS = {
  "fair-lawn": "FAIR LAWN",
  "hasbrouck-heights": "HASBROUCK HEIGHTS",
  "northern-highlands": "NORTHERN HIGHLANDS",
};

const columns = [
  "PRIORITY",
  "REPORT\nTAG",
  "POTENTIAL PROJECTS",
  "INCLUDE IN\nPROJECT Y/N",
  "QTY",
  "UNIT",
  "COST",
  "CASEWORK /\nFURNITURE",
  "TECHNOLOGY",
  "CONTRACTOR\nOH&P 10%",
  "CONTRACTOR\nGEN COND 5%",
  "TOTAL\nCONSTRUCTION\nCOSTS",
  "PROFESSIONAL\nSERVICE FEES",
  "DESIGN\nCONTINGENCY\n2.5%",
  "CONSTRUCTION\nMANAGER",
  "TESTING\nCONSULTANT\nFEES",
  "ENVIRONMENTAL\nCONSULTANT\nFEES",
  "DOE REVIEW\nFEES",
  "CODING /\nLEGAL FEES",
  "REIMBURSABLE\nEXPENSES",
  "TOTAL\nSOFT COSTS",
  "CONSTRUCTION\nCONTINGENCY\n10%",
  "TOTAL\nPROJECT COST",
  "POTENTIAL\nDEBT SVC AID",
  "FINAL COST AFTER\nDEBT SERVICE AID",
];

const PRE_REF_DEFAULT_COL_WIDTHS = [
  140, 170, 360, 210, 140, 120, 150,
  120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120,
];

const SORT_OPTIONS = [
  { id: "priority-asc", label: "Priority tag (increasing)" },
  { id: "priority-desc", label: "Priority tag (decreasing)" },
  { id: "cost-asc", label: "Sort by cost (low → high)" },
  { id: "cost-desc", label: "Sort by cost (high → low)" },
];

const FIELD_TYPES = {
  priority:                    "number",
  qty:                         "number",
  cost:                        "currency",
  caseworkFurniture:           "currency",
  technology:                  "currency",
  professionalServiceFees:     "currency",
  constructionManager:         "currency",
  testingConsultantFees:       "currency",
  environmentalConsultantFees: "currency",
  doeReviewFees:               "currency",
  codingLegalFees:             "currency",
  reimbursableExpenses:        "currency",
  potentialDebtSvcAid:         "currency",
};

const CURRENCY_FIELDS = new Set(Object.keys(FIELD_TYPES).filter((k) => FIELD_TYPES[k] === "currency"));

const FIELD_INPUT_MODES = {
  number:   "numeric",
  currency: "decimal",
  date:     "numeric",
  text:     "text",
};

const filterByType = (val, type) => {
  if (type === "number")   return val.replace(/[^0-9.-]/g, "");
  if (type === "currency") return val.replace(/[^0-9$,.-]/g, "");
  if (type === "date")     return val.replace(/[^0-9/\-]/g, "");
  return val;
};

const EditableText = memo(
  ({
    rowId,
    field,
    value,
    align = "center",
    multiline = false,
    minRows = 1,
    fontWeight,
    letterSpacing,
    editMode,
    updateCell,
  }) => {
    const fieldType = FIELD_TYPES[field] ?? "text";
    if (!editMode) return field === "priority" ? value : formatCellDisplay(value, fieldType);

    return (
      <TextField
        value={value ?? ""}
        onChange={(e) => updateCell(rowId, field, filterByType(e.target.value, fieldType))}
        variant="standard"
        fullWidth
        multiline={multiline}
        minRows={minRows}
        inputProps={{ inputMode: FIELD_INPUT_MODES[fieldType], "aria-label": field }}
        InputProps={{
          disableUnderline: true,
          sx: {
            fontSize: 12,
            fontWeight,
            letterSpacing,
            textAlign: align,
            lineHeight: 1.25,
            p: 0.5,
            color: "var(--sheet-text)",
          },
        }}
      />
    );
  }
);

const parseMoney = (v) => {
  if (v == null) return 0;
  const n = String(v).replace(/[^0-9.-]+/g, "");
  const out = Number(n);
  return Number.isFinite(out) ? out : 0;
};

const formatCurrencyInput = (v) => {
  if (v === "" || v == null) return "";
  const raw = String(v).replace(/[^0-9.-]/g, "");
  if (!raw) return "";
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return "";
  const abs = Math.abs(n).toFixed(2);
  const [intPart, decPart] = abs.split(".");
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return n < 0 ? `-$${formattedInt}.${decPart}` : `$${formattedInt}.${decPart}`;
};

const fmt = (n) => {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "$0";
  return n < 0
    ? `-$${Math.abs(Math.round(n)).toLocaleString()}`
    : `$${Math.round(n).toLocaleString()}`;
};

const PRE_REF_RAW_FIELDS = [
  "cost", "caseworkFurniture", "technology", "professionalServiceFees",
  "constructionManager", "testingConsultantFees", "environmentalConsultantFees",
  "doeReviewFees", "codingLegalFees", "reimbursableExpenses", "potentialDebtSvcAid",
];

const PRE_REF_FORMULA_ORDER = [
  "contractorOHP", "contractorGenCond", "totalConstructionCosts",
  "designContingency", "totalSoftCosts", "constructionContingency",
  "totalProjectCost", "finalCostAfterDebtServiceAid",
];

const PRE_REF_HARDCODED_EXPRESSIONS = {
  contractorOHP:          "(cost + caseworkFurniture + technology) * 0.1",
  contractorGenCond:      "(cost + caseworkFurniture + technology) * 0.05",
  totalConstructionCosts: "cost + caseworkFurniture + technology + contractorOHP + contractorGenCond",
  designContingency:      "(totalConstructionCosts + professionalServiceFees) * 0.025",
  totalSoftCosts:         "professionalServiceFees + designContingency + constructionManager + testingConsultantFees + environmentalConsultantFees + doeReviewFees + codingLegalFees + reimbursableExpenses",
  constructionContingency: "totalConstructionCosts * 0.1",
  totalProjectCost:       "totalConstructionCosts + totalSoftCosts + constructionContingency",
  finalCostAfterDebtServiceAid: "totalProjectCost - potentialDebtSvcAid",
};

const PRE_REF_FORMULA_LABELS = {
  contractorOHP:                "(Cost + Casework + Technology) × 10%",
  contractorGenCond:            "(Cost + Casework + Technology) × 5%",
  totalConstructionCosts:       "Cost + Casework + Technology + OH&P + Gen Cond",
  designContingency:            "(Total Constr. + Prof. Fees) × 2.5%",
  totalSoftCosts:               "Prof. Fees + Design Cont. + Constr. Mgr + Testing + Environmental + DOE + Legal + Reimbursable",
  constructionContingency:      "Total Construction × 10%",
  totalProjectCost:             "Total Construction + Total Soft Costs + Constr. Contingency",
  finalCostAfterDebtServiceAid: "Total Project Cost − Potential Debt Svc Aid",
};

const PRE_REF_COL_TO_FIELD = [
  null, null, null, null, null, null, null,
  "caseworkFurniture", "technology", "contractorOHP", "contractorGenCond",
  "totalConstructionCosts", "professionalServiceFees", "designContingency",
  "constructionManager", "testingConsultantFees", "environmentalConsultantFees",
  "doeReviewFees", "codingLegalFees", "reimbursableExpenses",
  "totalSoftCosts", "constructionContingency", "totalProjectCost",
  "potentialDebtSvcAid", "finalCostAfterDebtServiceAid",
];


const evaluateExpression = (expr, vals) => {
  try {
    const keys = Object.keys(vals);
    const values = Object.values(vals).map((v) => (Number.isFinite(v) ? v : 0));
    // eslint-disable-next-line no-new-func
    const fn = new Function(...keys, `"use strict"; return (${expr});`);
    const result = fn(...values);
    return typeof result === "number" && Number.isFinite(result) ? result : NaN;
  } catch {
    return NaN;
  }
};

const computePreRefFormulas = (row) => {
  const vals = {};
  for (const f of PRE_REF_RAW_FIELDS) vals[f] = parseMoney(row[f]);
  for (const field of PRE_REF_FORMULA_ORDER) {
    const expr = PRE_REF_HARDCODED_EXPRESSIONS[field];
    const r = expr ? evaluateExpression(expr, vals) : NaN;
    vals[field] = Number.isFinite(r) ? r : 0;
  }
  return vals;
};

const FormulaCell = memo(({ computedValue, label }) => (
  <Tooltip title={<Box sx={{ fontSize: 12 }}><strong>fx</strong>&nbsp;{label}</Box>} arrow placement="top">
    <Box
      sx={{
        bgcolor: "rgba(66,133,244,0.10)",
        borderRadius: 0.5,
        px: 0.75,
        py: 0.25,
        cursor: "default",
        fontSize: 12,
        display: "flex",
        alignItems: "center",
        gap: 0.5,
        justifyContent: "center",
        userSelect: "none",
      }}
    >
      <Box component="span" sx={{ fontSize: 9, color: "var(--sheet-link)", fontWeight: 700, lineHeight: 1, fontFamily: "monospace" }}>fx</Box>
      <Box component="span">{computedValue}</Box>
    </Box>
  </Tooltip>
));

const parsePriority = (v) => {
  const out = Number(String(v ?? "").trim());
  return Number.isFinite(out) ? out : Number.POSITIVE_INFINITY;
};

export default function PreRef({ districtSlug, onBack, onNavigateToPost }) {
  const authFetch = useAuthFetch();
  const navigate = useNavigate();
  const params = useParams();
  const district = districtSlug ?? params.district;
  const { districts: allDistricts } = useDistricts();
  const districtName = allDistricts.find((d) => d.slug === district)?.name ?? DISTRICTS[district] ?? "DISTRICT";

  // inline edit mode
  const [editMode, setEditMode] = useState(false);

  // fullscreen modal
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [fullscreenSnapshot, setFullscreenSnapshot] = useState(null);
  const [fullscreenSaving, setFullscreenSaving] = useState(false);
  const [fullscreenWasEditing, setFullscreenWasEditing] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  const [includeFilter, setIncludeFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [rowsState, setRowsState] = useState([]);
  const [filterAnchorEl, setFilterAnchorEl] = useState(null);
  const filterOpen = Boolean(filterAnchorEl);
  const [selectedSort, setSelectedSort] = useState("priority-asc");
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportingSheet, setExportingSheet] = useState(false);

  const [colWidths, setColWidths] = useState(() => [...PRE_REF_DEFAULT_COL_WIDTHS]);
  const resizingRef = useRef(null);

  useEffect(() => {
    const onMouseMove = (e) => {
      if (!resizingRef.current) return;
      const { colIdx, startX, startWidth } = resizingRef.current;
      const delta = e.clientX - startX;
      setColWidths((prev) => {
        const next = [...prev];
        next[colIdx] = Math.max(60, startWidth + delta);
        return next;
      });
    };
    const onMouseUp = () => {
      if (resizingRef.current) {
        resizingRef.current = null;
        document.body.style.cursor = "";
      }
    };
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
    return () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };
  }, []);

  const openFilterMenu = (e) => setFilterAnchorEl(e.currentTarget);
  const closeFilterMenu = () => setFilterAnchorEl(null);

  const exportToSheets = async () => {
    if (!district) return;
    setExportingSheet(true);
    try {
      const resp = await authFetch("/api/preref/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ districtSlug: district }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.url) {
        alert("Export failed: " + (data.detail ?? data.error ?? "Unknown error"));
        return;
      }
      window.open(data.url + "?authuser=0", "_blank");
    } catch (e) {
      console.error("Export failed:", e);
      alert("Export failed — check console");
    } finally {
      setExportingSheet(false);
    }
  };

  const handleExport = async () => {
    if (!district) return;
    setExporting(true);
    try {
      const resp = await authFetch("/api/postref/import-from-preref", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ districtSlug: district }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        console.error("Export failed:", data);
        alert(data?.error ?? "Export failed");
        return;
      }
      setExportDialogOpen(false);
      if (typeof onNavigateToPost === "function") onNavigateToPost();
    } catch (e) {
      console.error("Export crashed:", e);
      alert("Export failed — check console");
    } finally {
      setExporting(false);
    }
  };

  const pickSort = (id) => {
    setSelectedSort(id);
    closeFilterMenu();
  };

  const selectedLabel =
    SORT_OPTIONS.find((o) => o.id === selectedSort)?.label ?? "Filter";

  useEffect(() => {
    if (!district) return;
    (async () => {
      try {
        const resp = await authFetch(
          `/api/preref/rows?districtSlug=${encodeURIComponent(district)}`
        );
        const data = await resp.json();
        setRowsState(Array.isArray(data?.rows) ? data.rows : []);
      } catch (e) {
        console.error("Failed to load preref rows:", e);
        setRowsState([]);
      }
    })();
  }, [district]);

  const rows = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    let out = rowsState.filter((r) => {
      if (
        includeFilter !== "all" &&
        String(r.include ?? "").toUpperCase() !== includeFilter
      )
        return false;

      if (term) {
        const haystack = [r.priority, r.reportTag, r.project, r.qty, r.unit, r.cost]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }

      return true;
    });

    const sorted = [...out];
    switch (selectedSort) {
      case "priority-asc":
        sorted.sort((a, b) => parsePriority(a.priority) - parsePriority(b.priority));
        break;
      case "priority-desc":
        sorted.sort((a, b) => parsePriority(b.priority) - parsePriority(a.priority));
        break;
      case "cost-asc":
        sorted.sort((a, b) => parseMoney(a.cost) - parseMoney(b.cost));
        break;
      case "cost-desc":
        sorted.sort((a, b) => parseMoney(b.cost) - parseMoney(a.cost));
        break;
      default:
        break;
    }

    return sorted;
  }, [rowsState, includeFilter, searchTerm, selectedSort]);

  const updateCell = (rowId, key, value) => {
    setRowsState((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [key]: value } : r))
    );
  };

  const setInclude = (rowId, value) => {
    setRowsState((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, include: value } : r))
    );
  };

  const saveAll = async () => {
    if (!district) return;
    const formattedRows = rowsState.map((row) => {
      const updated = { ...row };
      for (const field of CURRENCY_FIELDS) {
        if (updated[field] !== undefined) updated[field] = formatCurrencyInput(updated[field]);
      }
      return updated;
    });
    setRowsState(formattedRows);
    try {
      const resp = await authFetch("/api/preref/rows", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ districtSlug: district, rows: formattedRows }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        console.error("Failed to save rows:", data);
        return;
      }
      setRowsState(Array.isArray(data?.rows) ? data.rows : []);
    } catch (e) {
      console.error("Failed to save rows:", e);
    }
  };

  // inline edit
  const toggleEdit = async () => {
    if (editMode) {
      await saveAll();
      setEditMode(false);
    } else {
      setEditMode(true);
      openFullscreen();
    }
  };

  // fullscreen modal
  const openFullscreen = () => {
    setFullscreenWasEditing(editMode);
    setFullscreenSnapshot(rowsState.map((r) => ({ ...r })));
    setFullscreenOpen(true);
  };

  const handleFullscreenDone = async () => {
    setFullscreenSaving(true);
    try {
      await saveAll();
      setFullscreenOpen(false);
      setFullscreenSnapshot(null);
      if (editMode) setEditMode(false);
    } finally {
      setFullscreenSaving(false);
    }
  };

  const handleFullscreenCancel = () => {
    const hasChanges =
      editMode &&
      fullscreenSnapshot !== null &&
      JSON.stringify(rowsState) !== JSON.stringify(fullscreenSnapshot);
    if (hasChanges) {
      setCancelConfirmOpen(true);
      return;
    }
    if (fullscreenSnapshot !== null) setRowsState(fullscreenSnapshot);
    if (!fullscreenWasEditing) setEditMode(false);
    setFullscreenOpen(false);
    setFullscreenSnapshot(null);
  };

  const handleConfirmDiscard = () => {
    setCancelConfirmOpen(false);
    if (fullscreenSnapshot !== null) setRowsState(fullscreenSnapshot);
    if (!fullscreenWasEditing) setEditMode(false);
    setFullscreenOpen(false);
    setFullscreenSnapshot(null);
  };

  const addRow = async () => {
    if (!district) return;
    const tempId = `temp-${Date.now()}`;
    setRowsState((prev) => [
      ...prev,
      {
        id: tempId,
        priority: "",
        reportTag: "",
        project: "",
        include: "Y",
        qty: "",
        unit: "",
        cost: "",
        caseworkFurniture: "",
        technology: "",
        contractorOHP: "",
        contractorGenCond: "",
        totalConstructionCosts: "",
        professionalServiceFees: "",
        designContingency: "",
        constructionManager: "",
        testingConsultantFees: "",
        environmentalConsultantFees: "",
        doeReviewFees: "",
        codingLegalFees: "",
        reimbursableExpenses: "",
        totalSoftCosts: "",
        constructionContingency: "",
        totalProjectCost: "",
        potentialDebtSvcAid: "",
        finalCostAfterDebtServiceAid: "",
      },
    ]);

    try {
      const resp = await authFetch("/api/preref/rows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          districtSlug: district,
          row: { priority: "", reportTag: "", project: "", include: "Y", qty: "", unit: "", cost: "" },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        console.error("Failed to create row:", data);
        setRowsState((prev) => prev.filter((r) => r.id !== tempId));
        return;
      }
      setRowsState((prev) => prev.map((r) => (r.id === tempId ? data.row : r)));
    } catch (e) {
      console.error("Failed to create row:", e);
      setRowsState((prev) => prev.filter((r) => r.id !== tempId));
    }
  };

  const deleteRow = async (rowId) => {
    if (!rowId || String(rowId).startsWith("temp-")) {
      setRowsState((prev) => prev.filter((r) => r.id !== rowId));
      return;
    }
    const idStr = String(rowId);
    try {
      const res = await authFetch(`/api/preref/${encodeURIComponent(idStr)}`, {
        method: "DELETE",
      });
      let body = null;
      try { body = await res.json(); } catch {}
      if (!res.ok) {
        console.error("Delete failed:", res.status, body);
        alert(body?.error ?? `Delete failed (${res.status})`);
        return;
      }
      setRowsState((prev) => prev.filter((r) => String(r.id) !== idStr));
    } catch (err) {
      console.error("Delete crashed:", err);
      alert("Delete crashed — check console");
    }
  };

  const btnPrimary = { bgcolor: "#f28c18", color: "var(--sa-on-accent)", fontWeight: 700, textTransform: "none", letterSpacing: 0, boxShadow: "none", borderRadius: 1.5, "&:hover": { bgcolor: "#e07d10", boxShadow: "none" } };
  const btnDark    = { bgcolor: "var(--sa-btn-dark)", color: "#fff", fontWeight: 600, textTransform: "none", letterSpacing: 0, boxShadow: "none", borderRadius: 1.5, "&:hover": { bgcolor: "var(--sa-btn-dark-hover)", boxShadow: "none" } };
  const btnSubtle  = { bgcolor: "var(--sa-btn-inactive)", color: "var(--sa-btn-inactive-text)", fontWeight: 600, textTransform: "none", letterSpacing: 0, boxShadow: "none", borderRadius: 1.5, "&:hover": { bgcolor: "var(--sa-btn-inactive-hover)", boxShadow: "none" } };

  // isFullscreen=true → sticky headers, no outline, borderRadius 0
  const editableCellSx = (isEditing, align = "center") => ({
    textAlign: align,
    whiteSpace: "pre-line",
    lineHeight: 1.25,
    ...(isEditing
      ? {
          bgcolor: "var(--sheet-edit-bg)",
          outline: "1px dashed var(--sa-input-border)",
          outlineOffset: "-6px",
        }
      : {}),
  });

  const includeDisplay = (row, isEditing) => {
    const val = row.include;
    if (!isEditing) return val;

    const selectedBg = (x) => (x === val ? "primary.main" : "var(--sa-btn-inactive)");
    const selectedText = (x) => (x === val ? "var(--sa-on-accent)" : "var(--sa-btn-inactive-text)");
    const chipSx = (x) => ({
      px: 1.2,
      py: 0.6,
      borderRadius: 2,
      bgcolor: selectedBg(x),
      color: selectedText(x),
      fontWeight: 700,
      fontSize: 12,
      letterSpacing: 0.2,
      cursor: "pointer",
      userSelect: "none",
      "&:hover": { opacity: 0.9 },
    });

    return (
      <Box sx={{ display: "flex", justifyContent: "center", gap: 1 }}>
        <Box onClick={() => setInclude(row.id, "Y")} sx={chipSx("Y")}>Y</Box>
        <Box onClick={() => setInclude(row.id, "N")} sx={chipSx("N")}>N</Box>
      </Box>
    );
  };

  const renderTable = (isEditing, isFullscreen = false) => {
    const cellSx = isFullscreen
      ? (align = "center") => ({
          textAlign: align,
          whiteSpace: "pre-line",
          lineHeight: 1.4,
          p: "3px 8px",
          bgcolor: "var(--sheet-bg)",
          verticalAlign: "middle",
          "&:focus-within": {
            outline: "2px solid var(--orange)",
            outlineOffset: "-2px",
            position: "relative",
            zIndex: 1,
          },
        })
      : (align = "center") => editableCellSx(isEditing, align);

    return (
    <Paper
      sx={{
        bgcolor: "var(--sheet-bg)",
        borderRadius: isFullscreen ? 0 : "0 0 8px 8px",
        position: "relative",
        overflow: isFullscreen ? "visible" : "hidden",
        outline: isEditing && !isFullscreen ? "3px solid rgba(242,140,24,0.6)" : "none",
        outlineOffset: isEditing && !isFullscreen ? "2px" : 0,
      }}
    >
      <TableContainer tabIndex={isFullscreen ? undefined : 0} aria-label="Projects table" sx={isFullscreen ? { overflow: "visible" } : { "&:focus-visible": { outline: "2px solid var(--orange)", outlineOffset: -2 } }}>
        <Table
          stickyHeader={isFullscreen}
          sx={{
            tableLayout: "fixed",
            "& td, & th": { border: "1px solid var(--sheet-border)", color: "var(--sheet-text)" },
            ...(isFullscreen ? { "& td": { height: 40 } } : {}),
          }}
        >
          <colgroup>
            {colWidths.map((w, i) => <col key={i} style={{ width: w }} />)}
          </colgroup>
          <TableHead>
            <TableRow>
              {columns.map((c, colIdx) => {
                const field = PRE_REF_COL_TO_FIELD[colIdx];
                const isFormulaCol = field && field in PRE_REF_FORMULA_LABELS;
                return (
                <TableCell
                  key={c}
                  align="center"
                  sx={{
                    position: "relative",
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: 0,
                    py: 1.25,
                    whiteSpace: "pre-line",
                    lineHeight: 1.35,
                    bgcolor: "var(--sheet-head-bg)",
                    color: "var(--sheet-head-text)",
                    borderBottom: "1px solid var(--sa-border) !important",
                    userSelect: "none",
                    overflow: "hidden",
                  }}
                >
                  {isFormulaCol ? (
                    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5 }}>
                      <span>{c}</span>
                      <Tooltip title={PRE_REF_FORMULA_LABELS[field]} placement="top">
                        <Box
                          component="span"
                          sx={{
                            fontSize: 8, fontWeight: 700, fontFamily: "monospace", cursor: "default",
                            color: "var(--sheet-link)",
                            bgcolor: "rgba(66,133,244,0.12)",
                            borderRadius: 0.5, px: 0.5, py: 0.1, lineHeight: 1.6,
                          }}
                        >
                          fx
                        </Box>
                      </Tooltip>
                    </Box>
                  ) : c}
                  {isEditing && (
                    <Box
                      onMouseDown={(e) => {
                        e.preventDefault();
                        resizingRef.current = { colIdx, startX: e.clientX, startWidth: colWidths[colIdx] };
                        document.body.style.cursor = "col-resize";
                      }}
                      sx={{
                        position: "absolute",
                        top: 0,
                        right: 0,
                        width: 6,
                        height: "100%",
                        cursor: "col-resize",
                        zIndex: 10,
                        "&:hover": { bgcolor: "rgba(242,140,24,0.5)" },
                      }}
                    />
                  )}
                </TableCell>
                );
              })}
            </TableRow>
          </TableHead>

          <TableBody>
            {rows.map((row) => {
              const preRefComputed = computePreRefFormulas(row);
              return (
              <TableRow
                key={row.id}
                sx={{ bgcolor: isEditing ? "var(--sheet-edit-bg)" : "var(--sheet-bg)" }}
              >
                <TableCell
                  sx={{ width: 140, ...cellSx("center"), fontWeight: 700 }}
                >
                  {isEditing ? (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <IconButton
                        size="small"
                        onClick={() => void deleteRow(row.id)}
                        sx={{
                          color: "error.main",
                          bgcolor: "rgba(176,0,32,0.08)",
                          "&:hover": { bgcolor: "rgba(176,0,32,0.15)" },
                        }}
                        aria-label="Delete row"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                      <Box sx={{ flex: 1 }}>
                        <EditableText
                          rowId={row.id} field="priority" value={row.priority}
                          align="center" fontWeight={700} letterSpacing={0.4}
                          editMode={isEditing} updateCell={updateCell}
                        />
                      </Box>
                    </Box>
                  ) : (
                    <EditableText
                      rowId={row.id} field="priority" value={row.priority}
                      align="center" fontWeight={700} letterSpacing={0.4}
                      editMode={isEditing} updateCell={updateCell}
                    />
                  )}
                </TableCell>

                <TableCell sx={{ width: 170, ...cellSx("center") }}>
                  <EditableText
                    rowId={row.id} field="reportTag" value={row.reportTag}
                    align="center" letterSpacing={0.4} editMode={isEditing} updateCell={updateCell}
                  />
                </TableCell>

                <TableCell sx={{ minWidth: 360, ...cellSx("left") }}>
                  <EditableText
                    rowId={row.id} field="project" value={row.project}
                    align="left" multiline minRows={2} letterSpacing={0}
                    editMode={isEditing} updateCell={updateCell}
                  />
                </TableCell>

                <TableCell sx={{ width: 210, ...cellSx("center") }}>
                  {includeDisplay(row, isEditing)}
                </TableCell>

                <TableCell sx={{ width: 140, ...cellSx("center") }}>
                  <EditableText
                    rowId={row.id} field="qty" value={row.qty}
                    align="center" letterSpacing={0.4} editMode={isEditing} updateCell={updateCell}
                  />
                </TableCell>

                <TableCell sx={{ width: 120, ...cellSx("center") }}>
                  <EditableText
                    rowId={row.id} field="unit" value={row.unit}
                    align="center" letterSpacing={0.4} editMode={isEditing} updateCell={updateCell}
                  />
                </TableCell>

                <TableCell sx={{ width: 150, ...cellSx("center"), fontWeight: 700 }}>
                  <EditableText
                    rowId={row.id} field="cost" value={row.cost}
                    align="center" fontWeight={700} letterSpacing={0.4}
                    editMode={isEditing} updateCell={updateCell}
                  />
                </TableCell>

                {[
                  "caseworkFurniture",
                  "technology",
                  "contractorOHP",
                  "contractorGenCond",
                  "totalConstructionCosts",
                  "professionalServiceFees",
                  "designContingency",
                  "constructionManager",
                  "testingConsultantFees",
                  "environmentalConsultantFees",
                  "doeReviewFees",
                  "codingLegalFees",
                  "reimbursableExpenses",
                  "totalSoftCosts",
                  "constructionContingency",
                  "totalProjectCost",
                  "potentialDebtSvcAid",
                  "finalCostAfterDebtServiceAid",
                ].map((field) => {
                  const hasFormula = field in PRE_REF_FORMULA_LABELS;
                  const label = PRE_REF_FORMULA_LABELS[field] || "";
                  return (
                  <TableCell key={field} sx={{ width: isEditing ? 160 : 120, ...cellSx("center") }}>
                    {hasFormula ? (
                      <FormulaCell computedValue={fmt(preRefComputed[field])} label={label} />
                    ) : (
                      <EditableText
                        rowId={row.id} field={field} value={row[field]}
                        align="center" letterSpacing={0.2} editMode={isEditing} updateCell={updateCell}
                      />
                    )}
                  </TableCell>
                  );
                })}
              </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
    );
  };

  return (
    <Box sx={{ bgcolor: "var(--sa-card)", borderRadius: 3, boxShadow: "var(--sa-shadow)", overflow: "hidden", pt: { xs: 2.5, md: 3 }, pb: 0 }}>
      {/* ── Header ── */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          mb: 1.75,
          px: { xs: 2.5, md: 4.5 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", flex: 1 }}>
          <Typography component="h2" className="sa-display" sx={{ color: "var(--sa-text)", letterSpacing: "-0.015em", fontWeight: 600, fontSize: { xs: 20, md: 22 } }}>
            Pre-Ref
          </Typography>
          {editMode && (
            <Chip
              label="Editing"
              size="small"
              sx={{ ml: 0.5, bgcolor: "var(--sa-accent-soft)", color: "var(--sa-accent-text)", fontWeight: 600, letterSpacing: 0 }}
            />
          )}
        </Box>

        {/* Desktop buttons */}
        <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 1 }}>
          {editMode ? (
            <>
              <Button variant="contained" startIcon={<AddIcon />} onClick={addRow} sx={btnDark}>
                Add row
              </Button>
              <Button variant="contained" startIcon={<DoneIcon />} onClick={toggleEdit} sx={btnPrimary}>
                Done
              </Button>
              <Button variant="contained" startIcon={<FilterListIcon />} onClick={openFilterMenu} sx={btnSubtle}>
                Filter
              </Button>
            </>
          ) : (
            <>
              <Tooltip describeChild title={exportingSheet ? "Downloading…" : "Download"}>
                <span>
                  <IconButton onClick={exportToSheets} disabled={exportingSheet} size="small" aria-label="Download" sx={{ color: "var(--sa-text-dim)", "&:hover": { color: "var(--sa-text)" } }}>
                    <DownloadIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Button variant="contained" startIcon={<SendIcon />} onClick={() => setExportDialogOpen(true)} sx={btnDark}>
                Send to Post-Ref
              </Button>
              <Button variant="contained" startIcon={<EditIcon />} onClick={toggleEdit} sx={btnPrimary}>
                Edit
              </Button>
              <Button variant="contained" startIcon={<FilterListIcon />} onClick={openFilterMenu} sx={btnSubtle}>
                Filter
              </Button>
            </>
          )}
        </Box>

        {/* Mobile buttons */}
        <Box sx={{ display: { xs: "flex", md: "none" }, alignItems: "center", gap: 0.5 }}>
          {!editMode && (
            <>
              <Tooltip describeChild title="Download">
                <span>
                  <IconButton onClick={exportToSheets} disabled={exportingSheet} size="small" aria-label="Download" sx={{ color: "var(--sa-text-dim)" }}>
                    <DownloadIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Send to Post-Ref">
                <IconButton onClick={() => setExportDialogOpen(true)} size="small" sx={{ color: "var(--sa-text-dim)" }}>
                  <SendIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </>
          )}
          <Tooltip title="Filter">
            <IconButton onClick={openFilterMenu} size="small" sx={{ color: filterOpen ? "var(--sa-accent-text)" : "var(--sa-text-dim)" }}>
              <FilterListIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button variant="contained" startIcon={editMode ? <DoneIcon /> : <EditIcon />} onClick={toggleEdit}
            sx={{ ...btnPrimary, ml: 0.5 }}>
            {editMode ? "Done" : "Edit"}
          </Button>
        </Box>
      </Box>

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 2,
          gap: 2,
          px: { xs: 2.5, md: 4.5 },
        }}
      >
        <Typography sx={{ color: "var(--sa-text-muted)", fontSize: 13 }}>
          {rows.length} {rows.length === 1 ? "project" : "projects"}
        </Typography>
        <Typography sx={{ color: "var(--sa-text-muted)", fontSize: 13 }}>
          Sorted by {String(selectedLabel ?? "").toLowerCase()}
        </Typography>
      </Box>

      {/* Filter menu */}
      <Menu
        anchorEl={filterAnchorEl}
        open={filterOpen}
        onClose={closeFilterMenu}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{
          sx: { mt: 1, width: 320, overflow: "hidden" },
        }}
      >
        <Box sx={{ px: 2, pt: 1.5, pb: 1 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 13, color: "var(--sa-text)" }}>Filter and sort</Typography>
        </Box>

        <Box sx={{ px: 2, pb: 1.5 }}>
          <TextField
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            placeholder="Search rows…"
            size="small"
            fullWidth
          />
          <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
            {["all", "Y", "N"].map((v) => (
              <Button
                key={v}
                variant={includeFilter === v ? "contained" : "outlined"}
                onClick={() => setIncludeFilter(v)}
                sx={{ flex: 1, textTransform: "none", fontSize: 13, whiteSpace: "nowrap", px: 1, minWidth: 0 }}
              >
                {v === "all" ? "All" : `Include ${v}`}
              </Button>
            ))}
          </Box>
        </Box>

        <Divider />

        {SORT_OPTIONS.map((opt) => (
          <MenuItem key={opt.id} onClick={() => pickSort(opt.id)}>
            <ListItemIcon sx={{ minWidth: 32 }}>
              {selectedSort === opt.id ? <CheckIcon fontSize="small" /> : <SortIcon fontSize="small" />}
            </ListItemIcon>
            <ListItemText primary={opt.label} />
          </MenuItem>
        ))}

        <Divider />

        <Box sx={{ px: 2, py: 1.25, display: "flex", justifyContent: "flex-end", gap: 1 }}>
          <Button
            onClick={() => { setSelectedSort("priority-asc"); setIncludeFilter("all"); setSearchTerm(""); closeFilterMenu(); }}
            sx={{ textTransform: "none", letterSpacing: 0.2 }}
          >
            Reset
          </Button>
          <Button
            variant="contained"
            onClick={closeFilterMenu}
            sx={{ bgcolor: "primary.main", boxShadow: "none", "&:hover": { bgcolor: "primary.main", boxShadow: "none" } }}
          >
            Close
          </Button>
        </Box>
      </Menu>

      {/* Inline-editable table */}
      <Box sx={{ position: "relative" }}>
        {renderTable(editMode, false)}
        <Tooltip title={editMode ? "Open fullscreen editor" : "Open fullscreen view"}>
          <IconButton
            onClick={openFullscreen}
            aria-label="Open table full screen"
            size="small"
            sx={{
              position: "absolute",
              top: 8,
              right: 8,
              bgcolor: "var(--sa-card)",
              color: "var(--sa-text-dim)",
              border: "1px solid var(--sa-border)",
              boxShadow: "none",
              zIndex: 2,
              "&:hover": { bgcolor: "var(--sa-elevated)", color: "var(--sa-text)" },
            }}
          >
            <FullscreenIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* ── Fullscreen Edit Modal ── */}
      <Dialog
        open={fullscreenOpen}
        fullScreen
        PaperProps={{ sx: { display: "flex", flexDirection: "column", bgcolor: "var(--sa-base)" } }}
      >
        {/* Toolbar */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            px: 3,
            py: 1.5,
            bgcolor: "var(--sa-card)",
            borderBottom: "2px solid rgba(242,140,24,0.45)",
            flexShrink: 0,
          }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700, letterSpacing: 0.5, fontSize: 20, color: "var(--sa-text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              Pre-Ref — {districtName}
            </Typography>
            <Typography sx={{ fontSize: 11, letterSpacing: 0.4, color: "var(--sa-text-dim)", mt: 0.25 }}>
              {editMode ? "Editing" : "Viewing"} · {rows.length} {rows.length === 1 ? "row" : "rows"} visible
            </Typography>
          </Box>

          {editMode && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={addRow}
              sx={{ bgcolor: "var(--sa-btn-dark)", color: "#fff", fontWeight: 700, letterSpacing: 0.3, boxShadow: "none", flexShrink: 0, "&:hover": { bgcolor: "var(--sa-btn-dark-hover)", boxShadow: "none" } }}
            >
              Add row
            </Button>
          )}

          <Button
            variant="contained"
            startIcon={<FilterListIcon />}
            onClick={openFilterMenu}
            sx={{ ...btnSubtle, flexShrink: 0 }}
          >
            Filter
          </Button>

          <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

          {editMode ? (
            <>
              <Button
                onClick={handleFullscreenCancel}
                sx={{ color: "var(--sa-text-dim)", fontWeight: 700, letterSpacing: 0.3, flexShrink: 0, "&:hover": { color: "var(--sa-text)" } }}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                startIcon={<DoneIcon />}
                onClick={handleFullscreenDone}
                disabled={fullscreenSaving}
                sx={{ bgcolor: "#f28c18", color: "var(--sa-on-accent)", fontWeight: 700, letterSpacing: 0.4, px: 2.5, flexShrink: 0, boxShadow: "none", "&:hover": { bgcolor: "#e07d10", boxShadow: "none" } }}
              >
                {fullscreenSaving ? "Saving…" : "Save & Close"}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="contained"
                startIcon={<EditIcon />}
                onClick={() => setEditMode(true)}
                sx={{ bgcolor: "#f28c18", color: "var(--sa-on-accent)", fontWeight: 700, letterSpacing: 0.4, px: 2.5, flexShrink: 0, boxShadow: "none", "&:hover": { bgcolor: "#e07d10", boxShadow: "none" } }}
              >
                Edit
              </Button>
              <Button
                onClick={handleFullscreenCancel}
                sx={{ color: "var(--sa-text-dim)", fontWeight: 700, letterSpacing: 0.3, flexShrink: 0, "&:hover": { color: "var(--sa-text)" } }}
              >
                Close
              </Button>
            </>
          )}
        </Box>

        {/* Table fills the rest */}
        <Box tabIndex={0} aria-label="Projects table" sx={{ flex: 1, overflow: "auto", "&:focus-visible": { outline: "none" } }}>
          {renderTable(editMode, true)}
        </Box>
      </Dialog>

      {/* ── Export to Post-Ref dialog ── */}
      <Dialog
        open={exportDialogOpen}
        onClose={() => !exporting && setExportDialogOpen(false)}
        slotProps={{ paper: { sx: { borderRadius: 3, p: 1, maxWidth: 480 } } }}
      >
        <DialogTitle>
          Export to Post-Referendum
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ fontSize: 14, mb: 1.5 }}>
            This will transfer all <strong>included (Y)</strong> rows from Pre-Referendum
            directly into the Post-Referendum table for <strong>{districtName}</strong>.
          </DialogContentText>
          <DialogContentText sx={{ fontSize: 13, color: "text.secondary", mb: 1 }}>
            The following fields will be mapped automatically:
          </DialogContentText>
          <Box component="ul" sx={{ fontSize: 13, pl: 2.5, mt: 0, mb: 1.5, opacity: 0.85 }}>
            <li>Priority → Project #</li>
            <li>Report Tag → Category</li>
            <li>Project → Project</li>
            <li>Qty, Unit, Cost → Qty, Unit, Cost</li>
          </Box>
          <DialogContentText sx={{ fontSize: 13, color: "text.secondary", mb: 1 }}>
            The following Post-Referendum fields will be left blank and can be filled in later:
          </DialogContentText>
          <Box component="ul" sx={{ fontSize: 13, pl: 2.5, mt: 0, mb: 1, opacity: 0.85 }}>
            <li>School</li>
            <li>Estimated Furniture &amp; Equipment</li>
            <li>Actual Furniture</li>
          </Box>
          <DialogContentText sx={{ fontSize: 12, color: "error.main", mt: 1 }}>
            Note: any existing Post-Referendum rows for this district will be replaced.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            onClick={() => setExportDialogOpen(false)}
            disabled={exporting}
            sx={{ color: "var(--sa-text-dim)", fontWeight: 700, letterSpacing: 0.3, "&:hover": { color: "var(--sa-text)" } }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleExport}
            disabled={exporting}
            sx={{ bgcolor: "#f28c18", color: "var(--sa-on-accent)", fontWeight: 700, letterSpacing: 0.4, boxShadow: "none", "&:hover": { bgcolor: "#e07d10", boxShadow: "none" } }}
          >
            {exporting ? "Exporting…" : "Confirm export"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Discard Changes Confirmation ── */}
      <Dialog
        open={cancelConfirmOpen}
        onClose={() => setCancelConfirmOpen(false)}
        slotProps={{ paper: { sx: { borderRadius: 3, p: 1, maxWidth: 400 } } }}
      >
        <DialogTitle>
          Discard changes?
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ fontSize: 14 }}>
            Are you sure you want to cancel? Any unsaved changes will be lost.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            onClick={() => setCancelConfirmOpen(false)}
            sx={{ color: "var(--sa-text-dim)", fontWeight: 700, letterSpacing: 0.3, "&:hover": { color: "var(--sa-text)" } }}
          >
            Keep Editing
          </Button>
          <Button
            variant="contained"
            onClick={handleConfirmDiscard}
            sx={{ bgcolor: "#d32f2f", color: "#fff", fontWeight: 700, letterSpacing: 0.3, boxShadow: "none", "&:hover": { bgcolor: "#b71c1c", boxShadow: "none" } }}
          >
            Discard Changes
          </Button>
        </DialogActions>
      </Dialog>

    </Box>
  );
}
