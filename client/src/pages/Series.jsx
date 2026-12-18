import React, {useEffect, useRef, useState} from 'react'
import Sidebar from "../components/Sidebar.jsx";
import {Navbar} from "../components/Navbar.jsx";
import {useNavigate} from "react-router-dom";
import {AddSeriesPopUp} from "../components/AddSeriesPopUp.jsx";
import {SeriesBlock} from "../components/SeriesBlock.jsx";
import {seriesBlockProps} from "../components/seriesBlockProps.js";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const Series = () => {
    const [seriesList, setSeriesList] = useState([]);
    const [showPopup, setShowPopup] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [reload, setReload] = useState(false);
    const [players, setPlayers] = useState([]);
    const [playerFilter, setPlayerFilter] = useState('');
    const [opponentFilter, setOpponentFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState(''); // '' = all, 'true' = finished, 'false' = in progress
    const navigate = useNavigate();
    const [offset, setOffset] = useState(0);
    const latestRequest = useRef(0);
    const limit = 8;

    useEffect(() => {
        fetch(`${apiBaseUrl}/api/players`)
            .then(res => res.json())
            .then(setPlayers)
            .catch(err => console.error("Error fetching players", err));
    }, []);

    useEffect(() => {
        fetchSeries(0); // first batch on mount, after adding a series or when filters change
    }, [reload, playerFilter, opponentFilter, statusFilter]);

    const fetchSeries = (offsetValue) => {
        const isFirstPage = offsetValue === 0;
        const requestId = ++latestRequest.current;
        // Loading more keeps the list rendered, so the scroll position stays where the user is
        isFirstPage ? setLoading(true) : setLoadingMore(true);

        const params = new URLSearchParams({limit, offset: offsetValue});
        if (playerFilter) params.append('player', playerFilter);
        if (opponentFilter) params.append('opponent', opponentFilter);
        if (statusFilter) params.append('completed', statusFilter);

        fetch(`${apiBaseUrl}/api/series?${params}`)
            .then(res => res.json())
            .then(data => {
                if (requestId !== latestRequest.current) return; // a newer request (e.g. filter change) won
                setSeriesList(prev => isFirstPage ? data : [...prev, ...data]);
                setHasMore(data.length === limit);
                setOffset(offsetValue);
            })
            .catch(err => console.error("Error fetching series", err))
            .finally(() => {
                if (requestId !== latestRequest.current) return;
                setLoading(false);
                setLoadingMore(false);
            });
    };

    const handleLoadMore = () => {
        fetchSeries(offset + limit);
    };

    const handlePlayerFilterChange = (value) => {
        setPlayerFilter(value);
        if (!value || value === opponentFilter) setOpponentFilter('');
    };

    const isFiltered = playerFilter || opponentFilter || statusFilter;

    const clearFilters = () => {
        setPlayerFilter('');
        setOpponentFilter('');
        setStatusFilter('');
    };

    return (
        <Sidebar>
            <Navbar>
                <div className="series-bg">
                    <header className="page-header">
                        <h1 className="page-title">Series</h1>
                        <p className="page-subtitle">Best of seven. First to four wins takes it.</p>
                        <button className="btn btn-primary rounded-5" onClick={() => setShowPopup(true)}>
                            <i className="bi bi-plus-lg me-1"></i> Add Series
                        </button>
                        {showPopup && <AddSeriesPopUp onClose={setShowPopup} setReload={setReload}></AddSeriesPopUp>}
                        <div className="filter-bar glass">
                            <i className="bi bi-funnel text-muted-glass ms-1"></i>
                            <select className="form-select form-select-sm rounded-5"
                                    style={{width: '170px'}}
                                    aria-label="Filter by player"
                                    value={playerFilter}
                                    onChange={e => handlePlayerFilterChange(e.target.value)}>
                                <option value="">All players</option>
                                {players.map(p => (
                                    <option key={p.nickName} value={p.nickName}>{p.nickName}</option>
                                ))}
                            </select>
                            <span className="text-muted-glass small">vs.</span>
                            <select className="form-select form-select-sm rounded-5"
                                    style={{width: '170px'}}
                                    aria-label="Filter by opponent"
                                    value={opponentFilter}
                                    disabled={!playerFilter}
                                    onChange={e => setOpponentFilter(e.target.value)}>
                                <option value="">Anyone</option>
                                {players.filter(p => p.nickName !== playerFilter).map(p => (
                                    <option key={p.nickName} value={p.nickName}>{p.nickName}</option>
                                ))}
                            </select>
                            <select className="form-select form-select-sm rounded-5"
                                    style={{width: '150px'}}
                                    aria-label="Filter by status"
                                    value={statusFilter}
                                    onChange={e => setStatusFilter(e.target.value)}>
                                <option value="">All series</option>
                                <option value="true">Finished</option>
                                <option value="false">In progress</option>
                            </select>
                            {isFiltered && (
                                <button className="btn btn-sm btn-outline-light rounded-5" onClick={clearFilters}>
                                    <i className="bi bi-x-lg me-1"></i>Clear
                                </button>
                            )}
                        </div>
                    </header>
                    <div className="page-body">
                        {loading ? (
                            <div className="d-flex justify-content-center">
                                <div className="loading-pill glass">
                                    <span className="spinner-border spinner-border-sm"></span> Loading series…
                                </div>
                            </div>
                        ) : (
                            <div className="card-list">
                                {seriesList.map(series => (
                                    <div key={series.seriesId}
                                         role="button"
                                         tabIndex={0}
                                         onClick={() => navigate(`/series/${series.seriesId}`)}
                                         onKeyDown={e => e.key === 'Enter' && navigate(`/series/${series.seriesId}`)}
                                         className={`glass-card${series.completed ? " is-done" : ""}`}>
                                        <SeriesBlock {...seriesBlockProps(series)}/>
                                    </div>
                                ))}
                                {seriesList.length === 0 && (
                                    <div className="glass empty-state">
                                        {isFiltered ? "No series found for this filter." : "No series yet."}
                                    </div>
                                )}
                                {hasMore && (
                                    <button className="btn btn-outline-light rounded-5 px-4"
                                            onClick={handleLoadMore}
                                            disabled={loadingMore}>
                                        {loadingMore
                                            ? <><span className="spinner-border spinner-border-sm me-2"></span>Loading…</>
                                            : "Load more"}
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

export default Series