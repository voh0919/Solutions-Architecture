import "dotenv/config";
import express from "express";
import cors from "cors";
import archiver from "archiver";

import pkg from '@prisma/client';
const { PrismaClient } = pkg;

import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

import { auth } from "express-oauth2-jwt-bearer";
import { google } from "googleapis";
import { mkdirSync, existsSync, readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const pdfParse = _require("pdf-parse");

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const UPLOADS_DIR = join(__dirname, "..", "uploads");
if (!existsSync(UPLOADS_DIR)) mkdirSync(UPLOADS_DIR, { recursive: true });

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const app = express();
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use("/uploads", express.static(UPLOADS_DIR));

// Verify Auth0 JWT on every /api route (except /api/health)
const checkJwt = auth({
  audience: "https://solutions-architecture-api",
  issuerBaseURL: "https://dev-75uw0rwfxppedu43.us.auth0.com/",
});
app.use("/api", (req, res, next) => {
  if (req.path === "/health") return next();
  return checkJwt(req, res, next);
});

// A Postgres on this computer (localhost) doesn't use SSL; hosted databases do.
const isLocalDb = /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocalDb ? false : { rejectUnauthorized: false },
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });



app.get("/api/health", async (_req, res) => {
  try {
    await prisma.district.findMany({ take: 1 });
    res.json({ ok: true, db: "connected" });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
});




//preref 
app.post("/api/preref/rows", async (req, res) => {
  try {
    const { districtSlug, districtName } = req.body;

    if (!districtSlug) {
      return res.status(400).json({ ok: false, error: "districtSlug required" });
    }

    const district = await prisma.district.upsert({
      where: { slug: districtSlug },
      update: {},
      create: {
        slug: districtSlug,
        name: districtName || districtSlug.toUpperCase(),
      },
    });

    const row = await prisma.preRefRow.create({
      data: {
        districtId: district.id,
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
    });

    res.json({ ok: true, row });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: String(err) });
  }
});


