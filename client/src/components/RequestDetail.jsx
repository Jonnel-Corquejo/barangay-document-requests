import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { deleteRequest, getRequest } from "../api.js";
import ConfirmDialog from "./ConfirmDialog.jsx";

export default function RequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setError("");

    getRequest(id)
      .then((data) => {
        if (active) setRecord(data);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 404 || err.status === 400) {
          setNotFound(true);
        } else {
          setError(err.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleConfirmDelete() {
    setIsDeleting(true);
    try {
      await deleteRequest(record.id);
      navigate("/", {
        state: { notice: `Deleted request #${record.id} for ${record.resident_name}.` },
      });
    } catch (err) {
      setError(err.message);
      setConfirmOpen(false);
    } finally {
      setIsDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="card" role="status">
        Loading document request details...
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="card" role="status">
        <h1>Request Not Found</h1>
        <p>No document request exists with ID #{id}.</p>
        <Link className="btn btn-primary" to="/">
          Back to Requests
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
        <Link className="btn" to="/">
          Back to Requests
        </Link>
      </div>
    );
  }

  return (
    <section aria-labelledby="detail-heading">
      <div className="toolbar">
        <h1 id="detail-heading">Request #{record.id}</h1>
        <div className="actions-cell">
          <Link className="btn" to="/">
            Back to List
          </Link>
          <Link className="btn btn-primary" to={`/requests/${record.id}/edit`}>
            Edit Request
          </Link>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmOpen(true)}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="card">
        <dl className="detail-grid">
          <div className="detail-item">
            <dt>Resident</dt>
            <dd>{record.resident_name}</dd>
          </div>
          <div className="detail-item">
            <dt>Purok</dt>
            <dd>{record.purok_name}</dd>
          </div>
          <div className="detail-item">
            <dt>Contact Number</dt>
            <dd>{record.resident_contact}</dd>
          </div>
          <div className="detail-item">
            <dt>House Address</dt>
            <dd>{record.resident_address}</dd>
          </div>
          <div className="detail-item">
            <dt>Document Type</dt>
            <dd>{record.document_type_name}</dd>
          </div>
          <div className="detail-item">
            <dt>Status</dt>
            <dd>
              <span className={`status-badge status-${record.status}`}>
                {record.status}
              </span>
            </dd>
          </div>
          <div className="detail-item">
            <dt>Purpose</dt>
            <dd>{record.purpose}</dd>
          </div>
          <div className="detail-item">
            <dt>Copies</dt>
            <dd>{record.copies}</dd>
          </div>
          <div className="detail-item">
            <dt>Fee Paid (Standard Fee)</dt>
            <dd>
              PHP {Number(record.fee_paid).toFixed(2)} (Standard: PHP{" "}
              {Number(record.standard_fee).toFixed(2)})
            </dd>
          </div>
          <div className="detail-item">
            <dt>Date Requested</dt>
            <dd>{record.date_requested}</dd>
          </div>
          <div className="detail-item">
            <dt>Assigned Official</dt>
            <dd>
              {record.official_name
                ? `${record.official_name} (${record.official_position})`
                : "Unassigned"}
            </dd>
          </div>
          <div className="detail-item">
            <dt>Document Policy</dt>
            <dd>
              Valid {record.validity_days} days •{" "}
              {record.requires_blotter_check
                ? "Blotter check required"
                : "No blotter check required"}
            </dd>
          </div>
          <div className="detail-item">
            <dt>Remarks</dt>
            <dd>{record.remarks || "None"}</dd>
          </div>
          <div className="detail-item">
            <dt>Last Updated</dt>
            <dd>{new Date(record.updated_at).toLocaleString()}</dd>
          </div>
        </dl>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete document request?"
        message={`This will permanently remove request #${record.id} for ${record.resident_name}.`}
        isDeleting={isDeleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
