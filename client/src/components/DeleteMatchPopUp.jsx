import React, {useState} from "react";
import ValidationPopup from "./ValidationPopUp.jsx";
import {Modal} from "./Modal.jsx";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

export const DeleteMatchPopUp = ({matchId, onClose, setReload}) => {
    const [showValidationPopUp, setShowValidationPopup] = useState(false);
    const [validationError, setValidationError] = useState("");

    const handleDelete = (e) => {
        e.preventDefault();

        setShowValidationPopup(true);
    };

    const handleCodeConfirm = async (validationCode) => {
        try {
            const response = await fetch(`${apiBaseUrl}/api/matches/${matchId}`, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({validationCode})
            });

            if (response.status === 204) {
                alert("Match deleted.");
                setReload(prev => !prev); // trigger refetch
                onClose(false);           // close popup
            } else {
                const data = await response.json();
                setValidationError(data.error || "Failed to delete match.");
            }
        } catch (err) {
            console.error(err);
            setValidationError("Error deleting match.");
        }
    };

    const handleCodeCancel = () => {
        setShowValidationPopup(false);
    };

    return (
        <>
            <Modal width={340}>
                <h4 className="modal-title mb-2">Delete match?</h4>
                <p className="text-center text-muted-glass mb-4">Player stats will be updated. This cannot be undone.</p>
                <div className="d-flex justify-content-between gap-2">
                    <button className="btn btn-secondary rounded-5" onClick={() => onClose(false)}>Cancel</button>
                    <button className="btn btn-danger rounded-5" onClick={handleDelete}>Delete</button>
                </div>
                {showValidationPopUp && (
                    <ValidationPopup onConfirm={handleCodeConfirm} onCancel={handleCodeCancel} error={validationError}/>
                )}
            </Modal>
        </>
    )
}