app.get("/api/preref/rows", async (req, res) => {
  try {
    const { districtSlug } = req.query;

    const district = await prisma.district.findUnique({
      where: { slug: districtSlug },
    });

    if (!district) return res.json({ ok: true, rows: [] });

    const rows = await prisma.preRefRow.findMany({
      where: { districtId: district.id },
      orderBy: { createdAt: "asc" },
    });

    res.json({ ok: true, rows });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});


app.put("/api/preref/rows", async (req, res) => {
  try {
    const { districtSlug, rows } = req.body ?? {};

    if (!districtSlug || !Array.isArray(rows)) {
      return res.status(400).json({ error: "districtSlug and rows[] are required" });
    }

    const district = await prisma.district.upsert({
      where: { slug: districtSlug },
      update: {},
      create: { slug: districtSlug, name: districtSlug.toUpperCase() },
      select: { id: true },
    });

    const s = (v) => (v == null ? "" : String(v));
    const normalizeRow = (r) => ({
      priority: s(r.priority),
      reportTag: s(r.reportTag),
      project: s(r.project),
      include: s(r.include) === "N" ? "N" : "Y",
      qty: s(r.qty),
      unit: s(r.unit),
      cost: s(r.cost),
      caseworkFurniture: s(r.caseworkFurniture),
      technology: s(r.technology),
      contractorOHP: s(r.contractorOHP),
      contractorGenCond: s(r.contractorGenCond),
      totalConstructionCosts: s(r.totalConstructionCosts),
      professionalServiceFees: s(r.professionalServiceFees),
      designContingency: s(r.designContingency),
      constructionManager: s(r.constructionManager),
      testingConsultantFees: s(r.testingConsultantFees),
      environmentalConsultantFees: s(r.environmentalConsultantFees),
      doeReviewFees: s(r.doeReviewFees),
      codingLegalFees: s(r.codingLegalFees),
      reimbursableExpenses: s(r.reimbursableExpenses),
      totalSoftCosts: s(r.totalSoftCosts),
      constructionContingency: s(r.constructionContingency),
      totalProjectCost: s(r.totalProjectCost),
      potentialDebtSvcAid: s(r.potentialDebtSvcAid),
      finalCostAfterDebtServiceAid: s(r.finalCostAfterDebtServiceAid),
    });

    const ops = [];

    for (const r of rows) {
      const id = r?.id;
      const data = normalizeRow(r);

      if (typeof id === "string" && id.length > 0 && !id.startsWith("temp-")) {
        ops.push(
          prisma.preRefRow.upsert({
            where: { id },
            update: data,
            create: { districtId: district.id, ...data },
          })
        );
      } else {
        ops.push(
          prisma.preRefRow.create({
            data: { districtId: district.id, ...data },
          })
        );
      }
    }

    if (ops.length > 0) {
      await prisma.$transaction(ops);
    }

    const refreshed = await prisma.preRefRow.findMany({
      where: { districtId: district.id },
      orderBy: { createdAt: "asc" },
    });

    return res.json({ rows: refreshed });
  } catch (err) {
    console.error("PUT /api/preref/rows error:", err);
    return res.status(500).json({ error: "Failed to save rows" });
  }
});


app.delete("/api/preref/:id", async (req, res) => {
  try {
    const id = String(req.params.id || "").trim();

    if (!id) return res.status(400).json({ error: "Invalid id" });

    await prisma.preRefRow.delete({
      where: { id },
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/preref/:id failed", err);

    if (err?.code === "P2025") {
      return res.status(404).json({ error: "Row not found" });
    }

    return res.status(500).json({ error: "Failed to delete row" });
  }
});


//postref
app.get("/api/postref/rows", async (req, res) => {
  try {
    const { districtSlug } = req.query;

    const district = await prisma.district.findUnique({
      where: { slug: districtSlug },
    });

    if (!district) return res.json({ ok: true, rows: [] });

    const rows = await prisma.postRefRow.findMany({
      where: { districtId: district.id },
      orderBy: { createdAt: "asc" },
    });

    res.json({ ok: true, rows });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});


app.post("/api/postref/rows", async (req, res) => {
  try {
    const { districtSlug, districtName } = req.body;

    if (!districtSlug) {
      return res.status(400).json({ ok: false, error: "districtSlug required" });
    }

    const district = await prisma.district.upsert({
      where: { slug: districtSlug },
      update: {},
      create: {
        slug: districtSlug,
        name: districtName || districtSlug.toUpperCase(),
      },
    });

    const row = await prisma.postRefRow.create({
      data: {
        districtId: district.id,
        actualFE: "",
        category: "",
        cost: "",
        estFE: "",
        project: "",
        projectNo: "",
        reportTag: "",
        qty: "",
        unit: "",
        school: "",
        constructionStart: "",
        constructionEnd: "",
        notes: "",
        totalProjectCosts: "",
        finalProjectCost: "",
        finalOverUnder: "",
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
    });

    res.json({ ok: true, row });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: String(err) });
  }
});


app.put("/api/postref/rows", async (req, res) => {
  try {
    const { districtSlug, rows } = req.body ?? {};

    if (!districtSlug || !Array.isArray(rows)) {
      return res.status(400).json({ error: "districtSlug and rows[] are required" });
    }

    const district = await prisma.district.findUnique({
      where: { slug: districtSlug },
      select: { id: true },
    });

    if (!district) {
      return res.status(404).json({ error: `District not found for slug: ${districtSlug}` });
    }

    const normalizeRow = (r) => ({
      actualFE: r.actualFE ?? "",
      category: r.category ?? "",
      cost: r.cost ?? "",
      estFE: r.estFE ?? "",
      unit: r.unit ?? "",
      school: r.school ?? "",
      project: r.project ?? "",
      projectNo: r.projectNo ?? "",
      reportTag: r.reportTag ?? "",
      qty: r.qty ?? "",
      constructionStart: r.constructionStart ?? "",
      constructionEnd: r.constructionEnd ?? "",
      notes: r.notes ?? "",
      totalProjectCosts: r.totalProjectCosts ?? "",
      finalProjectCost: r.finalProjectCost ?? "",
      finalOverUnder: r.finalOverUnder ?? "",
      caseworkFurniture: r.caseworkFurniture ?? "",
      technology: r.technology ?? "",
      contractorOHP: r.contractorOHP ?? "",
      contractorGenCond: r.contractorGenCond ?? "",
      totalConstructionCosts: r.totalConstructionCosts ?? "",
      professionalServiceFees: r.professionalServiceFees ?? "",
      designContingency: r.designContingency ?? "",
      constructionManager: r.constructionManager ?? "",
      testingConsultantFees: r.testingConsultantFees ?? "",
      environmentalConsultantFees: r.environmentalConsultantFees ?? "",
      doeReviewFees: r.doeReviewFees ?? "",
      codingLegalFees: r.codingLegalFees ?? "",
      reimbursableExpenses: r.reimbursableExpenses ?? "",
      totalSoftCosts: r.totalSoftCosts ?? "",
      constructionContingency: r.constructionContingency ?? "",
      totalProjectCost: r.totalProjectCost ?? "",
      potentialDebtSvcAid: r.potentialDebtSvcAid ?? "",
      finalCostAfterDebtServiceAid: r.finalCostAfterDebtServiceAid ?? "",
    });

    const ops = [];

    for (const r of rows) {
      const id = r?.id;
      const data = normalizeRow(r);

      if (typeof id === "string" && id.length > 0 && !id.startsWith("temp-")) {
        ops.push(
          prisma.postRefRow.upsert({
            where: { id },
            update: data,
            create: { districtId: district.id, ...data },
          })
        );
      } else {
        ops.push(
          prisma.postRefRow.create({
            data: { districtId: district.id, ...data },
          })
        );
      }
    }

    if (ops.length > 0) {
      await prisma.$transaction(ops);
    }

    const refreshed = await prisma.postRefRow.findMany({
      where: { districtId: district.id },
      orderBy: { createdAt: "asc" },
    });

    return res.json({ rows: refreshed });
  } catch (err) {
    console.error("PUT /api/postref/rows error:", err);
    return res.status(500).json({ error: "Failed to save rows" });
  }
});

app.delete("/api/postref/:id", async (req, res) => {
  try {
    const id = String(req.params.id || "").trim();

    if (!id) return res.status(400).json({ error: "Invalid id" });

    await prisma.postRefRow.delete({
      where: { id },
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/postref/:id failed", err);

    if (err?.code === "P2025") {
      return res.status(404).json({ error: "Row not found" });
    }

    return res.status(500).json({ error: "Failed to delete row" });
  }
});



app.get("/api/districts/:slug/column-formulas", async (req, res) => {
  try {
    const district = await prisma.district.findUnique({ where: { slug: req.params.slug } });
    if (!district) return res.status(404).json({ error: "District not found" });
    return res.json(district.columnFormulas ?? {});
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
});

app.put("/api/districts/:slug/column-formulas", async (req, res) => {
  try {
    const { table, formulas } = req.body;
    if (!table || !formulas) return res.status(400).json({ error: "table and formulas required" });
    const district = await prisma.district.findUnique({ where: { slug: req.params.slug } });
    if (!district) return res.status(404).json({ error: "District not found" });
    const existing = (district.columnFormulas && typeof district.columnFormulas === "object") ? district.columnFormulas : {};
    const updated = { ...existing, [table]: formulas };
    const result = await prisma.district.update({
      where: { slug: req.params.slug },
      data: { columnFormulas: updated },
    });
    return res.json({ ok: true, columnFormulas: result.columnFormulas });
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
});

app.post("/api/preref/export", async (req, res) => {
  try {
    const { districtSlug } = req.body;
    if (!districtSlug) return res.status(400).json({ error: "districtSlug required" });

    const district = await prisma.district.findUnique({ where: { slug: districtSlug } });
    if (!district) return res.status(404).json({ error: "District not found" });

    const rows = await prisma.preRefRow.findMany({
      where: { districtId: district.id },
      orderBy: { createdAt: "asc" },
    });

    const { sheets, drive } = getGoogleClients();

    // Server-side formula computation (mirrors client-side logic)
    const pm = (v) => { const n = Number(String(v ?? "").replace(/[^0-9.-]+/g, "")); return Number.isFinite(n) ? n : 0; };
    const computePreRefRow = (row) => {
      const cost = pm(row.cost), casework = pm(row.caseworkFurniture), tech = pm(row.technology);
      const profFees = pm(row.professionalServiceFees), constrMgr = pm(row.constructionManager);
      const testing = pm(row.testingConsultantFees), enviro = pm(row.environmentalConsultantFees);
      const doe = pm(row.doeReviewFees), legal = pm(row.codingLegalFees), reimb = pm(row.reimbursableExpenses);
      const debtAid = pm(row.potentialDebtSvcAid);
      const contractorOHP = (cost + casework + tech) * 0.1;
      const contractorGenCond = (cost + casework + tech) * 0.05;
      const totalConstructionCosts = cost + casework + tech + contractorOHP + contractorGenCond;
      const designContingency = (totalConstructionCosts + profFees) * 0.025;
      const totalSoftCosts = profFees + designContingency + constrMgr + testing + enviro + doe + legal + reimb;
      const constructionContingency = totalConstructionCosts * 0.1;
      const totalProjectCost = totalConstructionCosts + totalSoftCosts + constructionContingency;
      const finalCostAfterDebtServiceAid = totalProjectCost - debtAid;
      return { contractorOHP, contractorGenCond, totalConstructionCosts, designContingency, totalSoftCosts, constructionContingency, totalProjectCost, finalCostAfterDebtServiceAid };
    };
    const calcs = rows.map(computePreRefRow);

    // Column definitions: [header, getValue(row, calc), pixelWidth]
    const COL_DEFS = [
      ["PRIORITY",                                          (r)    => r.priority ?? "",                    70],
      [`${district.name.toUpperCase()} - POTENTIAL PROJECTS`, (r) => r.project ?? "",                    340],
      ["INCLUDE IN\nPROJECT Y/N",                          (r)    => r.include ?? "",                    100],
      ["QTY",                                               (r)    => r.qty ?? "",                         60],
      ["UNIT",                                              (r)    => r.unit ?? "",                        60],
      ["COST",                                              (r)    => r.cost ?? "",                       110],
      ["CASEWORK /\nFURNITURE",                             (r)    => r.caseworkFurniture ?? "",          100],
      ["TECHNOLOGY",                                        (r)    => r.technology ?? "",                 100],
      ["CONTRACTOR\nOH&P 10%",                              (r, c) => c.contractorOHP,                   125],
      ["CONTRACTOR\nGEN COND 5%",                           (r, c) => c.contractorGenCond,               125],
      ["TOTAL\nCONSTRUCTION\nCOSTS",                       (r, c) => c.totalConstructionCosts,           125],
      ["PROFESSIONAL\nSERVICE FEES",                        (r)    => r.professionalServiceFees ?? "",   135],
      ["DESIGN\nCONTINGENCY\n2.5%",                        (r, c) => c.designContingency,               120],
      ["CONSTRUCTION\nMANAGER",                             (r)    => r.constructionManager ?? "",       125],
      ["TESTING\nCONSULTANT\nFEES",                        (r)    => r.testingConsultantFees ?? "",      120],
      ["ENVIRONMENTAL\nCONSULTANT\nFEES",                  (r)    => r.environmentalConsultantFees ?? "", 150],
      ["DOE REVIEW\nFEES",                                  (r)    => r.doeReviewFees ?? "",              95],
      ["CODING /\nLEGAL FEES",                              (r)    => r.codingLegalFees ?? "",           105],
      ["REIMBURSABLE\nEXPENSES",                            (r)    => r.reimbursableExpenses ?? "",      130],
      ["TOTAL\nSOFT COSTS",                                 (r, c) => c.totalSoftCosts,                  100],
      ["CONSTRUCTION\nCONTINGENCY\n10%",                   (r, c) => c.constructionContingency,          130],
      ["TOTAL\nPROJECT COST",                               (r, c) => c.totalProjectCost,                115],
      ["POTENTIAL\nDEBT SVC AID",                           (r)    => r.potentialDebtSvcAid ?? "",       120],
      ["FINAL COST AFTER\nDEBT SERVICE AID",                (r, c) => c.finalCostAfterDebtServiceAid,   155],
    ];

    // Filter to columns that have at least one non-empty / non-zero value across all rows
    const hasValue = (v) => (typeof v === "number" ? v !== 0 : String(v ?? "").trim() !== "");
    const activeCols = COL_DEFS.filter((col, ci) =>
      rows.some((row, ri) => hasValue(COL_DEFS[ci][1](row, calcs[ri])))
    );
    const NUM_COLS = activeCols.length;

    const spreadsheet = await sheets.spreadsheets.create({
      requestBody: { properties: { title: `Pre-Referendum Export - ${district.name}` } },
      fields: "spreadsheetId",
    });
    const spreadsheetId = spreadsheet.data.spreadsheetId;

    const DARK_NAVY    = { red: 0.173, green: 0.243, blue: 0.400 };
    const SECTION_BLUE = { red: 0.282, green: 0.404, blue: 0.584 };
    const LIGHT_STRIPE = { red: 0.925, green: 0.937, blue: 0.957 };
    const WHITE        = { red: 1.0,   green: 1.0,   blue: 1.0 };
    const BLACK        = { red: 0.0,   green: 0.0,   blue: 0.0 };
    const GRAY_BORDER  = { red: 0.75,  green: 0.75,  blue: 0.75 };
    const solidBorder  = (color) => ({ style: "SOLID", width: 1, color });
    const allBorders   = (color) => ({ top: solidBorder(color), bottom: solidBorder(color), left: solidBorder(color), right: solidBorder(color) });

    // Group rows by reportTag
    const groupOrder = [];
    const groups = {};
    for (const row of rows) {
      const tag = row.reportTag?.trim() || "General";
      if (!groups[tag]) { groups[tag] = []; groupOrder.push(tag); }
      groups[tag].push(row);
    }

    const sheetValues = [];
    const rowMeta = [];

    sheetValues.push(activeCols.map(([header]) => header));
    rowMeta.push({ type: "header" });

    for (const tag of groupOrder) {
      sheetValues.push([tag, ...Array(NUM_COLS - 1).fill("")]);
      rowMeta.push({ type: "section" });

      for (const row of groups[tag]) {
        const ri = rows.indexOf(row);
        sheetValues.push(activeCols.map(([, getValue]) => {
          const v = getValue(row, calcs[ri]);
          return typeof v === "number" ? Math.round(v) : (v ?? "");
        }));
        rowMeta.push({ type: "data" });
      }
    }

    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: "Sheet1!A1",
      valueInputOption: "USER_ENTERED",
      requestBody: { values: sheetValues },
    });

    const requests = [];
    let dataRowIndex = 0;
    const projectColIdx = activeCols.findIndex(([h]) => h.includes("POTENTIAL PROJECTS"));

    for (let i = 0; i < rowMeta.length; i++) {
      const { type } = rowMeta[i];
      if (type === "header") {
        requests.push({
          repeatCell: {
            range: { sheetId: 0, startRowIndex: i, endRowIndex: i + 1, startColumnIndex: 0, endColumnIndex: NUM_COLS },
            cell: {
              userEnteredFormat: {
                backgroundColor: DARK_NAVY,
                textFormat: { bold: true, fontSize: 10, foregroundColor: WHITE },
                horizontalAlignment: "CENTER", verticalAlignment: "MIDDLE",
                borders: allBorders(DARK_NAVY), wrapStrategy: "CLIP",
              },
            },
            fields: "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment,borders,wrapStrategy)",
          },
        });
        requests.push({
          updateDimensionProperties: {
            range: { sheetId: 0, dimension: "ROWS", startIndex: i, endIndex: i + 1 },
            properties: { pixelSize: 75 }, fields: "pixelSize",
          },
        });
      } else if (type === "section") {
        requests.push({
          mergeCells: {
            range: { sheetId: 0, startRowIndex: i, endRowIndex: i + 1, startColumnIndex: 0, endColumnIndex: NUM_COLS },
            mergeType: "MERGE_ALL",
          },
        });
        requests.push({
          repeatCell: {
            range: { sheetId: 0, startRowIndex: i, endRowIndex: i + 1, startColumnIndex: 0, endColumnIndex: NUM_COLS },
            cell: {
              userEnteredFormat: {
                backgroundColor: SECTION_BLUE,
                textFormat: { bold: true, fontSize: 10, foregroundColor: WHITE },
                horizontalAlignment: "LEFT", verticalAlignment: "MIDDLE",
                borders: allBorders(SECTION_BLUE), wrapStrategy: "WRAP",
              },
            },
            fields: "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment,borders,wrapStrategy)",
          },
        });
        requests.push({
          updateDimensionProperties: {
            range: { sheetId: 0, dimension: "ROWS", startIndex: i, endIndex: i + 1 },
            properties: { pixelSize: 30 }, fields: "pixelSize",
          },
        });
      } else {
        const rowBg = dataRowIndex % 2 === 0 ? WHITE : LIGHT_STRIPE;
        dataRowIndex++;
        requests.push({
          repeatCell: {
            range: { sheetId: 0, startRowIndex: i, endRowIndex: i + 1, startColumnIndex: 0, endColumnIndex: NUM_COLS },
            cell: {
              userEnteredFormat: {
                backgroundColor: rowBg,
                textFormat: { bold: false, fontSize: 10, foregroundColor: BLACK },
                horizontalAlignment: "CENTER", verticalAlignment: "MIDDLE",
                borders: allBorders(GRAY_BORDER), wrapStrategy: "WRAP",
              },
            },
            fields: "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment,borders,wrapStrategy)",
          },
        });
        if (projectColIdx >= 0) {
          requests.push({
            repeatCell: {
              range: { sheetId: 0, startRowIndex: i, endRowIndex: i + 1, startColumnIndex: projectColIdx, endColumnIndex: projectColIdx + 1 },
              cell: { userEnteredFormat: { horizontalAlignment: "LEFT" } },
              fields: "userEnteredFormat(horizontalAlignment)",
            },
          });
        }
      }
    }

    for (let c = 0; c < activeCols.length; c++) {
      requests.push({
        updateDimensionProperties: {
          range: { sheetId: 0, dimension: "COLUMNS", startIndex: c, endIndex: c + 1 },
          properties: { pixelSize: activeCols[c][2] }, fields: "pixelSize",
        },
      });
    }

    requests.push({
      updateSheetProperties: {
        properties: { sheetId: 0, gridProperties: { frozenRowCount: 1 } },
        fields: "gridProperties.frozenRowCount",
      },
    });

    await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests } });
    await drive.permissions.create({ fileId: spreadsheetId, requestBody: { role: "writer", type: "anyone" } });

    return res.json({ ok: true, url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit` });
  } catch (err) {
    console.error("POST /api/preref/export error:", err);
    const raw = err?.response?.data?.error_description || err?.response?.data?.error || err?.message || String(err);
    const detail = typeof raw === "object" ? (raw?.message ?? JSON.stringify(raw)) : raw;
    return res.status(500).json({ error: "Export failed", detail });
  }
});


app.post("/api/postref/export", async (req, res) => {
  try {
    const { districtSlug } = req.body;
    if (!districtSlug) return res.status(400).json({ error: "districtSlug required" });

    const district = await prisma.district.findUnique({ where: { slug: districtSlug } });
    if (!district) return res.status(404).json({ error: "District not found" });

    const rows = await prisma.postRefRow.findMany({
      where: { districtId: district.id },
      orderBy: { createdAt: "asc" },
    });

    const { sheets, drive } = getGoogleClients();

    // Server-side formula computation (mirrors client-side logic)
    const pm = (v) => { const n = Number(String(v ?? "").replace(/[^0-9.-]+/g, "")); return Number.isFinite(n) ? n : 0; };
    const computePostRefRow = (row) => {
      const cost = pm(row.cost), casework = pm(row.caseworkFurniture), tech = pm(row.technology);
      const profFees = pm(row.professionalServiceFees), constrMgr = pm(row.constructionManager);
      const testing = pm(row.testingConsultantFees), enviro = pm(row.environmentalConsultantFees);
      const doe = pm(row.doeReviewFees), legal = pm(row.codingLegalFees), reimb = pm(row.reimbursableExpenses);
      const debtAid = pm(row.potentialDebtSvcAid), finalProjectCost = pm(row.finalProjectCost);
      const contractorOHP = (cost + casework + tech) * 0.1;
      const contractorGenCond = (cost + casework + tech) * 0.05;
      const totalConstructionCosts = cost + casework + tech + contractorOHP + contractorGenCond;
      const designContingency = (totalConstructionCosts + profFees) * 0.025;
      const totalSoftCosts = profFees + designContingency + constrMgr + testing + enviro + doe + legal + reimb;
      const constructionContingency = totalConstructionCosts * 0.1;
      const totalProjectCost = totalConstructionCosts + totalSoftCosts + constructionContingency;
      const finalCostAfterDebtServiceAid = totalProjectCost - debtAid;
      const totalProjectCosts = totalProjectCost;
      const finalOverUnder = finalProjectCost - totalProjectCosts;
      return { contractorOHP, contractorGenCond, totalConstructionCosts, designContingency, totalSoftCosts, constructionContingency, totalProjectCost, finalCostAfterDebtServiceAid, totalProjectCosts, finalOverUnder };
    };

    const calcMap = new Map(rows.map((row) => [row.id, computePostRefRow(row)]));

    // Column definitions: [header, getValue(row, calc), pixelWidth, type, fieldName]
    // type: "text" | "money" | "date"
    // fieldName identifies the field for formula-column cross-referencing
    const COL_DEFS = [
      ["PROJECT #",                                    (r)    => r.projectNo ?? "",                    80,  "text",  "projectNo"],
      ["REPORT TAG",                                   (r)    => r.reportTag ?? "",                   120,  "text",  "reportTag"],
      ["SCHOOL",                                       (r)    => r.school ?? "",                      150,  "text",  "school"],
      [`${district.name.toUpperCase()} -\nPROJECTS`,  (r)    => r.project ?? "",                     320,  "text",  "project"],
      ["QTY",                                          (r)    => r.qty ?? "",                          60,  "text",  "qty"],
      ["UNIT",                                         (r)    => r.unit ?? "",                         60,  "text",  "unit"],
      ["COST",                                         (r)    => r.cost ?? "",                        100,  "money", "cost"],
      ["ESTIMATED\nFURN. &\nEQUIPMENT",               (r)    => r.estFE ?? "",                       125,  "money", "estFE"],
      ["ACTUAL\nFURNITURE",                            (r)    => r.actualFE ?? "",                    125,  "money", "actualFE"],
      ["CONSTRUCTION\nSTART",                          (r)    => r.constructionStart ?? "",           130,  "date",  "constructionStart"],
      ["CONSTRUCTION\nEND",                            (r)    => r.constructionEnd ?? "",             130,  "date",  "constructionEnd"],
      ["NOTES",                                        (r)    => r.notes ?? "",                       150,  "text",  "notes"],
      ["TOTAL\nPROJECT COSTS",                         (r, c) => c.totalProjectCosts,                125,  "money", "totalProjectCosts"],
      ["FINAL\nPROJECT COST",                          (r)    => r.finalProjectCost ?? "",            115,  "money", "finalProjectCost"],
      ["FINAL\nOVER/UNDER",                            (r, c) => c.finalOverUnder,                   115,  "money", "finalOverUnder"],
      ["CASEWORK /\nFURNITURE",                        (r)    => r.caseworkFurniture ?? "",           105,  "money", "caseworkFurniture"],
      ["TECHNOLOGY",                                   (r)    => r.technology ?? "",                  100,  "money", "technology"],
      ["CONTRACTOR\nOH&P 10%",                         (r, c) => c.contractorOHP,                    125,  "money", "contractorOHP"],
      ["CONTRACTOR\nGEN COND 5%",                      (r, c) => c.contractorGenCond,                125,  "money", "contractorGenCond"],
      ["TOTAL\nCONSTR. COSTS",                         (r, c) => c.totalConstructionCosts,           115,  "money", "totalConstructionCosts"],
      ["PROFESSIONAL\nSERVICE FEES",                   (r)    => r.professionalServiceFees ?? "",    135,  "money", "professionalServiceFees"],
      ["DESIGN\nCONTINGENCY\n2.5%",                   (r, c) => c.designContingency,                120,  "money", "designContingency"],
      ["CONSTRUCTION\nMANAGER",                        (r)    => r.constructionManager ?? "",        130,  "money", "constructionManager"],
      ["TESTING\nCONSULT. FEES",                       (r)    => r.testingConsultantFees ?? "",      120,  "money", "testingConsultantFees"],
      ["ENVIRON.\nCONSULT. FEES",                      (r)    => r.environmentalConsultantFees ?? "", 125, "money", "environmentalConsultantFees"],
      ["DOE REVIEW\nFEES",                             (r)    => r.doeReviewFees ?? "",               95,  "money", "doeReviewFees"],
      ["CODING /\nLEGAL FEES",                         (r)    => r.codingLegalFees ?? "",            105,  "money", "codingLegalFees"],
      ["REIMBURSABLE\nEXPENSES",                       (r)    => r.reimbursableExpenses ?? "",       135,  "money", "reimbursableExpenses"],
      ["TOTAL\nSOFT COSTS",                            (r, c) => c.totalSoftCosts,                   105,  "money", "totalSoftCosts"],
      ["CONSTR.\nCONTINGENCY\n10%",                   (r, c) => c.constructionContingency,          125,  "money", "constructionContingency"],
      ["TOTAL\nPROJECT COST",                          (r, c) => c.totalProjectCost,                 115,  "money", "totalProjectCost"],
      ["POTENTIAL\nDEBT SVC AID",                      (r)    => r.potentialDebtSvcAid ?? "",        115,  "money", "potentialDebtSvcAid"],
      ["FINAL COST AFTER\nDEBT SERVICE AID",           (r, c) => c.finalCostAfterDebtServiceAid,    155,  "money", "finalCostAfterDebtServiceAid"],
    ];

    // Filter columns by whether any row has a non-empty / non-zero value (checked globally across all rows)
    const hasValue = (v) => (typeof v === "number" ? v !== 0 : String(v ?? "").trim() !== "");
    const activeCols = COL_DEFS.filter((col, ci) =>
      rows.some((row) => hasValue(COL_DEFS[ci][1](row, calcMap.get(row.id))))
    );
    const NUM_COLS = activeCols.length;

    // Build field-name → Sheets column letter map (e.g. "cost" → "G")
    const toColLetter = (idx) => {
      let s = "", n = idx + 1;
      while (n > 0) { s = String.fromCharCode(64 + (n % 26 || 26)) + s; n = Math.floor((n - 1) / 26); }
      return s;
    };
    const fieldColMap = {};
    activeCols.forEach(([, , , , fieldName], i) => { if (fieldName) fieldColMap[fieldName] = toColLetter(i); });
    const ref = (field, row) => fieldColMap[field] ? `${fieldColMap[field]}${row}` : "0";

    // Sheets formula builders for each calculated column (mirrors client-side formulas)
    const SHEET_FORMULAS = {
      contractorOHP:           (r) => `=(${ref("cost",r)}+${ref("caseworkFurniture",r)}+${ref("technology",r)})*0.1`,
      contractorGenCond:       (r) => `=(${ref("cost",r)}+${ref("caseworkFurniture",r)}+${ref("technology",r)})*0.05`,
      totalConstructionCosts:  (r) => `=${ref("cost",r)}+${ref("caseworkFurniture",r)}+${ref("technology",r)}+${ref("contractorOHP",r)}+${ref("contractorGenCond",r)}`,
      designContingency:       (r) => `=(${ref("totalConstructionCosts",r)}+${ref("professionalServiceFees",r)})*0.025`,
      totalSoftCosts:          (r) => `=${ref("professionalServiceFees",r)}+${ref("designContingency",r)}+${ref("constructionManager",r)}+${ref("testingConsultantFees",r)}+${ref("environmentalConsultantFees",r)}+${ref("doeReviewFees",r)}+${ref("codingLegalFees",r)}+${ref("reimbursableExpenses",r)}`,
      constructionContingency: (r) => `=${ref("totalConstructionCosts",r)}*0.1`,
      totalProjectCost:        (r) => `=${ref("totalConstructionCosts",r)}+${ref("totalSoftCosts",r)}+${ref("constructionContingency",r)}`,
      finalCostAfterDebtServiceAid: (r) => `=${ref("totalProjectCost",r)}-${ref("potentialDebtSvcAid",r)}`,
      totalProjectCosts:       (r) => `=${ref("totalProjectCost",r)}`,
      finalOverUnder:          (r) => `=${ref("finalProjectCost",r)}-${ref("totalProjectCosts",r)}`,
    };

    const CATEGORIES = [...new Set(rows.map((r) => r.category).filter(Boolean))];
    const tabDefs = [
      { title: "All Projects", rows },
      ...CATEGORIES.map((cat) => ({
        title: cat.charAt(0) + cat.slice(1).toLowerCase(),
        rows: rows.filter((r) => r.category === cat),
      })),
    ];

    const spreadsheet = await sheets.spreadsheets.create({
      requestBody: {
        properties: { title: `Post-Referendum Export - ${district.name}` },
        sheets: tabDefs.map((tab, i) => ({
          properties: { sheetId: i, title: tab.title, index: i },
        })),
      },
    });
    const spreadsheetId = spreadsheet.data.spreadsheetId;

    const DARK_NAVY    = { red: 0.173, green: 0.243, blue: 0.400 };
    const LIGHT_STRIPE = { red: 0.925, green: 0.937, blue: 0.957 };
    const WHITE        = { red: 1.0,   green: 1.0,   blue: 1.0 };
    const BLACK        = { red: 0.0,   green: 0.0,   blue: 0.0 };
    const GRAY_BORDER  = { red: 0.75,  green: 0.75,  blue: 0.75 };
    const solidBorder  = (color) => ({ style: "SOLID", width: 1, color });
    const allBorders   = (color) => ({ top: solidBorder(color), bottom: solidBorder(color), left: solidBorder(color), right: solidBorder(color) });

    const buildTabValues = (tabRows) => [
      activeCols.map(([header]) => header),
      ...tabRows.map((row, rowIdx) => {
        const calc = calcMap.get(row.id);
        const sheetRow = rowIdx + 2; // row 1 is header; data starts at 2
        return activeCols.map(([, getValue, , type, fieldName]) => {
          // Emit a live Sheets formula for all calculated columns
          if (fieldName && SHEET_FORMULAS[fieldName]) return SHEET_FORMULAS[fieldName](sheetRow);
          const v = getValue(row, calc);
          if (type === "money") {
            if (typeof v === "number") return Math.round(v);
            return String(v ?? "").trim() === "" ? "" : Math.round(pm(v));
          }
          if (type === "date") return v ?? "";
          return typeof v === "number" ? Math.round(v) : (v ?? "");
        });
      }),
    ];

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: {
        valueInputOption: "USER_ENTERED",
        data: tabDefs.map((tab) => ({ range: `${tab.title}!A1`, values: buildTabValues(tab.rows) })),
      },
    });

    const projectColIdx = activeCols.findIndex(([h]) => h.includes("PROJECTS"));
    const notesColIdx   = activeCols.findIndex(([h]) => h === "NOTES");
    const requests = [];

    for (let tabIdx = 0; tabIdx < tabDefs.length; tabIdx++) {
      const sheetId = tabIdx;
      const dataRowCount = tabDefs[tabIdx].rows.length;
      const totalRows = 1 + dataRowCount;

      requests.push({
        repeatCell: {
          range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: NUM_COLS },
          cell: {
            userEnteredFormat: {
              backgroundColor: DARK_NAVY,
              textFormat: { bold: true, fontSize: 10, foregroundColor: WHITE },
              horizontalAlignment: "CENTER", verticalAlignment: "MIDDLE",
              borders: allBorders(DARK_NAVY), wrapStrategy: "CLIP",
            },
          },
          fields: "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment,borders,wrapStrategy)",
        },
      });
      requests.push({
        updateDimensionProperties: {
          range: { sheetId, dimension: "ROWS", startIndex: 0, endIndex: 1 },
          properties: { pixelSize: 75 }, fields: "pixelSize",
        },
      });

      if (dataRowCount > 0) {
        requests.push({
          repeatCell: {
            range: { sheetId, startRowIndex: 1, endRowIndex: totalRows, startColumnIndex: 0, endColumnIndex: NUM_COLS },
            cell: {
              userEnteredFormat: {
                textFormat: { bold: false, fontSize: 10, foregroundColor: BLACK },
                horizontalAlignment: "CENTER", verticalAlignment: "MIDDLE",
                borders: allBorders(GRAY_BORDER), wrapStrategy: "WRAP",
              },
            },
            fields: "userEnteredFormat(textFormat,horizontalAlignment,verticalAlignment,borders,wrapStrategy)",
          },
        });
        if (projectColIdx >= 0) {
          requests.push({
            repeatCell: {
              range: { sheetId, startRowIndex: 1, endRowIndex: totalRows, startColumnIndex: projectColIdx, endColumnIndex: projectColIdx + 1 },
              cell: { userEnteredFormat: { horizontalAlignment: "LEFT" } },
              fields: "userEnteredFormat(horizontalAlignment)",
            },
          });
        }
        if (notesColIdx >= 0) {
          requests.push({
            repeatCell: {
              range: { sheetId, startRowIndex: 1, endRowIndex: totalRows, startColumnIndex: notesColIdx, endColumnIndex: notesColIdx + 1 },
              cell: { userEnteredFormat: { horizontalAlignment: "LEFT" } },
              fields: "userEnteredFormat(horizontalAlignment)",
            },
          });
        }
        requests.push({
          addBanding: {
            bandedRange: {
              range: { sheetId, startRowIndex: 1, endRowIndex: totalRows, startColumnIndex: 0, endColumnIndex: NUM_COLS },
              rowProperties: { firstBandColor: WHITE, secondBandColor: LIGHT_STRIPE },
            },
          },
        });
      }

      for (let c = 0; c < activeCols.length; c++) {
        requests.push({
          updateDimensionProperties: {
            range: { sheetId, dimension: "COLUMNS", startIndex: c, endIndex: c + 1 },
            properties: { pixelSize: activeCols[c][2] }, fields: "pixelSize",
          },
        });
      }

      // Apply number formats per column type
      if (dataRowCount > 0) {
        for (let c = 0; c < activeCols.length; c++) {
          const colType = activeCols[c][3];
          if (colType === "money") {
            requests.push({
              repeatCell: {
                range: { sheetId, startRowIndex: 1, endRowIndex: totalRows, startColumnIndex: c, endColumnIndex: c + 1 },
                cell: { userEnteredFormat: { numberFormat: { type: "CURRENCY", pattern: '"$"#,##0;-"$"#,##0' } } },
                fields: "userEnteredFormat(numberFormat)",
              },
            });
          } else if (colType === "date") {
            requests.push({
              repeatCell: {
                range: { sheetId, startRowIndex: 1, endRowIndex: totalRows, startColumnIndex: c, endColumnIndex: c + 1 },
                cell: { userEnteredFormat: { numberFormat: { type: "DATE", pattern: "mmm yyyy" } } },
                fields: "userEnteredFormat(numberFormat)",
              },
            });
          }
        }
      }

      requests.push({
        updateSheetProperties: {
          properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
          fields: "gridProperties.frozenRowCount",
        },
      });
    }

    await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests } });
    await drive.permissions.create({ fileId: spreadsheetId, requestBody: { role: "writer", type: "anyone" } });

    return res.json({ ok: true, url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit` });
  } catch (err) {
    console.error("POST /api/postref/export error:", err);
    console.error("EXPORT ERROR RESPONSE DATA:", err.response?.data);
    const raw = err?.response?.data?.error_description || err?.response?.data?.error || err?.message || String(err);
    const detail = typeof raw === "object" ? (raw?.message ?? JSON.stringify(raw)) : raw;
    return res.status(500).json({ error: "Export failed", detail });
  }
});


app.post("/api/postref/import-from-preref", async (req, res) => {
  try {
    const { districtSlug } = req.body;

    if (!districtSlug) {
      return res.status(400).json({ error: "districtSlug required" });
    }

    const district = await prisma.district.findUnique({
      where: { slug: districtSlug },
    });

    if (!district) {
      return res.status(404).json({ error: "District not found" });
    }

    const preRefRows = await prisma.preRefRow.findMany({
      where: { districtId: district.id, include: "Y" },
      orderBy: { createdAt: "asc" },
    });

    await prisma.postRefRow.deleteMany({ where: { districtId: district.id } });

    const ops = preRefRows.map((r) =>
      prisma.postRefRow.create({
        data: {
          districtId: district.id,
          projectNo: r.priority,
          reportTag: r.reportTag,
          category: r.reportTag,
          project: r.project,
          qty: r.qty,
          unit: r.unit,
          cost: r.cost,
          school: "",
          estFE: "",
          actualFE: "",
          caseworkFurniture: r.caseworkFurniture ?? "",
          technology: r.technology ?? "",
          contractorOHP: r.contractorOHP ?? "",
          contractorGenCond: r.contractorGenCond ?? "",
          totalConstructionCosts: r.totalConstructionCosts ?? "",
          professionalServiceFees: r.professionalServiceFees ?? "",
          designContingency: r.designContingency ?? "",
          constructionManager: r.constructionManager ?? "",
          testingConsultantFees: r.testingConsultantFees ?? "",
          environmentalConsultantFees: r.environmentalConsultantFees ?? "",
          doeReviewFees: r.doeReviewFees ?? "",
          codingLegalFees: r.codingLegalFees ?? "",
          reimbursableExpenses: r.reimbursableExpenses ?? "",
          totalSoftCosts: r.totalSoftCosts ?? "",
          constructionContingency: r.constructionContingency ?? "",
          totalProjectCost: r.totalProjectCost ?? "",
          potentialDebtSvcAid: r.potentialDebtSvcAid ?? "",
          finalCostAfterDebtServiceAid: r.finalCostAfterDebtServiceAid ?? "",
        },
      })
    );

    if (ops.length > 0) {
      await prisma.$transaction(ops);
    }

    const refreshed = await prisma.postRefRow.findMany({
      where: { districtId: district.id },
      orderBy: { createdAt: "asc" },
    });

    return res.json({ ok: true, imported: preRefRows.length, rows: refreshed });
  } catch (err) {
    console.error("POST /api/postref/import-from-preref error:", err);
    return res.status(500).json({ error: "Failed to import" });
  }
});

app.get("/api/districts", async (_req, res) => {
  try {
    const districts = await prisma.district.findMany({
      orderBy: { name: "asc" },
      select: { id: true, slug: true, name: true, location: true, studentCount: true, gradeRange: true, blurb: true },
    });
    res.json({ ok: true, districts });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.post("/api/districts", async (req, res) => {
  try {
    const { name, location = "", blurb = "" } = req.body;
    if (!name?.trim()) return res.status(400).json({ ok: false, error: "Name is required" });

    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const district = await prisma.district.create({
      data: { slug, name: name.trim(), location: location.trim(), blurb: blurb.trim() },
    });

    res.json({ ok: true, district });
  } catch (err) {
    if (err.code === "P2002") return res.status(409).json({ ok: false, error: "A district with that name already exists" });
    console.error("POST /api/districts error:", err);
    res.status(500).json({ ok: false, error: String(err) });
  }
});

function getGoogleClients() {
  console.log("GOOGLE_CLIENT_ID:", process.env.GOOGLE_CLIENT_ID?.slice(0, 20) + "...");
  console.log("GOOGLE_REFRESH_TOKEN:", process.env.GOOGLE_REFRESH_TOKEN?.slice(0, 20) + "...");
  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  auth.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });
  return {
    sheets: google.sheets({ version: "v4", auth }),
    drive: google.drive({ version: "v3", auth }),
  };
}



app.get("/api/facilities/docs", async (req, res) => {
  try {
    const { districtSlug } = req.query;
    if (!districtSlug) return res.status(400).json({ error: "districtSlug required" });

    const district = await prisma.district.findUnique({ where: { slug: districtSlug } });
    if (!district) return res.json({ ok: true, docs: [] });

    const docs = await prisma.facilitiesDoc.findMany({
      where: { districtId: district.id },
      orderBy: { createdAt: "asc" },
    });

    return res.json({ ok: true, docs });
  } catch (err) {
    console.error("GET /api/facilities/docs error:", err);
    return res.status(500).json({ error: "Failed to fetch docs" });
  }
});

app.post("/api/facilities/upload", async (req, res) => {
  try {
    const { districtSlug, label, driveUrl } = req.body;
    if (!districtSlug || !label || !driveUrl) {
      return res.status(400).json({ error: "districtSlug, label, and driveUrl are required" });
    }

    const district = await prisma.district.upsert({
      where: { slug: districtSlug },
      update: {},
      create: { slug: districtSlug, name: districtSlug.toUpperCase() },
    });

    // Store the drive embed URL in the filename column
    const doc = await prisma.facilitiesDoc.create({
      data: { districtId: district.id, label, filename: driveUrl },
    });

    return res.json({ ok: true, doc });
  } catch (err) {
    console.error("POST /api/facilities/upload error:", err);
    return res.status(500).json({ error: "Upload failed" });
  }
});

app.delete("/api/facilities/doc/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await prisma.facilitiesDoc.findUnique({ where: { id } });
    if (!doc) return res.status(404).json({ error: "Doc not found" });

    await prisma.facilitiesDoc.delete({ where: { id } });
    return res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/facilities/doc/:id error:", err);
    return res.status(500).json({ error: "Delete failed" });
  }
});

const EXTRACTION_PROMPT = `You are analyzing one or more school facilities audit reports. Extract ALL individual construction/renovation project line items across all documents and return them as a single JSON array.

Each object must use EXACTLY these field names (all values are strings):
{
  "priority": "numeric priority or section number if visible, otherwise empty string",
  "reportTag": "section/category code or tag (e.g. 'HS-1', 'HVAC', 'B-3'), otherwise empty string",
  "project": "full project description — be thorough and include all detail",
  "include": "Y",
  "qty": "quantity if stated (e.g. '1', '4'), otherwise empty string",
  "unit": "unit of measure (e.g. 'LS', 'EA', 'SF') if stated, otherwise empty string",
  "cost": "estimated cost as a plain number string (e.g. '250000'), strip all dollar signs and commas, empty string if not found",
  "caseworkFurniture": "cost if listed, else empty string",
  "technology": "cost if listed, else empty string",
  "contractorOHP": "cost if listed, else empty string",
  "contractorGenCond": "cost if listed, else empty string",
  "totalConstructionCosts": "cost if listed, else empty string",
  "professionalServiceFees": "cost if listed, else empty string",
  "designContingency": "cost if listed, else empty string",
  "constructionManager": "cost if listed, else empty string",
  "testingConsultantFees": "cost if listed, else empty string",
  "environmentalConsultantFees": "cost if listed, else empty string",
  "doeReviewFees": "cost if listed, else empty string",
  "codingLegalFees": "cost if listed, else empty string",
  "reimbursableExpenses": "cost if listed, else empty string",
  "totalSoftCosts": "cost if listed, else empty string",
  "constructionContingency": "cost if listed, else empty string",
  "totalProjectCost": "cost if listed, else empty string",
  "potentialDebtSvcAid": "cost if listed, else empty string",
  "finalCostAfterDebtServiceAid": "cost if listed, else empty string"
}

Return ONLY a valid JSON array — no markdown, no explanation, no code fences.`;

// Helper: extract PreRef rows from a single PDF buffer
async function extractPdfRows(buffer, label) {
  let textContent = "";
  try {
    const parsed = await pdfParse(buffer);
    if (parsed.text.trim()) textContent = parsed.text.trim();
  } catch (e) {
    console.warn(`pdf-parse failed for "${label}":`, e.message);
  }

  const contentParts = textContent
    ? [`${EXTRACTION_PROMPT}\n\nDOCUMENT TEXT:\n${textContent}`]
    : [{ inlineData: { mimeType: "application/pdf", data: buffer.toString("base64") } }, EXTRACTION_PROMPT];

  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  let result;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      result = await model.generateContent(contentParts);
      break;
    } catch (e) {
      if (attempt < 3 && (e.status === 502 || e.status === 503 || String(e).includes("502") || String(e).includes("503"))) {
        console.warn(`Gemini ${e.status ?? "5xx"}, retrying (${attempt}/3)…`);
        await new Promise((r) => setTimeout(r, attempt * 3000));
      } else throw e;
    }
  }

  let text = result.response.text().trim();
  text = text.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/i, "").trim();
  return JSON.parse(text);
}

