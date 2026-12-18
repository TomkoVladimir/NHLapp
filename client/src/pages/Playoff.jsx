import React, {useEffect, useState} from 'react'
import Sidebar from "../components/Sidebar.jsx";
import {Navbar} from "../components/Navbar.jsx";
import {useNavigate} from "react-router-dom";
import {AddPlayOffPopUp} from "../components/AddPlayOffPopUp.jsx";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const Matchup = ({series}) => (
    <div className="playoff-matchup">
        <span className="team-cell justify-content-end text-end">
            <span className={`recentSeries-player${series.completed && series.winner === series.playerOneNickName ? " text-win" : ""}`}>
                {series.playerOneNickName}
            </span>
            <img className="team-logo" src={series.teamOneName.logo} alt={series.teamOneName.name} loading="lazy"/>
        </span>
        <span className="w-score text-muted-glass">{series.playerOneWins} : {series.playerTwoWins}</span>
        <span className="team-cell">
            <img className="team-logo" src={series.teamTwoName.logo} alt={series.teamTwoName.name} loading="lazy"/>
            <span className={`recentSeries-player${series.completed && series.winner === series.playerTwoNickName ? " text-win" : ""}`}>
                {series.playerTwoNickName}
            </span>
        </span>
    </div>
);

const Playoff = () => {
    const [playOffList, setPlayOffList] = useState([]);
    const [showPopup, setShowPopup] = useState(false);
    const [loading, setLoading] = useState(true);
    const [reload, setReload] = useState(false);
    const navigate = useNavigate();
    const [offset, setOffset] = useState(0);
    const limit = 5;

    useEffect(() => {
        fetchPlayOffs(0); // on mount, load first batch
    }, [reload]);

    const fetchPlayOffs = (offsetValue) => {
        setLoading(true);
        fetch(`${apiBaseUrl}/api/playoffs?limit=${limit}&offset=${offsetValue}`)
            .then(res => res.json())
            .then(data => {
                if (offsetValue === 0) {
                    setPlayOffList(data); // initial load
                } else {
                    setPlayOffList(prev => [...prev, ...data]); // append
                }
                setOffset(offsetValue);
            })
            .catch(err => console.error("Error fetching playoffs", err))
            .finally(() => setLoading(false));
    };

    const handleLoadMore = () => {
        fetchPlayOffs(offset + limit);
    };

    return (
        <Sidebar>
            <Navbar>
                <div className="playoff-bg">
                    <header className="page-header">
                        <h1 className="page-title">Play-Off</h1>
                        <p className="page-subtitle">Four players, two semifinals, one champion.</p>
                        <button className="btn btn-primary rounded-5" onClick={() => setShowPopup(true)}>
                            <i className="bi bi-plus-lg me-1"></i> New Play-Off
                        </button>
                        {showPopup && <AddPlayOffPopUp onClose={setShowPopup} setReload={setReload}></AddPlayOffPopUp>}
                    </header>
                    <div className="page-body">
                        {loading ? (
                            <div className="d-flex justify-content-center">
                                <div className="loading-pill glass">
                                    <span className="spinner-border spinner-border-sm"></span> Loading play-offs…
                                </div>
                            </div>
                        ) : (
                            <div className="card-list">
                                {playOffList.map(playOff => (
                                    <div key={playOff.playoffId}
                                         role="button"
                                         tabIndex={0}
                                         onClick={() => navigate(`/playoff/${playOff.playoffId}`)}
                                         onKeyDown={e => e.key === 'Enter' && navigate(`/playoff/${playOff.playoffId}`)}
                                         className={`glass-card playoff-card${playOff.finalsCompleted ? " is-gold is-done" : ""}`}>
                                        <div className="series-block__meta">
                                            <span>{new Intl.DateTimeFormat('en-GB').format(new Date(playOff.createdAt))}</span>
                                            <span className={`status-pill ${playOff.finalsCompleted ? "done" : "live"}`}>
                                                {playOff.finalsCompleted ? "Finished" : "In progress"}
                                            </span>
                                        </div>
                                        <h3 className="text-center fw-bold mb-3">{playOff.playoffTitle}</h3>
                                        <div className="section-title text-center mb-1">Semifinals</div>
                                        <Matchup series={playOff.series[0]}/>
                                        <Matchup series={playOff.series[1]}/>
                                        {playOff.finalsCompleted && (
                                            <div className="medals">
                                                <span className="medal-chip">🥇 {playOff.winner}</span>
                                                <span className="medal-chip">🥈 {playOff.secondPlace}</span>
                                                <span className="medal-chip">🥉 {playOff.thirdPlace}</span>
                                            </div>
                                        )}
                                    </div>
                                ))}
                                {playOffList.length === 0 && (
                                    <div className="glass empty-state">No play-offs yet.</div>
                                )}
                                {playOffList.length > 0 && playOffList.length % limit === 0 && (
                                    <button className="btn btn-outline-light rounded-5 px-4" onClick={handleLoadMore}>
                                        Load more
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </Navbar>
        </Sidebar>
    )
}

export default Playoff