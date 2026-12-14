import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { deleteRequest, getDocumentTypes, getRequests } from "./api.js";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import RequestDetail from "./components/RequestDetail.jsx";
import RequestForm from "./components/RequestForm.jsx";
import RequestTable from "./components/RequestTable.jsx";
import SearchBar from "./components/SearchBar.jsx";

function RequestListPage() {
  const location = useLocation();

  const [requests, setRequests] = useState([]);
  const [documentTypes, setDocumentTypes] = useState([]);
  const [filters, setFilters] = useState({
    q: "",
    status: "",
    document_type_id: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [targetDelete, setTargetDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice);
      window.history.replaceState({}, "");
    }
  }, [location.state]);

  useEffect(() => {
    getDocumentTypes()
      .then(setDocumentTypes)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      getRequests(filters)
        .then((rows) => {
          if (active) setRequests(rows);
        })
        .catch((err) => {
          if (active) setError(err.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters]);

  async function handleConfirmDelete() {
    if (!targetDelete) return;
    setIsDeleting(true);
    setError("");
    try {
      await deleteRequest(targetDelete.id);
      setRequests((prev) => prev.filter((item) => item.id !== targetDelete.id));
      setNotice(
        `Deleted request #${targetDelete.id} for ${targetDelete.resident_name}.`
      );
      setTargetDelete(null);
    } catch (err) {
      setError(err.message);
      setTargetDelete(null);
    } finally {
      setIsDeleting(false);
    }
  }

  const hasFilters = Boolean(
    filters.q || filters.status || filters.document_type_id
  );

  return (
    <section aria-labelledby="list-heading">
      <div className="toolbar">
        <h1 id="list-heading">Document Requests</h1>
        <Link className="btn btn-primary" to="/requests/new">
          + New Request
        </Link>
      </div>

      {notice && (
        <div className="alert alert-success" role="status" aria-live="polite">
          <span>{notice}</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setNotice("")}
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setFilters({ ...filters })}
          >
            Retry
          </button>
        </div>
      )}

      <SearchBar
        filters={filters}
        documentTypes={documentTypes}
        onChange={setFilters}
        onClear={() => setFilters({ q: "", status: "", document_type_id: "" })}
      />

      {loading ? (
        <div className="card" role="status">
          Loading document requests...
        </div>
      ) : (
        <RequestTable
          requests={requests}
          hasFilters={hasFilters}
          onDeleteClick={setTargetDelete}
        />
      )}

      <ConfirmDialog
        open={Boolean(targetDelete)}
        title="Delete document request?"
        message={
          targetDelete
            ? `This will permanently remove request #${targetDelete.id} (${targetDelete.document_type_name}) for ${targetDelete.resident_name}.`
            : ""
        }
        isDeleting={isDeleting}
        onCancel={() => setTargetDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}

function NotFoundPage() {
  return (
    <div className="card" role="status">
      <h1>Page Not Found</h1>
      <p>The page you requested does not exist.</p>
      <Link className="btn btn-primary" to="/">
        Back to Requests
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <header className="site-header">
        <div className="header-inner">
          <div>
            <Link className="brand" to="/">
              Barangay Document Requests
            </Link>
            <p className="brand-sub">Brgy. Mabalodbalod, Tigaon, Camarines Sur</p>
          </div>
          <nav aria-label="Main navigation">
            <Link className="btn btn-sm" to="/">
              All Requests
            </Link>
          </nav>
        </div>
      </header>

      <main className="main-container">
        <Routes>
          <Route path="/" element={<RequestListPage />} />
          <Route path="/requests/new" element={<RequestForm mode="create" />} />
          <Route path="/requests/:id" element={<RequestDetail />} />
          <Route
            path="/requests/:id/edit"
            element={<RequestForm mode="edit" />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
