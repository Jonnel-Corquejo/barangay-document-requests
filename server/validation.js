export const ALLOWED_STATUSES = [
  "pending",
  "processing",
  "ready",
  "released",
  "rejected",
];

export function parsePositiveInt(value) {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^[1-9]\d*$/.test(trimmed)) {
      const parsed = Number(trimmed);
      return Number.isSafeInteger(parsed) ? parsed : null;
    }
  }
  return null;
}

export function todayInManila() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
  }).format(new Date());
}

export function isValidIsoDate(value) {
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

export function validateRequest(body) {
  const input = body && typeof body === "object" ? body : {};
  const errors = [];

  const residentId = parsePositiveInt(input.resident_id);
  if (!residentId) {
    errors.push("Resident is required");
  }

  const documentTypeId = parsePositiveInt(input.document_type_id);
  if (!documentTypeId) {
    errors.push("Document type is required");
  }

  let processedBy = null;
  if (
    input.processed_by !== undefined &&
    input.processed_by !== null &&
    String(input.processed_by).trim() !== ""
  ) {
    processedBy = parsePositiveInt(input.processed_by);
    if (!processedBy) {
      errors.push("Assigned official must be a valid selection");
    }
  }

  const purpose = typeof input.purpose === "string" ? input.purpose.trim() : "";
  if (!purpose) {
    errors.push("Purpose is required");
  } else if (purpose.length < 3 || purpose.length > 150) {
    errors.push("Purpose must be between 3 and 150 characters");
  }

  const copies = parsePositiveInt(input.copies);
  if (!copies || copies < 1 || copies > 10) {
    errors.push("Copies must be a whole number between 1 and 10");
  }

  let feePaid = null;
  const rawFee =
    input.fee_paid === undefined || input.fee_paid === null
      ? ""
      : String(input.fee_paid).trim();
  if (rawFee === "") {
    errors.push("Fee paid is required");
  } else if (!/^\d+(\.\d{1,2})?$/.test(rawFee)) {
    errors.push("Fee paid must be a non-negative amount with at most 2 decimal places");
  } else {
    feePaid = Number(rawFee);
    if (!Number.isFinite(feePaid) || feePaid < 0 || feePaid > 5000) {
      errors.push("Fee paid must be between 0 and 5000");
    }
  }

  const status = typeof input.status === "string" ? input.status.trim() : "";
  if (!ALLOWED_STATUSES.includes(status)) {
    errors.push("Status must be pending, processing, ready, released, or rejected");
  }

  const dateRequested =
    typeof input.date_requested === "string" ? input.date_requested.trim() : "";
  if (!dateRequested) {
    errors.push("Date requested is required");
  } else if (!isValidIsoDate(dateRequested)) {
    errors.push("Date requested must be a valid YYYY-MM-DD date");
  } else if (dateRequested > todayInManila()) {
    errors.push("Date requested cannot be in the future");
  }

  let remarks = null;
  if (input.remarks !== undefined && input.remarks !== null) {
    if (typeof input.remarks !== "string") {
      errors.push("Remarks must be plain text");
    } else {
      const trimmedRemarks = input.remarks.trim();
      if (trimmedRemarks.length > 500) {
        errors.push("Remarks cannot exceed 500 characters");
      }
      remarks = trimmedRemarks === "" ? null : trimmedRemarks;
    }
  }

  return {
    errors,
    data: {
      resident_id: residentId,
      document_type_id: documentTypeId,
      processed_by: processedBy,
      purpose,
      copies,
      fee_paid: feePaid,
      status,
      date_requested: dateRequested,
      remarks,
    },
  };
}
