import {Navbar} from "../components/Navbar.jsx";
import Sidebar from "../components/Sidebar.jsx";
import React, {useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {SeriesBlock} from "../components/SeriesBlock.jsx";
import {seriesBlockProps} from "../components/seriesBlockProps.js";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const Stage = ({label, variant, seriesList, navigate}) => (
    <section className="bracket-stage">
        <h3 className={`stage-pill ${variant}`}>{label}</h3>
        {seriesList.map(series => (
            <div key={series.seriesId}
                 role="button"
                 tabIndex={0}
                 onClick={() => navigate(`/series/${series.seriesId}`)}
                 onKeyDown={e => e.key === 'Enter' && navigate(`/series/${series.seriesId}`)}
                 className={`glass-card is-${variant}${series.completed ? " is-done" : ""}`}>
                <SeriesBlock {...seriesBlockProps(series)}/>
            </div>
        ))}
    </section>
);

export const PlayOffDetail = () => {
    const {id} = useParams();
    const navigate = useNavigate();
    const [playOffDetails, setPlayOffDetails] = useState(null);

    // Fetch series details
    useEffect(() => {
        fetch(`${apiBaseUrl}/api/playoffs/${id}`)
            .then(res => res.json())
            .then(data => {
                setPlayOffDetails(data);
            });
    }, [id]);

    const series = playOffDetails?.series ?? [];
    const hasFinals = series.length > 3;

    return (
        <Sidebar>
            <Navbar>
                <div className="playoff-bg">
                    <header className="page-header page-header--row">
                        <button className="icon-btn" aria-label="Back to play-offs" onClick={() => navigate(`/playoff`)}>
                            <i className="bi bi-arrow-left"></i>
                        </button>
                        <div className="text-center">
                            <h1 className="page-title">{playOffDetails ? playOffDetails.playoffTitle : "Play-Off"}</h1>
                            {playOffDetails && (
                                <p className="page-subtitle">
                                    Created {new Date(playOffDetails.createdAt).toLocaleDateString('en-GB')}
                                </p>
                            )}
                        </div>
                    </header>
                    <div className="page-body">
                        {!playOffDetails ? (
                            <div className="d-flex justify-content-center">
                                <div className="loading-pill glass">
                                    <span className="spinner-border spinner-border-sm"></span> Loading play-off…
                                </div>
                            </div>
                        ) : (
                            <>
                                {playOffDetails.finalsCompleted && (
                                    <div className="podium glass">
                                        <div className="podium__place podium__place--2">
                                            <span className="podium__name" title={playOffDetails.secondPlace}>{playOffDetails.secondPlace}</span>
                                            <div className="podium__step">🥈</div>
                                        </div>
                                        <div className="podium__place podium__place--1">
                                            <span className="podium__name" title={playOffDetails.winner}>{playOffDetails.winner}</span>
                                            <div className="podium__step">🥇</div>
                                        </div>
                                        <div className="podium__place podium__place--3">
                                            <span className="podium__name" title={playOffDetails.thirdPlace}>{playOffDetails.thirdPlace}</span>
                                            <div className="podium__step">🥉</div>
                                        </div>
                                    </div>
                                )}
                                <div className="bracket">
                                    <Stage label="Semifinals" variant="semis" seriesList={series.slice(0, 2)} navigate={navigate}/>
                                    {hasFinals && (
                                        <>
                                            <Stage label="Final" variant="gold" seriesList={[series[3]]} navigate={navigate}/>
                                            <Stage label="3rd Place" variant="bronze" seriesList={[series[2]]} navigate={navigate}/>
                                        </>
                                    )}
                                </div>
                                {!hasFinals && (
                                    <p className="text-center text-muted-glass mt-4">
                                        The final and 3rd-place series are created once both semifinals are finished.
                                    </p>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </Navbar>
        </Sidebar>
    )
}
