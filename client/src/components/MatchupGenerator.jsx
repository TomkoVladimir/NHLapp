import React, {useEffect, useRef, useState} from 'react';
import {AddSeriesPopUp} from "./AddSeriesPopUp.jsx";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const SPIN_TICKS = 15;
const SPIN_INTERVAL_MS = 90;

const pickRandomTeam = (teams, excludeId) => {
    const pool = teams.length > 1 ? teams.filter(team => team.id !== excludeId) : teams;
    return pool[Math.floor(Math.random() * pool.length)];
};

const TeamSlot = ({label, team, spinning, landed, disabled, onReroll}) => (
    <div className={`matchup-slot${spinning ? " is-spinning" : ""}${landed ? " is-landed" : ""}`} aria-live="polite">
        <span className="matchup-label">{label}</span>
        {team ? (
            <img className="matchup-logo" src={team.logo} alt=""/>
        ) : (
            <span className="matchup-logo matchup-logo--empty">?</span>
        )}
        <span className="matchup-name">{team ? team.name : "—"}</span>
        <button type="button"
                className="btn btn-outline-light btn-sm rounded-5 matchup-reroll"
                onClick={onReroll}
                disabled={disabled}
                title={`Re-roll team for ${label}`}
                aria-label={`Re-roll team for ${label}`}>
            <i className="bi bi-arrow-repeat"></i>
        </button>
    </div>
);

const MatchupGenerator = ({className = "", onSeriesCreated}) => {
    const [teams, setTeams] = useState(null);
    const [showSeriesPopUp, setShowSeriesPopUp] = useState(false);
    const [picks, setPicks] = useState([null, null]);
    const [spinningSides, setSpinningSides] = useState([]);
    const [landedSides, setLandedSides] = useState([]);
    const intervalRef = useRef(null);

    useEffect(() => {
        fetch(`${apiBaseUrl}/api/teams`)
            .then(res => {
                if (!res.ok) throw new Error("Failed to fetch teams");
                return res.json();
            })
            .then(setTeams)
            .catch(error => {
                console.error("Error fetching teams:", error);
                setTeams([]);
            });

        return () => clearInterval(intervalRef.current);
    }, []);

    const roll = (sides) => {
        if (!teams?.length || spinningSides.length) return;

        setSpinningSides(sides);
        setLandedSides(prev => prev.filter(side => !sides.includes(side)));
        let ticks = 0;
        intervalRef.current = setInterval(() => {
            setPicks(prev => {
                const next = [...prev];
                sides.forEach(side => {
                    const other = next[side === 0 ? 1 : 0];
                    next[side] = pickRandomTeam(teams, other?.id);
                });
                return next;
            });
            ticks++;
            if (ticks >= SPIN_TICKS) {
                clearInterval(intervalRef.current);
                setSpinningSides([]);
                setLandedSides(prev => [...prev, ...sides]);
            }
        }, SPIN_INTERVAL_MS);
    };

    const isBusy = spinningSides.length > 0;
    const noTeams = !teams?.length;
    const hasPicks = picks[0] && picks[1];

    return (
        <section className={`matchup glass home-card ${className}`}>
            <div className="d-flex justify-content-between align-items-center">
                <h2 className="section-title m-0">Quick matchup</h2>
                <i className="bi bi-dice-5 text-muted-glass"></i>
            </div>
            <p className="text-muted-glass small mt-1 mb-3">Random team for each player</p>

            {teams === null ? (
                <div className="text-muted-glass small">
                    <span className="spinner-border spinner-border-sm me-2"></span>Loading teams…
                </div>
            ) : noTeams ? (
                <p className="text-muted-glass mb-0">No teams available.</p>
            ) : (
                <>
                    <div className="matchup-row">
                        <TeamSlot label="Player 1"
                                  team={picks[0]}
                                  spinning={spinningSides.includes(0)}
                                  landed={landedSides.includes(0)}
                                  disabled={isBusy || !hasPicks}
                                  onReroll={() => roll([0])}/>
                        <span className="matchup-vs">VS</span>
                        <TeamSlot label="Player 2"
                                  team={picks[1]}
                                  spinning={spinningSides.includes(1)}
                                  landed={landedSides.includes(1)}
                                  disabled={isBusy || !hasPicks}
                                  onReroll={() => roll([1])}/>
                    </div>
                    <div className="d-flex flex-column gap-2 mt-3">
                        <button type="button"
                                className={`btn rounded-5 w-100 ${hasPicks ? "btn-outline-light" : "btn-primary"}`}
                                onClick={() => roll([0, 1])}
                                disabled={isBusy}>
                            🎲 {hasPicks ? "Roll again" : "Generate teams"}
                        </button>
                        {hasPicks && (
                            <button type="button"
                                    className="btn btn-primary rounded-5 w-100"
                                    onClick={() => setShowSeriesPopUp(true)}
                                    disabled={isBusy}
                                    title="Create a new series with these teams">
                                <i className="bi bi-plus-lg me-1"></i>Create series
                            </button>
                        )}
                    </div>
                </>
            )}

            {showSeriesPopUp && (
                <AddSeriesPopUp onClose={setShowSeriesPopUp}
                                onCreated={onSeriesCreated}
                                initialTeamOneName={picks[0]?.name ?? ''}
                                initialTeamTwoName={picks[1]?.name ?? ''}/>
            )}
        </section>
    );
};

export default MatchupGenerator;
