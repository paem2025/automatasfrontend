import { ReactNode, useEffect, useId, useRef } from "react";

interface PropiedadesModalEmergente {
  open: boolean;
  title: string;
  subtitle?: string;
  size?: "md" | "lg" | "xl";
  onClose: () => void;
  children: ReactNode;
}

export default function ModalEmergente({
  open,
  title,
  subtitle,
  size = "lg",
  onClose,
  children
}: PropiedadesModalEmergente) {
  const modalRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";

    const focusFirstElement = () => {
      const focusable = obtenerElementosEnfocables(modalRef.current);
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        modalRef.current?.focus();
      }
    };
    focusFirstElement();

    const handleKeyDown = (event: KeyboardEvent) => {
      const modalesAbiertos = Array.from(
        document.querySelectorAll<HTMLElement>(".popup-modal")
      );
      const modalSuperior = modalesAbiertos[modalesAbiertos.length - 1];
      if (modalSuperior !== modalRef.current) {
        return;
      }

      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusable = obtenerElementosEnfocables(modalRef.current);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !modalRef.current?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (active === last || !modalRef.current?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div className="popup-backdrop" onClick={onClose} role="presentation">
      <section
        className={`popup-modal popup-${size}`}
        ref={modalRef}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="popup-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="popup-close" onClick={onClose}>
            Cerrar
          </button>
        </header>
        <div className="popup-body">{children}</div>
      </section>
    </div>
  );
}

function obtenerElementosEnfocables(root: HTMLElement | null): HTMLElement[] {
  if (!root) {
    return [];
  }

  const selector =
    "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])";

  return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter((element) => {
    const style = window.getComputedStyle(element);
    return !element.hasAttribute("disabled") && style.display !== "none" && style.visibility !== "hidden";
  });
}
