import RequestRow from "./RequestRow.jsx";

export default function RequestTable({ requests, hasFilters, onDeleteClick }) {
  if (requests.length === 0) {
    return (
      <div className="empty-state" role="status">
        <p>
          {hasFilters
            ? "No matching requests found. Try adjusting your search or filters."
            : "No document requests recorded yet."}
        </p>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby="requests-table-caption"
      className="table-wrapper"
    >
      <table>
        <caption id="requests-table-caption" className="visually-hidden">
          Barangay document requests newest first
        </caption>
        <thead>
          <tr>
            <th scope="col">Resident</th>
            <th scope="col">Document Type</th>
            <th scope="col">Purpose</th>
            <th scope="col">Copies</th>
            <th scope="col">Fee Paid</th>
            <th scope="col">Status</th>
            <th scope="col">Date</th>
            <th scope="col">Official</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((req) => (
            <RequestRow
              key={req.id}
              request={req}
              onDeleteClick={onDeleteClick}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
