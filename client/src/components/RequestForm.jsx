import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createRequest,
  getDocumentTypes,
  getOfficials,
  getRequest,
  getResidents,
  updateRequest,
} from "../api.js";
import {
  ALLOWED_STATUSES,
  todayInManila,
  validateRequestForm,
} from "../validation.js";

function getInitialForm() {
  return {
    resident_id: "",
    document_type_id: "",
    processed_by: "",
    purpose: "",
    copies: "1",
    fee_paid: "0.00",
    status: "pending",
    date_requested: todayInManila(),
    remarks: "",
  };
}

const FIELD_ORDER = [
  "resident_id",
  "document_type_id",
  "processed_by",
  "status",
  "purpose",
  "copies",
  "fee_paid",
  "date_requested",
  "remarks",
];

export default function RequestForm({ mode }) {
  const isEdit = mode === "edit";
  const { id } = useParams();
  const navigate = useNavigate();
  const formRef = useRef(null);

  const [values, setValues] = useState(getInitialForm);
  const [residents, setResidents] = useState([]);
  const [documentTypes, setDocumentTypes] = useState([]);
  const [officials, setOfficials] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverErrors, setServerErrors] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    setNotFound(false);

    const requests = [getResidents(), getDocumentTypes(), getOfficials()];
    if (isEdit) {
      requests.push(getRequest(id));
    }

    Promise.all(requests)
      .then(([resList, typeList, officialList, existing]) => {
        if (!active) return;
        setResidents(resList);
        setDocumentTypes(typeList);
        setOfficials(officialList);

        if (isEdit && existing) {
          setValues({
            resident_id: String(existing.resident_id),
            document_type_id: String(existing.document_type_id),
            processed_by: existing.processed_by
              ? String(existing.processed_by)
              : "",
            purpose: existing.purpose || "",
            copies: String(existing.copies),
            fee_paid: String(Number(existing.fee_paid).toFixed(2)),
            status: existing.status,
            date_requested: existing.date_requested,
            remarks: existing.remarks || "",
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        if (isEdit && (err.status === 404 || err.status === 400)) {
          setNotFound(true);
        } else {
          setLoadError(err.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const selectedDocType = documentTypes.find(
    (dt) => String(dt.id) === values.document_type_id
  );

  function handleChange(field, nextValue) {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  }

  function handleBlur(field) {
    const { fieldErrors: next } = validateRequestForm(values);
    setFieldErrors((prev) => {
      const copy = { ...prev };
      if (next[field]) {
        copy[field] = next[field];
      } else {
        delete copy[field];
      }
      return copy;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerErrors([]);

    const { fieldErrors: nextErrors } = validateRequestForm(values);
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      const firstInvalid = FIELD_ORDER.find((name) => nextErrors[name]);
      if (firstInvalid && formRef.current) {
        formRef.current.querySelector(`[name="${firstInvalid}"]`)?.focus();
      }
      return;
    }

    const payload = {
      resident_id: Number(values.resident_id),
      document_type_id: Number(values.document_type_id),
      processed_by: values.processed_by ? Number(values.processed_by) : null,
      purpose: values.purpose.trim(),
      copies: Number(values.copies),
      fee_paid: Number(values.fee_paid),
      status: values.status,
      date_requested: values.date_requested,
      remarks: values.remarks.trim() || null,
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        const updated = await updateRequest(id, payload);
        navigate("/", {
          state: {
            notice: `Updated request #${updated.id} for ${updated.resident_name}.`,
          },
        });
      } else {
        const created = await createRequest(payload);
        navigate("/", {
          state: {
            notice: `Added request #${created.id} for ${created.resident_name}.`,
          },
        });
      }
    } catch (err) {
      setServerErrors(
        err.errors && err.errors.length > 0 ? err.errors : [err.message]
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="card" role="status">
        Loading form...
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="card" role="status">
        <h1>Request Not Found</h1>
        <p>Cannot edit request #{id} because it does not exist.</p>
        <Link className="btn btn-primary" to="/">
          Back to Requests
        </Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="card">
        <div className="alert alert-error" role="alert">
          <span>{loadError}</span>
        </div>
        <Link className="btn" to="/">
          Back to Requests
        </Link>
      </div>
    );
  }

  return (
    <section aria-labelledby="form-heading">
      <div className="toolbar">
        <h1 id="form-heading">
          {isEdit ? `Edit Document Request #${id}` : "New Document Request"}
        </h1>
        <Link className="btn" to="/">
          Cancel
        </Link>
      </div>

      {serverErrors.length > 0 && (
        <div className="alert alert-error" role="alert">
          <div>
            <strong>Please fix the highlighted fields:</strong>
            <ul>
              {serverErrors.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="card form-card">
        <form
          ref={formRef}
          noValidate
          onSubmit={handleSubmit}
          aria-labelledby="form-heading"
        >
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="resident_id">
                Resident <span className="req-star" aria-hidden="true">*</span>
              </label>
              <select
                id="resident_id"
                name="resident_id"
                value={values.resident_id}
                onChange={(e) => handleChange("resident_id", e.target.value)}
                onBlur={() => handleBlur("resident_id")}
                aria-invalid={Boolean(fieldErrors.resident_id)}
                aria-describedby={
                  fieldErrors.resident_id ? "err-resident_id" : undefined
                }
                required
              >
                <option value="">Select a resident...</option>
                {residents.map((r) => (
                  <option key={r.id} value={String(r.id)}>
                    {r.full_name} ({r.purok_name})
                  </option>
                ))}
              </select>
              {fieldErrors.resident_id && (
                <span id="err-resident_id" className="field-error">
                  {fieldErrors.resident_id}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="document_type_id">
                Document Type{" "}
                <span className="req-star" aria-hidden="true">*</span>
              </label>
              <select
                id="document_type_id"
                name="document_type_id"
                value={values.document_type_id}
                onChange={(e) =>
                  handleChange("document_type_id", e.target.value)
                }
                onBlur={() => handleBlur("document_type_id")}
                aria-invalid={Boolean(fieldErrors.document_type_id)}
                aria-describedby={
                  fieldErrors.document_type_id
                    ? "err-document_type_id"
                    : undefined
                }
                required
              >
                <option value="">Select document type...</option>
                {documentTypes.map((dt) => (
                  <option key={dt.id} value={String(dt.id)}>
                    {dt.type_name}
                  </option>
                ))}
              </select>
              {fieldErrors.document_type_id && (
                <span id="err-document_type_id" className="field-error">
                  {fieldErrors.document_type_id}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="processed_by">Assigned Official</label>
              <select
                id="processed_by"
                name="processed_by"
                value={values.processed_by}
                onChange={(e) => handleChange("processed_by", e.target.value)}
                onBlur={() => handleBlur("processed_by")}
                aria-invalid={Boolean(fieldErrors.processed_by)}
                aria-describedby={
                  fieldErrors.processed_by ? "err-processed_by" : undefined
                }
              >
                <option value="">Unassigned (front desk queue)</option>
                {officials.map((o) => (
                  <option key={o.id} value={String(o.id)}>
                    {o.full_name} ({o.position})
                  </option>
                ))}
              </select>
              {fieldErrors.processed_by && (
                <span id="err-processed_by" className="field-error">
                  {fieldErrors.processed_by}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="status">
                Status <span className="req-star" aria-hidden="true">*</span>
              </label>
              <select
                id="status"
                name="status"
                value={values.status}
                onChange={(e) => handleChange("status", e.target.value)}
                onBlur={() => handleBlur("status")}
                aria-invalid={Boolean(fieldErrors.status)}
                aria-describedby={fieldErrors.status ? "err-status" : undefined}
                required
              >
                {ALLOWED_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
              {fieldErrors.status && (
                <span id="err-status" className="field-error">
                  {fieldErrors.status}
                </span>
              )}
            </div>

            <div className="form-field full-span">
              <label htmlFor="purpose">
                Purpose <span className="req-star" aria-hidden="true">*</span>
              </label>
              <input
                id="purpose"
                name="purpose"
                type="text"
                maxLength={150}
                value={values.purpose}
                onChange={(e) => handleChange("purpose", e.target.value)}
                onBlur={() => handleBlur("purpose")}
                aria-invalid={Boolean(fieldErrors.purpose)}
                aria-describedby={
                  fieldErrors.purpose ? "err-purpose" : "hint-purpose"
                }
                required
              />
              <span id="hint-purpose" className="field-hint">
                3–150 characters (e.g. Local employment requirement)
              </span>
              {fieldErrors.purpose && (
                <span id="err-purpose" className="field-error">
                  {fieldErrors.purpose}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="copies">
                Copies <span className="req-star" aria-hidden="true">*</span>
              </label>
              <input
                id="copies"
                name="copies"
                type="number"
                min={1}
                max={10}
                step={1}
                value={values.copies}
                onChange={(e) => handleChange("copies", e.target.value)}
                onBlur={() => handleBlur("copies")}
                aria-invalid={Boolean(fieldErrors.copies)}
                aria-describedby={fieldErrors.copies ? "err-copies" : undefined}
                required
              />
              {fieldErrors.copies && (
                <span id="err-copies" className="field-error">
                  {fieldErrors.copies}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="fee_paid">
                Fee Paid (PHP){" "}
                <span className="req-star" aria-hidden="true">*</span>
              </label>
              <input
                id="fee_paid"
                name="fee_paid"
                type="number"
                min={0}
                max={5000}
                step="0.01"
                value={values.fee_paid}
                onChange={(e) => handleChange("fee_paid", e.target.value)}
                onBlur={() => handleBlur("fee_paid")}
                aria-invalid={Boolean(fieldErrors.fee_paid)}
                aria-describedby={
                  fieldErrors.fee_paid ? "err-fee_paid" : "hint-fee_paid"
                }
                required
              />
              <span id="hint-fee_paid" className="field-hint">
                {selectedDocType
                  ? `Standard fee: PHP ${Number(
                      selectedDocType.standard_fee
                    ).toFixed(2)} per copy (0.00 if waived)`
                  : "0.00 to 5000.00"}
              </span>
              {fieldErrors.fee_paid && (
                <span id="err-fee_paid" className="field-error">
                  {fieldErrors.fee_paid}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="date_requested">
                Date Requested{" "}
                <span className="req-star" aria-hidden="true">*</span>
              </label>
              <input
                id="date_requested"
                name="date_requested"
                type="date"
                max={todayInManila()}
                value={values.date_requested}
                onChange={(e) => handleChange("date_requested", e.target.value)}
                onBlur={() => handleBlur("date_requested")}
                aria-invalid={Boolean(fieldErrors.date_requested)}
                aria-describedby={
                  fieldErrors.date_requested ? "err-date_requested" : undefined
                }
                required
              />
              {fieldErrors.date_requested && (
                <span id="err-date_requested" className="field-error">
                  {fieldErrors.date_requested}
                </span>
              )}
            </div>

            <div className="form-field full-span">
              <label htmlFor="remarks">Remarks</label>
              <textarea
                id="remarks"
                name="remarks"
                maxLength={500}
                value={values.remarks}
                onChange={(e) => handleChange("remarks", e.target.value)}
                onBlur={() => handleBlur("remarks")}
                aria-invalid={Boolean(fieldErrors.remarks)}
                aria-describedby={
                  fieldErrors.remarks ? "err-remarks" : "hint-remarks"
                }
              />
              <span id="hint-remarks" className="field-hint">
                Optional clerk notes (max 500 characters)
              </span>
              {fieldErrors.remarks && (
                <span id="err-remarks" className="field-error">
                  {fieldErrors.remarks}
                </span>
              )}
            </div>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? "Saving..."
                : isEdit
                ? "Save Changes"
                : "Submit Request"}
            </button>
            <Link className="btn" to="/">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </section>
  );
}
