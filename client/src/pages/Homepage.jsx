import React, {useEffect, useState} from 'react'
import logo from '../assets/nhlLogo.png'
import {Navbar} from "../components/Navbar.jsx";
import Sidebar from "../components/Sidebar.jsx";
import {useNavigate} from "react-router-dom";
import MatchupGenerator from "../components/MatchupGenerator.jsx";
import LastChampion from "../components/LastChampion.jsx";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const Homepage = () => {
    const [allStats, setAllStats] = useState(null)
    const [recentSeries, setRecentSeries] = useState(null)
    const navigate = useNavigate();

    const fetchRecentSeries = () => {
        fetch(`${apiBaseUrl}/api/series?limit=3&offset=0`)
            .then(res => res.json())
            .then(setRecentSeries)
            .catch(error => {
                console.error("Error fetching recent series:", error);
                setRecentSeries([]);
            });
    };

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await fetch(`${apiBaseUrl}/api/stats/efficiency`);
                if (!response.ok) {
                    throw new Error("Failed to fetch stats");
                }
                const data = await response.json();
                setAllStats(data);
            } catch (error) {
                console.error("Error fetching all stats:", error);
                setAllStats([]);
            }
        };

        fetchStats();
        fetchRecentSeries();
    }, []);

    return (
        <Sidebar>
            <Navbar>
                <div className="homepage-bg">
                    <div className="home-grid">
                        <div className="home-logo">
                            <img src={logo} alt="NHL"/>
                            <p className="page-subtitle home-tagline">Series, play-offs and stats from our NHL games</p>
                        </div>

                        <section className="home-series glass home-card">
                            <div className="d-flex justify-content-between align-items-center">
                                <h2 className="section-title m-0">Last series</h2>
                                <button className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => navigate('/series')}>
                                    View all <i className="bi bi-arrow-right"></i>
                                </button>
                            </div>
                            <div className="mt-3">
                                {recentSeries === null ? (
                                    <div className="text-muted-glass small">
                                        <span className="spinner-border spinner-border-sm me-2"></span>Loading series…
                                    </div>
                                ) : recentSeries.length === 0 ? (
                                    <p className="text-muted-glass mb-0">No series played yet.</p>
                                ) : (
                                    <div className="d-flex flex-column gap-2">
                                        {recentSeries.map(series => (
                                            <div key={series.seriesId}
                                                 role="button"
                                                 tabIndex={0}
                                                 title="Show series detail"
                                                 onClick={() => navigate(`/series/${series.seriesId}`)}
                                                 onKeyDown={e => e.key === 'Enter' && navigate(`/series/${series.seriesId}`)}
                                                 className={`mini-card px-3 py-2${series.completed ? " is-done" : ""}`}>
                                                <div className="d-flex align-items-center justify-content-between gap-2">
                                                    <span className={`recentSeries-player text-end${series.completed && series.winner === series.playerOneNickName ? " text-win" : ""}`}>
                                                        {series.playerOneNickName}
                                                    </span>
                                                    <img className="team-logo" src={series.teamOneName.logo} alt={series.teamOneName.name} loading="lazy"/>
                                                    <span className="w-score px-1">{series.playerOneWins} : {series.playerTwoWins}</span>
                                                    <img className="team-logo" src={series.teamTwoName.logo} alt={series.teamTwoName.name} loading="lazy"/>
                                                    <span className={`recentSeries-player${series.completed && series.winner === series.playerTwoNickName ? " text-win" : ""}`}>
                                                        {series.playerTwoNickName}
                                                    </span>
                                                </div>
                                                <div className="d-flex justify-content-between align-items-center mt-1 small text-muted-glass">
                                                    <span>{new Intl.DateTimeFormat('en-GB').format(new Date(series.createdAt))}</span>
                                                    <span className={`status-pill ${series.completed ? "done" : "live"}`}>
                                                        {series.completed ? "Finished" : "In progress"}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </section>

                        <MatchupGenerator className="home-generator" onSeriesCreated={fetchRecentSeries}/>

                        <LastChampion className="home-champion"/>

                        <section className="home-players glass home-card">
                            <div className="d-flex justify-content-between align-items-center">
                                <h2 className="section-title m-0">Top players</h2>
                                <button className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => navigate('/stats')}>
                                    View all <i className="bi bi-arrow-right"></i>
                                </button>
                            </div>
                            <p className="text-muted-glass small mt-1 mb-2">Ranked by efficiency</p>
                            {allStats === null ? (
                                <div className="text-muted-glass small">
                                    <span className="spinner-border spinner-border-sm me-2"></span>Loading player stats…
                                </div>
                            ) : allStats.length === 0 ? (
                                <p className="text-muted-glass mb-0">No stats yet.</p>
                            ) : (
                                <ol className="rank-list">
                                    {allStats.slice(0, 5).map((player, index) => (
                                        <li key={player.playerName} className="rank-row">
                                            <span className={`rank-badge rank-${index + 1}`}>{index + 1}</span>
                                            <span className="rank-name">{player.playerName}</span>
                                            <span className="rank-value">{player.efficiency.toFixed(3)}</span>
                                        </li>
                                    ))}
                                </ol>
                            )}
                        </section>

                        <footer className="home-contact">
                            <span className="text-muted-glass small">Questions or need help?</span>
                            <a href="mailto:tomko.vladimir1@gmail.com" aria-label="Send email to support">
                                <i className="bi bi-envelope-at me-1"></i>Contact support
                            </a>
                        </footer>
                    </div>
                </div>
            </Navbar>
        </Sidebar>
    )
}

export default Homepage
