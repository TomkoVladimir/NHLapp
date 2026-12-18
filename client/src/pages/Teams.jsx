import React, {useEffect, useState} from 'react';
import Sidebar from "../components/Sidebar.jsx";
import {Navbar} from "../components/Navbar.jsx";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const Teams = () => {
    const [teams, setTeams] = useState([]);
    const [randomTeam, setRandomTeam] = useState(null);
    const [spinning, setSpinning] = useState(false);

    useEffect(() => {
        fetch(`${apiBaseUrl}/api/teams`)
            .then(res => res.json())
            .then(setTeams)
            .catch(err => console.error("Failed to fetch teams:", err));
    }, []);

    const generateRandomTeam = () => {
        if (!teams.length) return;

        setSpinning(true);
        let intervalCount = 0;
        const spinInterval = setInterval(() => {
            const random = teams[Math.floor(Math.random() * teams.length)];
            setRandomTeam(random);
            intervalCount++;
            if (intervalCount >= 20) { // ~2 seconds if interval is 100ms
                clearInterval(spinInterval);
                setSpinning(false);
            }
        }, 100);
    };

    return (
        <Sidebar>
            <Navbar>
                <div className="teams-bg">
                    <header className="page-header">
                        <h1 className="page-title">NHL Teams</h1>
                        <p className="page-subtitle">Team Standings 24/25</p>
                        <div className="d-flex flex-column flex-md-row align-items-center gap-3">
                            <button className="btn btn-primary rounded-5" onClick={generateRandomTeam} disabled={spinning || !teams.length}>
                                🎲 Generate Random Team
                            </button>
                            {randomTeam && (
                                <div className={`random-team glass${spinning ? " is-spinning" : ""}`} aria-live="polite">
                                    <img src={randomTeam.logo} alt=""/>
                                    <span className="fw-bold">{randomTeam.name}</span>
                                </div>
                            )}
                        </div>
                    </header>
                    <div className="page-body d-flex flex-column align-items-center">
                        {teams.length > 0 ? (
                            <div className="glass table-wrap" style={{maxWidth: '560px'}}>
                                <div className="table-scroll">
                                    <table className="table table-glass text-center align-middle">
                                        <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Logo</th>
                                            <th>Name</th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {teams.map(team => (
                                            <tr key={team.id}>
                                                <td className="text-muted-glass fw-bold">{team.id}</td>
                                                <td>
                                                    <img src={team.logo} alt="" style={{width: '44px', height: '44px', objectFit: 'contain'}} loading="lazy"/>
                                                </td>
                                                <td className="fw-semibold text-start">{team.name}</td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ) : (
                            <div className="loading-pill glass">
                                <span className="spinner-border spinner-border-sm"></span> Loading teams…
                            </div>
                        )}
                    </div>
                </div>
            </Navbar>
        </Sidebar>
    );
};

export default Teams;