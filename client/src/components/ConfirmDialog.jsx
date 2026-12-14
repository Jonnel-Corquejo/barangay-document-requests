import { useEffect, useRef } from "react";

export default function ConfirmDialog({
  open,
  title,
  message,
  isDeleting,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleClose() {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    if (open) {
      onCancel();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-dialog-title"
      onCancel={(e) => {
        if (isDeleting) e.preventDefault();
      }}
      onClose={handleClose}
    >
      <h1 id="confirm-dialog-title" className="dialog-title">
        {title}
      </h1>
      <p>{message}</p>
      <div className="dialog-actions">
        <button
          type="button"
          className="btn"
          autoFocus
          disabled={isDeleting}
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger"
          disabled={isDeleting}
          onClick={onConfirm}
        >
          {isDeleting ? "Deleting..." : "Confirm Delete"}
        </button>
      </div>
    </dialog>
  );
}
