import React, {useEffect, useState} from 'react';
import {useNavigate} from "react-router-dom";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

// Newest play-offs may still be in progress, so look a few back for the latest finished one
const PLAYOFF_LOOKBACK = 10;

const LastChampion = ({className = ""}) => {
    const [champion, setChampion] = useState(undefined);
    const navigate = useNavigate();

    useEffect(() => {
        fetch(`${apiBaseUrl}/api/playoffs?limit=${PLAYOFF_LOOKBACK}&offset=0`)
            .then(res => {
                if (!res.ok) throw new Error("Failed to fetch playoffs");
                return res.json();
            })
            .then(playoffs => setChampion(playoffs.find(playoff => playoff.finalsCompleted && playoff.winner) ?? null))
            .catch(error => {
                console.error("Error fetching last champion:", error);
                setChampion(null);
            });
    }, []);

    return (
        <section className={`champion glass home-card ${className}`}>
            <i className="bi bi-trophy-fill champion-icon" aria-hidden="true"></i>
            <div className="champion-text">
                <h2 className="section-title m-0">Last champion</h2>
                {champion === undefined ? (
                    <div className="text-muted-glass small">
                        <span className="spinner-border spinner-border-sm me-1"></span>Loading…
                    </div>
                ) : champion === null ? (
                    <div className="text-muted-glass small">No play-off finished yet.</div>
                ) : (
                    <div className="champion-line"
                         title={`${champion.playoffTitle} · ${new Intl.DateTimeFormat('en-GB').format(new Date(champion.createdAt))}`}>
                        <span className="champion-name">{champion.winner}</span>
                        <span className="text-muted-glass small"> · {champion.playoffTitle}</span>
                    </div>
                )}
            </div>
            <button type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none champion-link"
                    onClick={() => navigate('/playoff')}>
                Play-Off <i className="bi bi-arrow-right"></i>
            </button>
        </section>
    );
};

export default LastChampion;
