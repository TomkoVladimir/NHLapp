import Sidebar from "../components/Sidebar.jsx";
import {Navbar} from "../components/Navbar.jsx";
import React, {useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {EditMatchPopUp} from "../components/EditMatchPopUp.jsx";
import {SeriesBlock} from "../components/SeriesBlock.jsx";
import {seriesBlockProps} from "../components/seriesBlockProps.js";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

export const SeriesDetail = () => {
    const {id} = useParams(); // gets seriesId from the URL
    const [series, setSeries] = useState(null);
    const [matches, setMatches] = useState([]);
    const [selectedMatch, setSelectedMatch] = useState(null);
    const [reload, setReload] = useState(false);
    const navigate = useNavigate();

    // Fetch series details
    useEffect(() => {
        fetch(`${apiBaseUrl}/api/series/${id}`)
            .then(res => res.json())
            .then(data => {
                setSeries(data);

                // Then fetch all matches
                if (data.matchIds?.length) {
                    Promise.all(data.matchIds.map(matchId =>
                        fetch(`${apiBaseUrl}/api/matches/${matchId}`).then(res => res.json())
                    )).then(matches => {
                        const sorted = matches.sort((a, b) => a.id - b.id); // sort ascending
                        setMatches(sorted);
                    });
                }
            });
    }, [id, reload]);

    const homeClass = (match) => match.htScore == null ? "" : match.htScore > match.atScore ? "text-win" : "text-loss";
    const awayClass = (match) => match.atScore == null ? "" : match.atScore > match.htScore ? "text-win" : "text-loss";

    return (
        <Sidebar>
            <Navbar>
                <div className="series-bg">
                    <header className="page-header page-header--row">
                        <button className="icon-btn" aria-label="Back to series" onClick={() => navigate(`/series`)}>
                            <i className="bi bi-arrow-left"></i>
                        </button>
                        <h1 className="page-title">Series #{id}</h1>
                    </header>
                    <div className="page-body">
                        {!series ? (
                            <div className="d-flex justify-content-center">
                                <div className="loading-pill glass">
                                    <span className="spinner-border spinner-border-sm"></span> Loading series…
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className={`glass detail-hero${series.completed ? " is-done" : ""}`}>
                                    <SeriesBlock {...seriesBlockProps(series)}
                                                 label={`Created ${new Date(series.createdAt).toLocaleDateString('en-GB')}`}/>
                                </div>

                                <h2 className="section-title text-center">Games</h2>
                                {matches.length > 0 ? (
                                    <div className="d-flex justify-content-center">
                                        <div className="glass table-wrap" style={{width: 'auto'}}>
                                            <div className="table-scroll">
                                                <table className="table table-glass text-center align-middle">
                                                    <thead>
                                                    <tr>
                                                        <th>#</th>
                                                        <th>Date</th>
                                                        <th>Home</th>
                                                        <th>Away</th>
                                                        <th>Score</th>
                                                        <th>OT</th>
                                                        <th></th>
                                                    </tr>
                                                    </thead>
                                                    <tbody>
                                                    {matches.map((match, index) => (
                                                        <tr key={match.id}>
                                                            <td className="text-muted-glass">{index + 1}</td>
                                                            <td className="text-muted-glass">{new Date(match.matchDate).toLocaleDateString('en-GB')}</td>
                                                            <td className={homeClass(match)}>
                                                                <span className="team-cell">
                                                                    <img className="team-logo" src={match.homeTeam.logo} alt="" loading="lazy"/>
                                                                    {match.homeTeam.name}
                                                                </span>
                                                            </td>
                                                            <td className={awayClass(match)}>
                                                                <span className="team-cell">
                                                                    {match.awayTeam.name}
                                                                    <img className="team-logo" src={match.awayTeam.logo} alt="" loading="lazy"/>
                                                                </span>
                                                            </td>
                                                            <td className="w-score">
                                                                {match.htScore == null
                                                                    ? <span className="text-muted-glass fw-normal">Not played</span>
                                                                    : `${match.htScore} : ${match.atScore}`}
                                                            </td>
                                                            <td>{match.overTime ? <i className="bi bi-check-lg" style={{color: 'var(--accent)'}}></i> : ""}</td>
                                                            <td>
                                                                <button className="icon-btn icon-btn--sm"
                                                                        title={match.htScore == null ? "Enter result" : "Edit result"}
                                                                        onClick={() => setSelectedMatch(match)}>
                                                                    <i className="bi bi-pencil"></i>
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="d-flex justify-content-center">
                                        <div className="loading-pill glass">
                                            <span className="spinner-border spinner-border-sm"></span> Loading matches…
                                        </div>
                                    </div>
                                )}
                                {selectedMatch && (
                                    <EditMatchPopUp
                                        match={selectedMatch}
                                        onClose={() => setSelectedMatch(null)}
                                        onSubmit={() => setReload(!reload)}
                                    />
                                )}
                            </>
                        )}
                    </div>
                </div>
            </Navbar>
        </Sidebar>
    )
}
