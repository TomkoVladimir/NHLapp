import {createPortal} from "react-dom";

// Rendered into <body> so the overlay is never clipped by a parent (e.g. a blurred glass panel or table cell)
export const Modal = ({children, width = 420, top = false}) => createPortal(
    <div className={`modal-overlay${top ? " modal-overlay--top" : ""}`}>
        <div className="glass-modal" style={{maxWidth: width}} role="dialog" aria-modal="true">
            {children}
        </div>
    </div>,
    document.body
);
