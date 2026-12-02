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

import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";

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
import Select from "@mui/material/Select";

import DownloadIcon from "@mui/icons-material/Download";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DoneIcon from "@mui/icons-material/Done";
import FilterListIcon from "@mui/icons-material/FilterList";
import SortIcon from "@mui/icons-material/Sort";
import CheckIcon from "@mui/icons-material/Check";
import DeleteIcon from "@mui/icons-material/Delete";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import { useDistricts } from "../hooks/useDistricts";
import { formatCellDisplay } from "../utils/formatCell";


const DISTRICTS = {
  "fair-lawn": "FAIR LAWN",
  "hasbrouck-heights": "HASBROUCK HEIGHTS",
  "northern-highlands": "NORTHERN HIGHLANDS",
};

const columns = [
  "PROJECT #",
  "REPORT\nTAG",
  "SCHOOL",
  "PROJECTS",
  "QTY",
  "UNIT",
  "COST",
  "ESTIMATED FURNITURE &\nEQUIPMENT",
  "ACTUAL FURNITURE",
  "CONSTRUCTION\nSTART",
  "CONSTRUCTION\nEND",
  "NOTES",
  "TOTAL PROJECT\nCOSTS",
  "FINAL PROJECT\nCOST",
  "FINAL\nOVER/UNDER",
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

const AVAILABLE_CATEGORIES = [
  "LOCKER ROOMS",
  "ASBESTOS",
  "CULINARY",
  "PLUMBING",
  "ELECTRICAL",
  "MECHANICAL / HVAC",
  "ROOFING",
  "WINDOWS & DOORS",
  "SECURITY SYSTEMS",
  "FIRE PROTECTION",
  "FLOORING",
  "PAINTING",
  "ADA COMPLIANCE",
  "STRUCTURAL",
  "TECHNOLOGY",
];

const POST_REF_DEFAULT_COL_WIDTHS = [
  190, 200, 160, 420, 175, 160, 190, 260, 240, 180, 180, 260,
  200, 200, 200,
  120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120,
];

const SORT_OPTIONS = [
  { id: "priority-asc", label: "Priority tag (increasing)" },
  { id: "priority-desc", label: "Priority tag (decreasing)" },
  { id: "cost-asc", label: "Sort by cost (low → high)" },
  { id: "cost-desc", label: "Sort by cost (high → low)" },
];

const ORANGE = { bg: "rgba(242,140,24,0.07)", accent: "#f28c18", headerBg: "rgba(242,140,24,0.13)" };
const CATEGORY_STYLES = Object.fromEntries(AVAILABLE_CATEGORIES.map((c) => [c, ORANGE]));

const parseMoney = (v) => {
  if (v == null) return 0;
  const n = String(v).replace(/[^0-9.-]+/g, "");
  const out = Number(n);
  return Number.isFinite(out) ? out : 0;
};

const fmt = (n) => {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "$0";
  return n < 0
    ? `-$${Math.abs(Math.round(n)).toLocaleString()}`
    : `$${Math.round(n).toLocaleString()}`;
};

const POST_REF_RAW_FIELDS = [
  "cost", "caseworkFurniture", "technology", "professionalServiceFees",
  "constructionManager", "testingConsultantFees", "environmentalConsultantFees",
  "doeReviewFees", "codingLegalFees", "reimbursableExpenses", "potentialDebtSvcAid",
  "finalProjectCost",
];

const POST_REF_FORMULA_ORDER = [
  "contractorOHP", "contractorGenCond", "totalConstructionCosts",
  "designContingency", "totalSoftCosts", "constructionContingency",
  "totalProjectCost", "finalCostAfterDebtServiceAid",
  "totalProjectCosts", "finalOverUnder",
];

const POST_REF_HARDCODED_EXPRESSIONS = {
  contractorOHP:          "(cost + caseworkFurniture + technology) * 0.1",
  contractorGenCond:      "(cost + caseworkFurniture + technology) * 0.05",
  totalConstructionCosts: "cost + caseworkFurniture + technology + contractorOHP + contractorGenCond",
  designContingency:      "(totalConstructionCosts + professionalServiceFees) * 0.025",
  totalSoftCosts:         "professionalServiceFees + designContingency + constructionManager + testingConsultantFees + environmentalConsultantFees + doeReviewFees + codingLegalFees + reimbursableExpenses",
  constructionContingency: "totalConstructionCosts * 0.1",
  totalProjectCost:       "totalConstructionCosts + totalSoftCosts + constructionContingency",
  finalCostAfterDebtServiceAid: "totalProjectCost - potentialDebtSvcAid",
  totalProjectCosts:      "totalProjectCost",
  finalOverUnder:         "finalProjectCost - totalProjectCosts",
};

const POST_REF_FORMULA_LABELS = {
  contractorOHP:                "(Cost + Casework + Technology) × 10%",
  contractorGenCond:            "(Cost + Casework + Technology) × 5%",
  totalConstructionCosts:       "Cost + Casework + Technology + OH&P + Gen Cond",
  designContingency:            "(Total Constr. + Prof. Fees) × 2.5%",
  totalSoftCosts:               "Prof. Fees + Design Cont. + Constr. Mgr + Testing + Environmental + DOE + Legal + Reimbursable",
  constructionContingency:      "Total Construction × 10%",
  totalProjectCost:             "Total Construction + Total Soft Costs + Constr. Contingency",
  finalCostAfterDebtServiceAid: "Total Project Cost − Potential Debt Svc Aid",
  totalProjectCosts:            "Same as Total Project Cost (right-side column)",
  finalOverUnder:               "Final Project Cost − Total Project Costs",
};

const POST_REF_COL_TO_FIELD = [
  null, null, null, null, null, null, null, null, null, null, null, null,
  "totalProjectCosts", "finalProjectCost", "finalOverUnder",
  "caseworkFurniture", "technology", "contractorOHP", "contractorGenCond",
  "totalConstructionCosts", "professionalServiceFees", "designContingency",
  "constructionManager", "testingConsultantFees", "environmentalConsultantFees",
  "doeReviewFees", "codingLegalFees", "reimbursableExpenses",
  "totalSoftCosts", "constructionContingency", "totalProjectCost",
  "potentialDebtSvcAid", "finalCostAfterDebtServiceAid",
];


const evaluateExpressionPost = (expr, vals) => {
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

const computePostRefFormulas = (r) => {
  const vals = {};
  for (const f of POST_REF_RAW_FIELDS) vals[f] = parseMoney(r[f]);
  for (const field of POST_REF_FORMULA_ORDER) {
    const expr = POST_REF_HARDCODED_EXPRESSIONS[field];
    const res = expr ? evaluateExpressionPost(expr, vals) : NaN;
    vals[field] = Number.isFinite(res) ? res : 0;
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

const parseProjectNo = (v) => {
  const out = Number(String(v ?? "").trim());
  return Number.isFinite(out) ? out : Number.POSITIVE_INFINITY;
};

const POST_FIELD_TYPES = {
  qty:               "number",
  cost:              "currency",
  estFE:             "currency",
  actualFE:          "currency",
  finalProjectCost:  "currency",
  constructionStart: "date",
  constructionEnd:   "date",
};

const FIELD_INPUT_MODES = {
  number:   "numeric",
  currency: "decimal",
  date:     "numeric",
  text:     "text",
};

const filterByType = (val, type) => {
  if (type === "number")   return val.replace(/[^0-9.-]/g, "");
  if (type === "currency") return val.replace(/[^0-9$,.-]/g, "");
  return val;
};

const formatDate = (val) => {
  if (!val) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const d = new Date(val + "T00:00:00");
    if (!isNaN(d)) return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }
  return val;
};

const EditableText = memo(function EditableText({
  rowId,
  field,
  value,
  align = "center",
  multiline = false,
  minRows = 1,
  editMode,
  updateCell,
  fontWeight,
  letterSpacing,
}) {
  const fieldType = POST_FIELD_TYPES[field] ?? "text";

  if (!editMode) {
    return fieldType === "date" ? formatDate(value) : formatCellDisplay(value, fieldType);
  }

  if (fieldType === "date") {
    return (
      <input
        type="date"
        aria-label={field}
        value={value ?? ""}
        onChange={(e) => updateCell(rowId, field, e.target.value)}
        style={{
          fontSize: 12,
          fontWeight: fontWeight ?? "normal",
          width: "100%",
          border: "none",
          background: "transparent",
          color: "var(--sheet-text)",
          outline: "none",
          cursor: "pointer",
          textAlign: align,
          padding: "2px 4px",
        }}
      />
    );
  }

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
});


export default function PostRef({ districtSlug, onBack }) {
  const authFetch = useAuthFetch();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const params = useParams();
  const district = districtSlug ?? params.district;
  const { districts: allDistricts } = useDistricts();
  const districtName = allDistricts.find((d) => d.slug === district)?.name ?? DISTRICTS[district] ?? "DISTRICT";

  const [enabledCategories, setEnabledCategories] = useState(() => {
    try {
      const stored = localStorage.getItem(`postref_categories_${district}`);
      if (stored) return JSON.parse(stored);
    } catch {}
    return ["LOCKER ROOMS", "ASBESTOS", "CULINARY"];
  });
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);

  const filters = useMemo(
    () => [...enabledCategories, "ALL PROJECTS"],
    [enabledCategories]
  );

  const [active, setActive] = useState("ALL PROJECTS");

  // inline edit mode
  const [editMode, setEditMode] = useState(false);

  // fullscreen modal
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [fullscreenSnapshot, setFullscreenSnapshot] = useState(null);
  const [fullscreenSaving, setFullscreenSaving] = useState(false);
  const [fullscreenWasEditing, setFullscreenWasEditing] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  const [rowsState, setRowsState] = useState([]);
  const [filterAnchorEl, setFilterAnchorEl] = useState(null);
  const filterOpen = Boolean(filterAnchorEl);
  const [selectedSort, setSelectedSort] = useState("priority-asc");

  useEffect(() => {
    if (!filters.includes(active)) setActive(filters[0] ?? "ALL PROJECTS");
  }, [filters, active]);

  const saveCategories = (cats) => {
    setEnabledCategories(cats);
    try { localStorage.setItem(`postref_categories_${district}`, JSON.stringify(cats)); } catch {}
  };

  const toggleCategory = (cat) => {
    const next = enabledCategories.includes(cat)
      ? enabledCategories.filter((c) => c !== cat)
      : [...enabledCategories, cat];
    saveCategories(next);
  };

  const [colWidths, setColWidths] = useState(() => [...POST_REF_DEFAULT_COL_WIDTHS]);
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
          `/api/postref/rows?districtSlug=${encodeURIComponent(district)}`
        );
        const data = await resp.json();
        setRowsState(Array.isArray(data?.rows) ? data.rows : []);
      } catch (e) {
        console.error("Failed to load postref rows:", e);
        setRowsState([]);
      }
    })();
  }, [district]);

  const saveAll = async () => {
    if (!district) return;
    try {
      const resp = await authFetch("/api/postref/rows", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ districtSlug: district, rows: rowsState }),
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

  // inline edit toggle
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
        category: active === "ALL PROJECTS" ? "SOFT COST" : active,
        projectNo: "",
        reportTag: "",
        school: "",
        project: "",
        qty: "",
        unit: "",
        cost: "",
        estFE: "",
        actualFE: "",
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
      const resp = await authFetch("/api/postref/rows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ districtSlug: district }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        console.error("Failed to create row:", data);
        setRowsState((prev) => prev.filter((r) => r.id !== tempId));
        return;
      }
      const initialCategory = active !== "ALL PROJECTS" ? active : "";
      setRowsState((prev) =>
        prev.map((r) => (r.id === tempId ? { ...data.row, category: initialCategory } : r))
      );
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
      const res = await authFetch(`/api/postref/${encodeURIComponent(idStr)}`, { method: "DELETE" });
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

  const visibleRows = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    let out = rowsState.filter((r) => {
      if (active !== "ALL PROJECTS" && r.category !== active) return false;
      if (term) {
        const haystack = [r.projectNo, r.school, r.project, r.qty, r.unit, r.cost, r.estFE, r.actualFE, r.category]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });

    const sorted = [...out];
    switch (selectedSort) {
      case "priority-asc": sorted.sort((a, b) => parseProjectNo(a.projectNo) - parseProjectNo(b.projectNo)); break;
      case "priority-desc": sorted.sort((a, b) => parseProjectNo(b.projectNo) - parseProjectNo(a.projectNo)); break;
      case "cost-asc": sorted.sort((a, b) => parseMoney(a.cost) - parseMoney(b.cost)); break;
      case "cost-desc": sorted.sort((a, b) => parseMoney(b.cost) - parseMoney(a.cost)); break;
      default: break;
    }

    if (active === "ALL PROJECTS") {
      const categoryOrder = filters.filter((f) => f !== "ALL PROJECTS");
      sorted.sort((a, b) => {
        const ai = categoryOrder.indexOf(a.category);
        const bi = categoryOrder.indexOf(b.category);
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      });
    }

    return sorted;
  }, [rowsState, active, searchTerm, selectedSort]);

  const [exporting, setExporting] = useState(false);

  const exportToSheets = async () => {
    if (!district) return;
    setExporting(true);
    try {
      const resp = await authFetch("/api/postref/export", {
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
      setExporting(false);
    }
  };

  const updateCell = (rowId, key, value) => {
    setRowsState((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [key]: value } : r))
    );
  };

  const btnPrimary = { bgcolor: "#f28c18", color: "var(--sa-on-accent)", fontWeight: 700, textTransform: "none", letterSpacing: 0, boxShadow: "none", borderRadius: 1.5, "&:hover": { bgcolor: "#e07d10", boxShadow: "none" } };
  const btnDark    = { bgcolor: "var(--sa-btn-dark)", color: "#fff", fontWeight: 600, textTransform: "none", letterSpacing: 0, boxShadow: "none", borderRadius: 1.5, "&:hover": { bgcolor: "var(--sa-btn-dark-hover)", boxShadow: "none" } };
  const btnSubtle  = { bgcolor: "var(--sa-btn-inactive)", color: "var(--sa-btn-inactive-text)", fontWeight: 600, textTransform: "none", letterSpacing: 0, boxShadow: "none", borderRadius: 1.5, "&:hover": { bgcolor: "var(--sa-btn-inactive-hover)", boxShadow: "none" } };

  const editableCellSx = (isEditing, align = "center") => ({
    textAlign: align,
    whiteSpace: "pre-line",
    lineHeight: 1.25,
    letterSpacing: 0,
    fontSize: 12,
    ...(isEditing
      ? {
          bgcolor: "var(--sheet-edit-bg)",
          outline: "1px dashed var(--sa-input-border)",
          outlineOffset: "-6px",
        }
      : {}),
    border: "1px solid var(--sheet-border)",
  });

  const renderTable = (isEditing, isFullscreen = false) => {
    const cellSx = isFullscreen
      ? (align = "center", _isProjectCol = false) => ({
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
                const field = POST_REF_COL_TO_FIELD[colIdx];
                const isFormulaCol = field && field in POST_REF_FORMULA_LABELS;
                return (
                <TableCell
                  key={c}
                  align="center"
                  sx={{
                    position: "relative",
                    border: "1px solid var(--sheet-border)",
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: 0,
                    py: 1.25,
                    px: 2.5,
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
                      <span>{c.split("\n").map((line, i) => <div key={i}>{line}</div>)}</span>
                      <Tooltip title={POST_REF_FORMULA_LABELS[field]} placement="top">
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
                  ) : (
                    c.split("\n").map((line, i) => <div key={i}>{line}</div>)
                  )}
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
            {visibleRows.flatMap((r, idx) => {
              const postRefComputed = computePostRefFormulas(r);
              const catStyle = isFullscreen ? CATEGORY_STYLES[r.category] : null;
              const showGroupHeader =
                active === "ALL PROJECTS" &&
                r.category !== visibleRows[idx - 1]?.category;

              return [
                ...(showGroupHeader ? [
                  <TableRow key={`grp-${r.category}-${idx}`}>
                    <TableCell
                      colSpan={columns.length}
                      sx={{
                        bgcolor: catStyle?.headerBg ?? "var(--sheet-group-bg)",
                        fontWeight: 700,
                        fontSize: 11,
                        letterSpacing: 0.5,
                        py: 0.9,
                        px: 2.5,
                        color: catStyle?.accent ?? "var(--sheet-head-text)",
                        borderLeft: `3px solid ${catStyle?.accent ?? "var(--orange)"} !important`,
                        borderBottom: `1px solid ${catStyle?.accent ?? "var(--sheet-border)"} !important`,
                      }}
                    >
                      {r.category}
                    </TableCell>
                  </TableRow>,
                ] : []),
                <TableRow
                  key={r.id}
                  sx={{
                    bgcolor: isFullscreen
                      ? (catStyle?.bg ?? "var(--sheet-bg)")
                      : isEditing ? "var(--sheet-edit-bg)" : "var(--sheet-bg)",
                  }}
                >
                <TableCell
                  sx={{
                    width: 190,
                    ...cellSx("center"),
                    fontWeight: 700,
                    ...(isFullscreen && catStyle
                      ? { boxShadow: `inset 4px 0 0 0 ${catStyle.accent}` }
                      : {}),
                  }}
                >
                  {isEditing ? (
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <IconButton
                          size="small"
                          onClick={() => void deleteRow(r.id)}
                          sx={{ color: "error.main", bgcolor: "rgba(176,0,32,0.08)", "&:hover": { bgcolor: "rgba(176,0,32,0.15)" } }}
                          aria-label="Delete row"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                        <Box sx={{ flex: 1 }}>
                          <EditableText rowId={r.id} field="projectNo" value={r.projectNo} align="center" fontWeight={700} letterSpacing={0.4} editMode={isEditing} updateCell={updateCell} />
                        </Box>
                      </Box>
                      <Box>
                        <Typography sx={{ fontSize: 9, fontWeight: 700, letterSpacing: 0.3, color: "text.secondary", mb: 0.3, textTransform: "uppercase" }}>
                          Category
                        </Typography>
                        <Select
                          size="small"
                          displayEmpty
                          inputProps={{ "aria-label": "Category" }}
                          value={r.category || ""}
                          onChange={(e) => updateCell(r.id, "category", e.target.value)}
                          sx={{
                            fontSize: 10,
                            letterSpacing: 0.2,
                            width: "100%",
                            bgcolor: r.category ? (CATEGORY_STYLES[r.category]?.bg ?? "var(--sa-card)") : "var(--sa-card)",
                            border: r.category ? `1.5px solid ${CATEGORY_STYLES[r.category]?.accent ?? "var(--sa-border)"}` : undefined,
                            color: r.category ? (CATEGORY_STYLES[r.category]?.accent ?? "inherit") : "inherit",
                            fontWeight: r.category ? 700 : 400,
                            ".MuiSelect-select": { py: 0.5, px: 1 },
                            ".MuiOutlinedInput-notchedOutline": { border: "none" },
                          }}
                        >
                          <MenuItem value=""><em style={{ fontSize: 10 }}>No category</em></MenuItem>
                          {AVAILABLE_CATEGORIES.map((f) => (
                            <MenuItem key={f} value={f} sx={{ fontSize: 11, color: CATEGORY_STYLES[f]?.accent, fontWeight: 600 }}>{f}</MenuItem>
                          ))}
                        </Select>
                      </Box>
                    </Box>
                  ) : (
                    <EditableText rowId={r.id} field="projectNo" value={r.projectNo} align="center" fontWeight={700} letterSpacing={0.4} editMode={isEditing} updateCell={updateCell} />
                  )}
                </TableCell>

                <TableCell sx={{ width: 200, ...cellSx("center") }}>
                  <EditableText rowId={r.id} field="reportTag" value={r.reportTag} align="center" letterSpacing={0.4} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ width: 160, ...cellSx("center") }}>
                  <EditableText rowId={r.id} field="school" value={r.school} align="center" letterSpacing={0.4} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ minWidth: 420, ...cellSx("left", true) }}>
                  <EditableText rowId={r.id} field="project" value={r.project} align="left" multiline minRows={1} letterSpacing={0} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ width: 175, ...cellSx("center") }}>
                  <EditableText rowId={r.id} field="qty" value={r.qty} align="center" letterSpacing={0.4} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ width: 160, ...cellSx("center") }}>
                  <EditableText rowId={r.id} field="unit" value={r.unit} align="center" letterSpacing={0.4} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ width: 190, ...cellSx("center"), fontWeight: 700 }}>
                  <EditableText rowId={r.id} field="cost" value={r.cost} align="center" fontWeight={700} letterSpacing={0.4} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ width: 260, ...cellSx("center"), fontWeight: 700 }}>
                  <EditableText rowId={r.id} field="estFE" value={r.estFE} align="center" fontWeight={700} letterSpacing={0.4} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ width: 240, ...cellSx("center"), fontWeight: 700 }}>
                  <EditableText rowId={r.id} field="actualFE" value={r.actualFE} align="center" fontWeight={700} letterSpacing={0.4} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ width: 180, ...cellSx("center") }}>
                  <EditableText rowId={r.id} field="constructionStart" value={r.constructionStart} align="center" letterSpacing={0.2} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ width: 180, ...cellSx("center") }}>
                  <EditableText rowId={r.id} field="constructionEnd" value={r.constructionEnd} align="center" letterSpacing={0.2} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ minWidth: 260, ...cellSx("left") }}>
                  <EditableText rowId={r.id} field="notes" value={r.notes} align="left" multiline minRows={1} letterSpacing={0} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ width: 200, ...cellSx("center"), fontWeight: 700 }}>
                  <FormulaCell computedValue={fmt(postRefComputed.totalProjectCosts)} label={POST_REF_FORMULA_LABELS.totalProjectCosts} />
                </TableCell>

                <TableCell sx={{ width: 200, ...cellSx("center"), fontWeight: 700 }}>
                  <EditableText rowId={r.id} field="finalProjectCost" value={r.finalProjectCost} align="center" fontWeight={700} letterSpacing={0.4} editMode={isEditing} updateCell={updateCell} />
                </TableCell>

                <TableCell sx={{ width: 200, ...cellSx("center"), fontWeight: 700 }}>
                  <FormulaCell computedValue={fmt(postRefComputed.finalOverUnder)} label={POST_REF_FORMULA_LABELS.finalOverUnder} />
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
                  const hasFormula = field in POST_REF_FORMULA_LABELS;
                  const label = POST_REF_FORMULA_LABELS[field] || "";
                  return (
                  <TableCell key={field} sx={{ width: isEditing ? 160 : 120, ...cellSx("center") }}>
                    {hasFormula ? (
                      <FormulaCell computedValue={fmt(postRefComputed[field])} label={label} />
                    ) : (
                      <EditableText rowId={r.id} field={field} value={r[field]} align="center" letterSpacing={0.2} editMode={isEditing} updateCell={updateCell} />
                    )}
                  </TableCell>
                  );
                })}
              </TableRow>,
              ];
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
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2, px: { xs: 2.5, md: 4.5 } }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", flex: 1 }}>
          <Typography component="h2" sx={{ color: "var(--sa-text)", letterSpacing: "-0.015em", fontWeight: 600, fontSize: { xs: 20, md: 22 } }}>
            Post-Ref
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
              <Tooltip title={`New row will be assigned to "${active === "ALL PROJECTS" ? "no category" : active}". Switch tabs to add to a different category.`} placement="bottom">
                <Button variant="contained" startIcon={<AddIcon />} onClick={addRow} sx={btnDark}>
                  Add Row
                </Button>
              </Tooltip>
              <Button variant="contained" startIcon={<DoneIcon />} onClick={toggleEdit} sx={btnPrimary}>
                Done
              </Button>
              <Button variant="contained" startIcon={<FilterListIcon />} onClick={openFilterMenu} sx={btnSubtle}
                aria-controls={filterOpen ? "filter-menu-post" : undefined} aria-haspopup="true" aria-expanded={filterOpen ? "true" : undefined}>
                Filter
              </Button>
              <Button variant="contained" onClick={() => setCategoryDialogOpen(true)} sx={btnSubtle}>
                Categories
              </Button>
            </>
          ) : (
            <>
              <Tooltip describeChild title={exporting ? "Downloading…" : "Download"}>
                <span>
                  <IconButton onClick={exportToSheets} disabled={exporting} size="small" aria-label="Download" sx={{ color: "var(--sa-text-dim)", "&:hover": { color: "var(--sa-text)" } }}>
                    <DownloadIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Button variant="contained" startIcon={<EditIcon />} onClick={toggleEdit} sx={btnPrimary}>
                Edit
              </Button>
              <Button variant="contained" startIcon={<FilterListIcon />} onClick={openFilterMenu} sx={btnSubtle}
                aria-controls={filterOpen ? "filter-menu-post" : undefined} aria-haspopup="true" aria-expanded={filterOpen ? "true" : undefined}>
                Filter
              </Button>
            </>
          )}
        </Box>

        {/* Mobile buttons */}
        <Box sx={{ display: { xs: "flex", md: "none" }, alignItems: "center", gap: 0.5 }}>
          {!editMode && (
            <Tooltip describeChild title="Download">
              <span>
                <IconButton onClick={exportToSheets} disabled={exporting} size="small" aria-label="Download" sx={{ color: "var(--sa-text-dim)" }}>
                  <DownloadIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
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

      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1, gap: 2, px: { xs: 2.5, md: 4.5 } }}>
        <Typography sx={{ color: "var(--sa-text-muted)", fontSize: 13 }}>
          {visibleRows.length} {visibleRows.length === 1 ? "project" : "projects"}
        </Typography>
        <Typography sx={{ color: "var(--sa-text-muted)", fontSize: 13, textAlign: "right" }}>
          Sorted by {String(selectedLabel ?? "").toLowerCase()}
        </Typography>
      </Box>

      <Box sx={{ mb: 0 }}>
        <Tabs
          value={active}
          onChange={(_, v) => setActive(v)}
          variant="scrollable"
          scrollButtons="auto"
          TabIndicatorProps={{ style: { display: "none" } }}
          sx={{
            borderTop: "1px solid var(--sa-border)",
            borderBottom: "1px solid var(--sa-border)",
            width: "100%",
            "& .MuiTabs-flexContainer": { height: "100%", minWidth: "100%" },
            px: { xs: 1, md: 2.5 },
            "& .MuiTab-root": { flex: "0 0 auto", minWidth: 0, px: 1.75 },
          }}
        >
          {filters.map((f) => {
            const accent = CATEGORY_STYLES[f]?.accent ?? "#f28c18";
            return (
              <Tab
                key={f}
                value={f}
                label={f}
                sx={{
                  minHeight: 44,
                  letterSpacing: 0,
                  fontSize: 13,
                  fontWeight: 500,
                  color: "var(--sa-text-dim)",
                  textTransform: "none",
                  bgcolor: "transparent",
                  "&:hover": { color: "var(--sa-text)" },
                  "&.Mui-selected": {
                    color: "var(--sa-text)",
                    fontWeight: 600,
                    boxShadow: `inset 0 -2px 0 0 ${accent}`,
                  },
                }}
              />
            );
          })}
        </Tabs>
      </Box>

      {/* Filter menu */}
      <Menu
        id="filter-menu-post"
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
        </Box>

        <Divider />

        <Box sx={{ px: 2, py: 1 }}>
          <Typography sx={{ fontWeight: 700, letterSpacing: 0.4, fontSize: 11, opacity: 0.8 }}>Project No.</Typography>
        </Box>

        {[
          { id: "priority-asc", label: "Project # (increasing)" },
          { id: "priority-desc", label: "Project # (decreasing)" },
        ].map((opt) => (
          <MenuItem key={opt.id} onClick={() => pickSort(opt.id)}>
            <ListItemIcon sx={{ minWidth: 32 }}>
              {selectedSort === opt.id ? <CheckIcon fontSize="small" /> : <SortIcon fontSize="small" />}
            </ListItemIcon>
            <ListItemText primary={opt.label} />
          </MenuItem>
        ))}

        <Divider />

        <Box sx={{ px: 2, py: 1 }}>
          <Typography sx={{ fontWeight: 700, letterSpacing: 0.4, fontSize: 11, opacity: 0.8 }}>COST</Typography>
        </Box>

        {[
          { id: "cost-asc", label: "Sort by cost (low → high)" },
          { id: "cost-desc", label: "Sort by cost (high → low)" },
        ].map((opt) => (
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
            onClick={() => { setSelectedSort("priority-asc"); setSearchTerm(""); closeFilterMenu(); }}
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
              Post-Ref — {districtName}
            </Typography>
            <Typography sx={{ fontSize: 11, letterSpacing: 0.4, color: "var(--sa-text-dim)", mt: 0.25 }}>
              {editMode ? "Editing" : "Viewing"} · {visibleRows.length} {visibleRows.length === 1 ? "row" : "rows"} visible
            </Typography>
          </Box>

          {editMode && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={addRow}
              sx={{ bgcolor: "var(--sa-btn-dark)", color: "#fff", fontWeight: 700, letterSpacing: 0.3, boxShadow: "none", flexShrink: 0, "&:hover": { bgcolor: "var(--sa-btn-dark-hover)", boxShadow: "none" } }}
            >
              Add Row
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

          {editMode && (
            <Button
              variant="contained"
              onClick={() => setCategoryDialogOpen(true)}
              sx={{ ...btnSubtle, flexShrink: 0 }}
            >
              Categories
            </Button>
          )}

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

        {/* Tabs strip */}
        <Box sx={{ flexShrink: 0 }}>
          <Tabs
            value={active}
            onChange={(_, v) => setActive(v)}
            variant="scrollable"
            scrollButtons="auto"
            TabIndicatorProps={{ style: { display: "none" } }}
            sx={{
              borderBottom: "1px solid var(--sa-border)",
              width: "100%",
              "& .MuiTabs-flexContainer": { height: "100%", minWidth: "100%" },
              px: { xs: 1, md: 2.5 },
            "& .MuiTab-root": { flex: "0 0 auto", minWidth: 0, px: 1.75 },
            }}
          >
            {filters.map((f) => {
              const accent = CATEGORY_STYLES[f]?.accent ?? "#f28c18";
              return (
                <Tab
                  key={f}
                  value={f}
                  label={f}
                  sx={{
                    minHeight: 44,
                    letterSpacing: 0,
                    fontSize: 13,
                    fontWeight: 500,
                    color: "var(--sa-text-dim)",
                    textTransform: "none",
                    bgcolor: "transparent",
                    "&:hover": { color: "var(--sa-text)" },
                    "&.Mui-selected": {
                      color: "var(--sa-text)",
                      fontWeight: 600,
                      boxShadow: `inset 0 -2px 0 0 ${accent}`,
                    },
                  }}
                />
              );
            })}
          </Tabs>
        </Box>

        {/* Table fills the rest */}
        <Box tabIndex={0} aria-label="Projects table" sx={{ flex: 1, overflow: "auto", "&:focus-visible": { outline: "none" } }}>
          {renderTable(editMode, true)}
        </Box>
      </Dialog>

      {/* ── Manage Categories Dialog ── */}
      <Dialog open={categoryDialogOpen} onClose={() => setCategoryDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ pb: 1 }}>
          Manage Categories
        </DialogTitle>
        <DialogContent sx={{ pt: 0 }}>
          <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
            Select which categories appear as tabs. All rows remain accessible under "All Projects".
          </Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
            {AVAILABLE_CATEGORIES.map((cat) => {
              const style = CATEGORY_STYLES[cat];
              const enabled = enabledCategories.includes(cat);
              return (
                <Box
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    px: 1.5,
                    py: 1,
                    borderRadius: 1,
                    cursor: "pointer",
                    border: `1px solid ${enabled ? style.accent : "var(--sa-border)"}`,
                    bgcolor: enabled ? style.bg : "transparent",
                    transition: "all 0.15s",
                    "&:hover": { bgcolor: style.bg },
                  }}
                >
                  <Box
                    sx={{
                      width: 18,
                      height: 18,
                      borderRadius: 0.5,
                      border: `2px solid ${style.accent}`,
                      bgcolor: enabled ? style.accent : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      transition: "all 0.15s",
                    }}
                  >
                    {enabled && <CheckIcon sx={{ fontSize: 13, color: "var(--sa-on-accent)" }} />}
                  </Box>
                  <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.3, color: enabled ? style.accent : "text.secondary" }}>
                    {cat}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCategoryDialogOpen(false)} variant="contained" sx={{ bgcolor: "#f28c18", "&:hover": { bgcolor: "#e07d10" }, letterSpacing: 0.2 }}>
            Done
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
