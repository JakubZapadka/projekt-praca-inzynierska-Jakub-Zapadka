import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

export default function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      className="modal"
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="modal-body">
        <div className="modal-actions">
          <button type="button" className="circle close" onClick={close} aria-label="Zamknij">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