// Process one PDF at a time (called sequentially from the frontend)
app.post("/api/preref/extract-single", async (req, res) => {
  try {
    const { type, name, fileId, label } = req.body ?? {};

    let buffer;
    if (type === "static") {
      const staticMap = {
        written: join(__dirname, "../../src/01_written-report-highschool.pdf"),
        issues: join(__dirname, "../../src/04_issues-floorplans-highschool.pdf"),
      };
      const p = staticMap[name];
      if (!p || !existsSync(p)) {
        return res.status(404).json({ ok: false, error: `Static PDF not found: ${name}` });
      }
      buffer = readFileSync(p);
    } else if (type === "drive") {
      if (!fileId) return res.status(400).json({ ok: false, error: "fileId required" });
      const { drive } = getGoogleClients();
      const resp = await drive.files.get({ fileId, alt: "media" }, { responseType: "arraybuffer" });
      buffer = Buffer.from(resp.data);
    } else {
      return res.status(400).json({ ok: false, error: "type must be 'static' or 'drive'" });
    }

    const rows = await extractPdfRows(buffer, label ?? name ?? fileId);
    res.json({ ok: true, rows });
  } catch (err) {
    console.error("extract-single error:", err);
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.post("/api/preref/extract-from-facilities", async (req, res) => {
  try {
    const { districtSlug } = req.body ?? {};
    if (!districtSlug) {
      return res.status(400).json({ ok: false, error: "districtSlug required" });
    }

    const textChunks = [];   // text-based PDFs → extracted text
    const inlineParts = [];  // scanned PDFs → sent as base64 for Gemini vision

    const processBuffer = async (buffer, label) => {
      try {
        const parsed = await pdfParse(buffer);
        if (parsed.text.trim()) {
          textChunks.push(`=== ${label} ===\n${parsed.text.trim()}`);
          return;
        }
      } catch (e) {
        console.warn(`pdf-parse failed for "${label}":`, e.message);
      }
      // No text found → scanned PDF, use Gemini vision
      inlineParts.push({ inlineData: { mimeType: "application/pdf", data: buffer.toString("base64") } });
    };

    // 1. Static PDFs bundled with the app
    const staticPdfs = [
      { path: join(__dirname, "../../src/01_written-report-highschool.pdf"), label: "Written Report" },
      { path: join(__dirname, "../../src/04_issues-floorplans-highschool.pdf"), label: "Issues & Floorplans" },
    ];
    for (const { path: p, label } of staticPdfs) {
      if (existsSync(p)) await processBuffer(readFileSync(p), label);
    }

    // 2. Dynamic docs uploaded to the facilities audit tab (Google Drive)
    const district = await prisma.district.findUnique({ where: { slug: districtSlug } });
    if (district) {
      const docs = await prisma.facilitiesDoc.findMany({ where: { districtId: district.id } });
      if (docs.length > 0) {
        const { drive } = getGoogleClients();
        for (const doc of docs) {
          const match = doc.filename.match(/\/d\/([a-zA-Z0-9_-]+)/);
          if (!match) continue;
          try {
            const resp = await drive.files.get({ fileId: match[1], alt: "media" }, { responseType: "arraybuffer" });
            await processBuffer(Buffer.from(resp.data), doc.label);
          } catch (e) {
            console.warn(`Skipping Drive file (${doc.label}):`, e.message);
          }
        }
      }
    }

    if (textChunks.length === 0 && inlineParts.length === 0) {
      return res.status(400).json({ ok: false, error: "No documents found to process." });
    }

    // Build Gemini request: inline scanned PDFs first, then text content + prompt
    const contentParts = [...inlineParts];
    if (textChunks.length > 0) {
      contentParts.push(`${EXTRACTION_PROMPT}\n\nDOCUMENT TEXT:\n${textChunks.join("\n\n")}`);
    } else {
      contentParts.push(EXTRACTION_PROMPT);
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    let result;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        result = await model.generateContent(contentParts);
        break;
      } catch (e) {
        if (attempt < 3 && (e.status === 503 || String(e).includes("503"))) {
          console.warn(`Gemini 503, retrying (${attempt}/3)…`);
          await new Promise((r) => setTimeout(r, attempt * 3000));
        } else {
          throw e;
        }
      }
    }

    let text = result.response.text().trim();
    text = text.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/i, "").trim();
    const rows = JSON.parse(text);

    res.json({ ok: true, rows, sourceCount: textChunks.length + inlineParts.length });
  } catch (err) {
    console.error("extract-from-facilities error:", err);
    res.status(500).json({ ok: false, error: String(err) });
  }
});

// District CSV zip export
app.get("/api/districts/:slug/export/zip", async (req, res) => {
  try {
    const { slug } = req.params;
    const district = await prisma.district.findUnique({ where: { slug } });
    if (!district) return res.status(404).json({ error: "District not found" });

    const [preRefRows, postRefRows] = await Promise.all([
      prisma.preRefRow.findMany({ where: { districtId: district.id }, orderBy: { createdAt: "asc" } }),
      prisma.postRefRow.findMany({ where: { districtId: district.id }, orderBy: { createdAt: "asc" } }),
    ]);

    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const toCSV = (headers, rows, mapFn) =>
      [headers.map(esc).join(","), ...rows.map((r) => mapFn(r).map(esc).join(","))].join("\r\n");

    const preRefCSV = toCSV(
      ["PRIORITY","REPORT TAG","POTENTIAL PROJECTS","INCLUDE","QTY","UNIT","COST",
       "CASEWORK/FURNITURE","TECHNOLOGY","CONTRACTOR OH&P 10%","CONTRACTOR GEN COND 5%",
       "TOTAL CONSTRUCTION COSTS","PROFESSIONAL SERVICE FEES","DESIGN CONTINGENCY 2.5%",
       "CONSTRUCTION MANAGER","TESTING CONSULTANT FEES","ENVIRONMENTAL CONSULTANT FEES",
       "DOE REVIEW FEES","CODING/LEGAL FEES","REIMBURSABLE EXPENSES","TOTAL SOFT COSTS",
       "CONSTRUCTION CONTINGENCY 10%","TOTAL PROJECT COST","POTENTIAL DEBT SVC AID",
       "FINAL COST AFTER DEBT SERVICE AID"],
      preRefRows,
      (r) => [r.priority,r.reportTag,r.project,r.include,r.qty,r.unit,r.cost,
              r.caseworkFurniture,r.technology,r.contractorOHP,r.contractorGenCond,
              r.totalConstructionCosts,r.professionalServiceFees,r.designContingency,
              r.constructionManager,r.testingConsultantFees,r.environmentalConsultantFees,
              r.doeReviewFees,r.codingLegalFees,r.reimbursableExpenses,r.totalSoftCosts,
              r.constructionContingency,r.totalProjectCost,r.potentialDebtSvcAid,
              r.finalCostAfterDebtServiceAid]
    );

    const postRefCSV = toCSV(
      ["PROJECT #","REPORT TAG","SCHOOL","PROJECTS","QTY","UNIT","COST",
       "ESTIMATED FURNITURE & EQUIPMENT","ACTUAL FURNITURE","CONSTRUCTION START",
       "CONSTRUCTION END","NOTES","TOTAL PROJECT COSTS","FINAL PROJECT COST",
       "FINAL OVER/UNDER","CASEWORK/FURNITURE","TECHNOLOGY","CONTRACTOR OH&P 10%",
       "CONTRACTOR GEN COND 5%","TOTAL CONSTRUCTION COSTS","PROFESSIONAL SERVICE FEES",
       "DESIGN CONTINGENCY 2.5%","CONSTRUCTION MANAGER","TESTING CONSULTANT FEES",
       "ENVIRONMENTAL CONSULTANT FEES","DOE REVIEW FEES","CODING/LEGAL FEES",
       "REIMBURSABLE EXPENSES","TOTAL SOFT COSTS","CONSTRUCTION CONTINGENCY 10%",
       "TOTAL PROJECT COST","POTENTIAL DEBT SVC AID","FINAL COST AFTER DEBT SERVICE AID"],
      postRefRows,
      (r) => [r.projectNo,r.reportTag,r.school,r.project,r.qty,r.unit,r.cost,
              r.estFE,r.actualFE,r.constructionStart,r.constructionEnd,r.notes,
              r.totalProjectCosts,r.finalProjectCost,r.finalOverUnder,
              r.caseworkFurniture,r.technology,r.contractorOHP,r.contractorGenCond,
              r.totalConstructionCosts,r.professionalServiceFees,r.designContingency,
              r.constructionManager,r.testingConsultantFees,r.environmentalConsultantFees,
              r.doeReviewFees,r.codingLegalFees,r.reimbursableExpenses,r.totalSoftCosts,
              r.constructionContingency,r.totalProjectCost,r.potentialDebtSvcAid,
              r.finalCostAfterDebtServiceAid]
    );

    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="${slug}-export.zip"`);

    const archive = archiver("zip", { zlib: { level: 6 } });
    archive.on("error", (err) => { throw err; });
    archive.pipe(res);
    archive.append(preRefCSV, { name: "pre-referendum.csv" });
    archive.append(postRefCSV, { name: "post-referendum.csv" });
    archive.finalize();
  } catch (err) {
    console.error("GET /api/districts/:slug/export/zip error:", err);
    if (!res.headersSent) res.status(500).json({ error: String(err) });
  }
});

app.patch("/api/districts/:slug", async (req, res) => {
  try {
    const { slug } = req.params;
    const { name, location, blurb } = req.body;
    const district = await prisma.district.findUnique({ where: { slug } });
    if (!district) return res.status(404).json({ ok: false, error: "District not found" });

    const updated = await prisma.district.update({
      where: { slug },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(location !== undefined && { location: location.trim() }),
        ...(blurb !== undefined && { blurb: blurb.trim() }),
      },
    });
    res.json({ ok: true, district: updated });
  } catch (err) {
    console.error("PATCH /api/districts/:slug error:", err);
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.delete("/api/districts/:slug", async (req, res) => {
  try {
    const { slug } = req.params;
    const district = await prisma.district.findUnique({ where: { slug } });
    if (!district) return res.status(404).json({ ok: false, error: "District not found" });
    await prisma.district.delete({ where: { slug } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

// Serve built React frontend in production
const DIST_DIR = join(__dirname, "..", "dist");
if (existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((_req, res) => {
    res.sendFile(join(DIST_DIR, "index.html"));
  });
}

// Global JSON error handler — ensures every unhandled error returns JSON
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(err.status ?? 500).json({ ok: false, error: String(err.message ?? err) });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API on ${PORT}, http://localhost:${PORT}/api/health`));