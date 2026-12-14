import express from "express";
import cors from "cors";
import { pool } from "./db.js";
import {
  ALLOWED_STATUSES,
  parsePositiveInt,
  validateRequest,
} from "./validation.js";

const REQUEST_COLUMNS = `
  dr.id,
  dr.resident_id,
  r.full_name AS resident_name,
  p.purok_name,
  dr.document_type_id,
  dt.type_name AS document_type_name,
  dt.standard_fee,
  dr.processed_by,
  bo.full_name AS official_name,
  bo.position AS official_position,
  dr.purpose,
  dr.copies,
  dr.fee_paid,
  dr.status,
  TO_CHAR(dr.date_requested, 'YYYY-MM-DD') AS date_requested,
  dr.remarks,
  dr.created_at,
  dr.updated_at
`;

async function fetchRequestById(id, includeDetails = false) {
  const extraColumns = includeDetails
    ? `,
       r.contact_number AS resident_contact,
       r.house_address AS resident_address,
       dt.validity_days,
       dt.requires_blotter_check`
    : "";

  const { rows } = await pool.query(
    `SELECT ${REQUEST_COLUMNS}${extraColumns}
     FROM document_requests dr
     JOIN residents r ON r.id = dr.resident_id
     JOIN puroks p ON p.id = r.purok_id
     JOIN document_types dt ON dt.id = dr.document_type_id
     LEFT JOIN barangay_officials bo ON bo.id = dr.processed_by
     WHERE dr.id = $1`,
    [id]
  );
  return rows[0] || null;
}

function mapForeignKeyError(err) {
  if (err?.code !== "23503") return null;
  const detail = String(err.detail || err.constraint || "");
  if (detail.includes("resident_id")) return ["Selected resident does not exist"];
  if (detail.includes("document_type_id")) return ["Selected document type does not exist"];
  if (detail.includes("processed_by")) return ["Selected barangay official does not exist"];
  return ["Referenced record does not exist"];
}

const app = express();

app.use(express.json({ limit: "64kb" }));
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/residents", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.id, r.full_name, p.purok_name, r.contact_number
       FROM residents r
       JOIN puroks p ON p.id = r.purok_id
       WHERE r.is_active = TRUE
       ORDER BY r.full_name ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error("GET /api/residents failed:", err);
    res.status(500).json({ error: "Could not load residents" });
  }
});

app.get("/api/document-types", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, type_name, standard_fee, validity_days, requires_blotter_check
       FROM document_types
       ORDER BY type_name ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error("GET /api/document-types failed:", err);
    res.status(500).json({ error: "Could not load document types" });
  }
});

app.get("/api/officials", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, full_name, position
       FROM barangay_officials
       WHERE is_active = TRUE
       ORDER BY full_name ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error("GET /api/officials failed:", err);
    res.status(500).json({ error: "Could not load barangay officials" });
  }
});

app.get("/api/document-requests", async (req, res) => {
  const rawQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const rawStatus =
    typeof req.query.status === "string" ? req.query.status.trim() : "";
  const rawTypeId =
    typeof req.query.document_type_id === "string"
      ? req.query.document_type_id.trim()
      : "";

  if (rawStatus !== "" && !ALLOWED_STATUSES.includes(rawStatus)) {
    return res.status(400).json({
      error: "Invalid status filter",
      errors: ["Status filter is invalid"],
    });
  }

  let documentTypeId = null;
  if (rawTypeId !== "") {
    documentTypeId = parsePositiveInt(rawTypeId);
    if (!documentTypeId) {
      return res.status(400).json({
        error: "Invalid document type filter",
        errors: ["Document type filter must be a positive whole number"],
      });
    }
  }

  const searchPattern = rawQuery ? `%${rawQuery}%` : null;
  const statusFilter = rawStatus || null;

  try {
    const { rows } = await pool.query(
      `SELECT ${REQUEST_COLUMNS}
       FROM document_requests dr
       JOIN residents r ON r.id = dr.resident_id
       JOIN puroks p ON p.id = r.purok_id
       JOIN document_types dt ON dt.id = dr.document_type_id
       LEFT JOIN barangay_officials bo ON bo.id = dr.processed_by
       WHERE ($1::text IS NULL OR r.full_name ILIKE $1 OR dt.type_name ILIKE $1 OR dr.purpose ILIKE $1 OR COALESCE(dr.remarks, '') ILIKE $1)
         AND ($2::text IS NULL OR dr.status = $2)
         AND ($3::int IS NULL OR dr.document_type_id = $3)
       ORDER BY dr.date_requested DESC, dr.id DESC`,
      [searchPattern, statusFilter, documentTypeId]
    );
    res.json(rows);
  } catch (err) {
    console.error("GET /api/document-requests failed:", err);
    res.status(500).json({ error: "Could not load document requests" });
  }
});

