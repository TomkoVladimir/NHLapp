import React, {useEffect, useState} from 'react'
import {AddMatchPopUp} from "../components/AddMatchPopUp.jsx";
import Sidebar from "../components/Sidebar.jsx";
import {Navbar} from "../components/Navbar.jsx";
import {DeleteMatchPopUp} from "../components/DeleteMatchPopUp.jsx";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const Matches = () => {
    const [matches, setMatches] = useState([]);
    const [matchToDelete, setMatchToDelete] = useState(null);
    const [showPopup, setShowPopup] = useState(false);
    const [loading, setLoading] = useState(true);
    const [reload, setReload] = useState(false);
    const [offset, setOffset] = useState(0);
    const limit = 15;

    useEffect(() => {
        fetchMatches(0); // on mount, load first batch
    }, [reload]);

    const fetchMatches = (offsetValue) => {
        setLoading(true);
        fetch(`${apiBaseUrl}/api/matches?limit=${limit}&offset=${offsetValue}`)
            .then(res => res.json())
            .then(data => {
                if (offsetValue === 0) {
                    setMatches(data); // initial load
                } else {
                    setMatches(prev => [...prev, ...data]); // append
                }
                setOffset(offsetValue);
            })
            .catch(err => console.error("Error fetching matches", err))
            .finally(() => setLoading(false));
    };

    const handleLoadMore = () => {
        fetchMatches(offset + limit);
    };

    const resultClass = (points) => points == null ? "" : points > 1 ? "text-win" : "text-loss";

    return (
        <Sidebar>
            <Navbar>
                <div className="overall-bg">
                    <header className="page-header">
                        <h1 className="page-title">Match Results</h1>
                        <button className="btn btn-primary rounded-5" onClick={() => setShowPopup(true)}>
                            <i className="bi bi-plus-lg me-1"></i> Add Match
                        </button>
                        {showPopup && <AddMatchPopUp onClose={setShowPopup} setReload={setReload}></AddMatchPopUp>}
                    </header>
                    <div className="page-body d-flex flex-column align-items-center">
                        {loading ? (
                            <div className="loading-pill glass">
                                <span className="spinner-border spinner-border-sm"></span> Loading matches…
                            </div>
                        ) : (
                            <div className="glass table-wrap" style={{width: 'auto'}}>
                                <div className="table-scroll">
                                    <table className="table table-glass text-center align-middle">
                                        <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Home Player</th>
                                            <th>Away Player</th>
                                            <th>Home Team</th>
                                            <th>Away Team</th>
                                            <th>Score</th>
                                            <th title="Overtime">OT</th>
                                            <th title="Home Team Points">HT PTS</th>
                                            <th title="Away Team Points">AT PTS</th>
                                            <th></th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {matches.map((match, index) => (
                                            <tr key={index}>
                                                <td className="text-muted-glass">{new Date(match.matchDate).toLocaleDateString('en-GB')}</td>
                                                <td className={resultClass(match.htPoints)}>{match.htPlayerNickName}</td>
                                                <td className={resultClass(match.atPoints)}>{match.atPlayerNickName}</td>
                                                <td>
                                                    <span className="team-cell">
                                                        <img className="team-logo" src={match.homeTeam.logo} alt="" loading="lazy"/>
                                                        {match.homeTeam.name}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="team-cell">
                                                        {match.awayTeam.name}
                                                        <img className="team-logo" src={match.awayTeam.logo} alt="" loading="lazy"/>
                                                    </span>
                                                </td>
                                                <td className="w-score">{match.htScore == null ? <span className="text-muted-glass fw-normal">–</span> : `${match.htScore} : ${match.atScore}`}</td>
                                                <td>{match.overTime ? <i className="bi bi-check-lg" style={{color: 'var(--accent)'}}></i> : ""}</td>
                                                <td>{match.htPoints}</td>
                                                <td>{match.atPoints}</td>
                                                <td>
                                                    {match.seriesId ? (
                                                        <button className="icon-btn icon-btn--sm" aria-disabled="true"
                                                                title="Series match can not be deleted">
                                                            <i className="bi bi-trash3"></i>
                                                        </button>
                                                    ) : (
                                                        <button className="icon-btn icon-btn--sm icon-btn--danger" title="Delete match"
                                                                onClick={() => setMatchToDelete(match.id)}>
                                                            <i className="bi bi-trash3"></i>
                                                        </button>
                                                    )}
                                                    {matchToDelete === match.id && (
                                                        <DeleteMatchPopUp
                                                            matchId={match.id}
                                                            onClose={() => setMatchToDelete(null)}
                                                            setReload={setReload}
                                                        />
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                    {matches.length % limit === 0 && (
                                        <div className="d-flex justify-content-center p-3">
                                            <button className="btn btn-outline-light btn-sm rounded-5 px-4" onClick={handleLoadMore}>
                                                Load more
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </Navbar>
        </Sidebar>
    )
}

export default Matches