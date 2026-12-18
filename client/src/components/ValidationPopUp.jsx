import React, { useState } from "react";
import {Modal} from "./Modal.jsx";

const ValidationPopup = ({ onConfirm, onCancel, error }) => {
    const [code, setCode] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();
        onConfirm(code);
    };

    return (
        <Modal width={380} top>
            <div className="text-center mb-2">
                <i className="bi bi-shield-lock fs-1" style={{color: 'var(--accent)'}}></i>
            </div>
            <h4 className="modal-title">Enter Code</h4>
            <form onSubmit={handleSubmit}>
                <input
                    type="password"
                    className="form-control mb-3 rounded-5 text-center"
                    placeholder="Validation Code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    autoFocus
                    required
                />
                {error && <div className="rounded-5 alert alert-danger py-2 text-center">{error}</div>}
                <div className="d-flex justify-content-between gap-2">
                    <button type="button" className="btn btn-secondary rounded-5" onClick={onCancel}>Cancel</button>
                    <button type="submit" className="btn btn-primary rounded-5">Confirm</button>
                </div>
            </form>
        </Modal>
    );
};

export default ValidationPopup;
