import { Link } from "react-router-dom";

export default function RequestRow({ request, onDeleteClick }) {
  return (
    <tr>
      <th scope="row" data-label="Resident">
        {request.resident_name}
      </th>
      <td data-label="Document Type">{request.document_type_name}</td>
      <td data-label="Purpose">{request.purpose}</td>
      <td data-label="Copies">{request.copies}</td>
      <td data-label="Fee Paid">PHP {Number(request.fee_paid).toFixed(2)}</td>
      <td data-label="Status">
        <span className={`status-badge status-${request.status}`}>
          {request.status}
        </span>
      </td>
      <td data-label="Date Requested">{request.date_requested}</td>
      <td data-label="Official">{request.official_name || "Unassigned"}</td>
      <td className="actions-cell" data-label="Actions">
        <Link className="btn btn-sm" to={`/requests/${request.id}`}>
          View
        </Link>
        <Link className="btn btn-sm" to={`/requests/${request.id}/edit`}>
          Edit
        </Link>
        <button
          type="button"
          className="btn btn-sm btn-danger"
          onClick={() => onDeleteClick(request)}
        >
          Delete
        </button>
      </td>
    </tr>
  );
}
