import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Options {
  open: boolean;
  onClose: () => void;
  /** Blocks Escape while an action is in flight. */
  pending?: boolean;
}

/** Focus trap, Escape dismissal, scroll lock and focus restoration for dialogs. */
export function useDialogFocus<T extends HTMLElement>({ open, onClose, pending = false }: Options): RefObject<T> {
  const dialogRef = useRef<T>(null);
  const latest = useRef({ onClose, pending });

  useEffect(() => {
    latest.current = { onClose, pending };
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    const opener = document.activeElement;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    const focusable = () =>
      Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));

    dialog.tabIndex = -1;
    (focusable()[0] ?? dialog).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!latest.current.pending) latest.current.onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const items = focusable();
      if (items.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const outside = !dialog.contains(active) || active === dialog;
      if (event.shiftKey ? outside || active === first : outside || active === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      root.style.overflow = previousOverflow;
      dialog.removeAttribute("tabindex");
      // The opener may be gone by now (e.g. "Challenge outcome" after a successful challenge).
      const target = opener?.isConnected ? opener : document.getElementById("main-content");
      if (target instanceof HTMLElement) target.focus();
    };
  }, [open]);

  return dialogRef;
}
