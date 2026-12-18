import React, {useState} from 'react'
import Sidebar from "../components/Sidebar.jsx";
import {Navbar} from "../components/Navbar.jsx";
import ValidationPopup from "../components/ValidationPopUp.jsx";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const AddPlayer = () => {
    const [confirmation, setConfirmation] = useState(false);
    const [showValidationPopUp, setShowValidationPopup] = useState(false);
    const [validationError, setValidationError] = useState("");
    const [error, setError] = useState(null);
    const [player, setPlayer] = useState({
        firstName: '',
        lastName: '',
        nickName: ''
    });

    const handleCodeConfirm = (code) => {
        fetch(`${apiBaseUrl}/api/players`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({...player, validationCode: code})
        })
            .then(async res => {
                if (res.ok) {
                    setPlayer({firstName: '', lastName: '', nickName: ''});
                    setShowValidationPopup(false);
                    setConfirmation(true);
                    setTimeout(() => setConfirmation(false), 3000);
                } else {
                    // Try to parse JSON error message from backend
                    const errorData = await res.json();
                    setValidationError(errorData.error || "Failed to add player.");
                }
            })
            .catch(err => {
                console.error("Error:", err);
            });
    };

    const handleChange = (e) => {
        const {id, value} = e.target;
        setPlayer(prev => ({...prev, [id]: value}));
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (player.nickName.length > 15) {
            setError("Nickname cannot be longer than 15 characters.");
            return;
        }
        setShowValidationPopup(true); // Open validation code input
    };

    const handleCodeCancel = () => {
        setShowValidationPopup(false);
    };

    return (
        <Sidebar>
            <Navbar>
                <div className="add-player-bg">
                    <header className="page-header">
                        <h1 className="page-title">Add New Player</h1>
                        <p className="page-subtitle">Join the league and start tracking your games.</p>
                    </header>
                    <div className="page-body">
                        <form className="glass form-card" onSubmit={handleSubmit}>
                            <div className="mb-3">
                                <label htmlFor="firstName" className="form-label">First Name*</label>
                                <input
                                    type="text"
                                    maxLength={20}
                                    className="form-control rounded-5"
                                    id="firstName"
                                    value={player.firstName}
                                    onChange={handleChange}
                                    required
                                    placeholder="Enter first name"/>
                            </div>
                            <div className="mb-3">
                                <label htmlFor="lastName" className="form-label">Last Name*</label>
                                <input
                                    type="text"
                                    maxLength={20}
                                    className="form-control rounded-5"
                                    id="lastName"
                                    value={player.lastName}
                                    onChange={handleChange}
                                    required
                                    placeholder="Enter last name"/>
                            </div>
                            <div className="mb-4">
                                <label htmlFor="nickName" className="form-label">Nickname*</label>
                                <input
                                    type="text"
                                    maxLength={12}
                                    className="form-control rounded-5"
                                    id="nickName"
                                    value={player.nickName}
                                    onChange={handleChange}
                                    required
                                    placeholder="Enter player nickname"/>
                            </div>
                            {error && <div className="rounded-5 alert alert-danger py-2 text-center">{error}</div>}
                            {confirmation ?
                                <p className="success-note mb-0"><i className="bi bi-check-circle me-1"></i>Player added successfully!</p>
                                :
                                <button type="submit" className="btn btn-primary rounded-5 w-100">
                                    <i className="bi bi-person-plus me-1"></i> Add Player
                                </button>
                            }
                        </form>
                        {showValidationPopUp && (
                            <ValidationPopup onConfirm={handleCodeConfirm} onCancel={handleCodeCancel} error={validationError}/>
                        )}
                    </div>
                </div>
            </Navbar>
        </Sidebar>
    )
}

export default AddPlayer