app.get("/api/document-requests/:id", async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "Invalid document request ID" });
  }

  try {
    const record = await fetchRequestById(id, true);
    if (!record) {
      return res.status(404).json({ error: "Document request not found" });
    }
    res.json(record);
  } catch (err) {
    console.error("GET /api/document-requests/:id failed:", err);
    res.status(500).json({ error: "Could not load document request" });
  }
});

app.post("/api/document-requests", async (req, res) => {
  const { errors, data } = validateRequest(req.body);
  if (errors.length > 0) {
    return res.status(400).json({
      error: "Please fix the highlighted fields",
      errors,
    });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO document_requests
         (resident_id, document_type_id, processed_by, purpose, copies, fee_paid, status, date_requested, remarks)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [
        data.resident_id,
        data.document_type_id,
        data.processed_by,
        data.purpose,
        data.copies,
        data.fee_paid,
        data.status,
        data.date_requested,
        data.remarks,
      ]
    );
    const created = await fetchRequestById(rows[0].id);
    res.status(201).json(created);
  } catch (err) {
    const fkErrors = mapForeignKeyError(err);
    if (fkErrors) {
      return res.status(400).json({
        error: "Please fix the highlighted fields",
        errors: fkErrors,
      });
    }
    console.error("POST /api/document-requests failed:", err);
    res.status(500).json({ error: "Could not save the document request" });
  }
});

app.put("/api/document-requests/:id", async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "Invalid document request ID" });
  }

  const { errors, data } = validateRequest(req.body);
  if (errors.length > 0) {
    return res.status(400).json({
      error: "Please fix the highlighted fields",
      errors,
    });
  }

  try {
    const result = await pool.query(
      `UPDATE document_requests
       SET resident_id = $1,
           document_type_id = $2,
           processed_by = $3,
           purpose = $4,
           copies = $5,
           fee_paid = $6,
           status = $7,
           date_requested = $8,
           remarks = $9,
           updated_at = NOW()
       WHERE id = $10`,
      [
        data.resident_id,
        data.document_type_id,
        data.processed_by,
        data.purpose,
        data.copies,
        data.fee_paid,
        data.status,
        data.date_requested,
        data.remarks,
        id,
      ]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Document request not found" });
    }
    const updated = await fetchRequestById(id);
    res.json(updated);
  } catch (err) {
    const fkErrors = mapForeignKeyError(err);
    if (fkErrors) {
      return res.status(400).json({
        error: "Please fix the highlighted fields",
        errors: fkErrors,
      });
    }
    console.error("PUT /api/document-requests/:id failed:", err);
    res.status(500).json({ error: "Could not update the document request" });
  }
});

app.delete("/api/document-requests/:id", async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: "Invalid document request ID" });
  }

  try {
    const result = await pool.query(
      `DELETE FROM document_requests WHERE id = $1`,
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Document request not found" });
    }
    res.status(204).send();
  } catch (err) {
    console.error("DELETE /api/document-requests/:id failed:", err);
    res.status(500).json({ error: "Could not delete the document request" });
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON request body" });
  }
  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "Internal server error" });
});

if (!process.env.VERCEL && process.env.NODE_ENV !== "test") {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`API running at http://localhost:${PORT}`);
  });
}

export default app;
