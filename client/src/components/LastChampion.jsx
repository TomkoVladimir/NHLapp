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
            <div className="d-flex justify-content-between align-items-center">
                <h2 className="section-title m-0">Last champion</h2>
                <i className="bi bi-trophy-fill champion-icon"></i>
            </div>

            {champion === undefined ? (
                <div className="text-muted-glass small mt-2">
                    <span className="spinner-border spinner-border-sm me-2"></span>Loading champion…
                </div>
            ) : champion === null ? (
                <p className="text-muted-glass small mt-2 mb-0">No play-off finished yet.</p>
            ) : (
                <div className="champion-body">
                    <span className="champion-medal" aria-hidden="true">🥇</span>
                    <div className="champion-text">
                        <div className="champion-name" title={champion.winner}>{champion.winner}</div>
                        <div className="text-muted-glass small champion-meta">
                            {champion.playoffTitle} · {new Intl.DateTimeFormat('en-GB').format(new Date(champion.createdAt))}
                        </div>
                    </div>
                </div>
            )}

            <button type="button"
                    className="btn btn-outline-light btn-sm rounded-5 w-100 mt-3"
                    onClick={() => navigate('/playoff')}>
                Go to Play-Off <i className="bi bi-arrow-right"></i>
            </button>
        </section>
    );
};

export default LastChampion;
