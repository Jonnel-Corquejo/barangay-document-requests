export const ALLOWED_STATUSES = [
  "pending",
  "processing",
  "ready",
  "released",
  "rejected",
];

export function todayInManila() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
  }).format(new Date());
}

function isPositiveIntString(value) {
  return /^[1-9]\d*$/.test(String(value ?? "").trim());
}

function isValidIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function validateRequestForm(values) {
  const fieldErrors = {};

  if (!isPositiveIntString(values.resident_id)) {
    fieldErrors.resident_id = "Resident is required";
  }

  if (!isPositiveIntString(values.document_type_id)) {
    fieldErrors.document_type_id = "Document type is required";
  }

  const processedRaw = String(values.processed_by ?? "").trim();
  if (processedRaw !== "" && !isPositiveIntString(processedRaw)) {
    fieldErrors.processed_by = "Assigned official must be a valid selection";
  }

  const purpose = String(values.purpose ?? "").trim();
  if (!purpose) {
    fieldErrors.purpose = "Purpose is required";
  } else if (purpose.length < 3 || purpose.length > 150) {
    fieldErrors.purpose = "Purpose must be between 3 and 150 characters";
  }

  const copiesRaw = String(values.copies ?? "").trim();
  const copiesNum = Number(copiesRaw);
  if (!isPositiveIntString(copiesRaw) || copiesNum < 1 || copiesNum > 10) {
    fieldErrors.copies = "Copies must be a whole number between 1 and 10";
  }

  const feeRaw = String(values.fee_paid ?? "").trim();
  if (feeRaw === "") {
    fieldErrors.fee_paid = "Fee paid is required";
  } else if (!/^\d+(\.\d{1,2})?$/.test(feeRaw)) {
    fieldErrors.fee_paid =
      "Fee paid must be a non-negative amount with at most 2 decimal places";
  } else {
    const feeNum = Number(feeRaw);
    if (!Number.isFinite(feeNum) || feeNum < 0 || feeNum > 5000) {
      fieldErrors.fee_paid = "Fee paid must be between 0 and 5000";
    }
  }

  const status = String(values.status ?? "").trim();
  if (!ALLOWED_STATUSES.includes(status)) {
    fieldErrors.status =
      "Status must be pending, processing, ready, released, or rejected";
  }

  const dateRequested = String(values.date_requested ?? "").trim();
  if (!dateRequested) {
    fieldErrors.date_requested = "Date requested is required";
  } else if (!isValidIsoDate(dateRequested)) {
    fieldErrors.date_requested = "Date requested must be a valid YYYY-MM-DD date";
  } else if (dateRequested > todayInManila()) {
    fieldErrors.date_requested = "Date requested cannot be in the future";
  }

  const remarks = String(values.remarks ?? "").trim();
  if (remarks.length > 500) {
    fieldErrors.remarks = "Remarks cannot exceed 500 characters";
  }

  return {
    fieldErrors,
    errors: Object.values(fieldErrors),
  };
}
