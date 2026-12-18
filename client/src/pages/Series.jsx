import React, {useEffect, useRef, useState} from 'react'
import Sidebar from "../components/Sidebar.jsx";
import {Navbar} from "../components/Navbar.jsx";
import {useNavigate} from "react-router-dom";
import {AddSeriesPopUp} from "../components/AddSeriesPopUp.jsx";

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
                <div className="series-bg text-white">
                    <div className="d-flex flex-column align-items-center justify-content-center h-100">
                        <h2 className="m-5 pt-4 text-center">Series</h2>
                        <button className="btn btn-primary mb-4 justify-content-center rounded-5" onClick={() => setShowPopup(true)}>
                            + Add Series
                        </button>
                        {showPopup && <AddSeriesPopUp onClose={setShowPopup} setReload={setReload}></AddSeriesPopUp>}
                        <div className="d-flex flex-wrap justify-content-center align-items-center gap-2 mb-2 p-2 rounded-5"
                             style={{backgroundColor: 'rgba(0, 0, 0, 0.75)'}}>
                            <select className="form-select form-select-sm rounded-5"
                                    style={{width: '180px'}}
                                    aria-label="Filter by player"
                                    value={playerFilter}
                                    onChange={e => handlePlayerFilterChange(e.target.value)}>
                                <option value="">All players</option>
                                {players.map(p => (
                                    <option key={p.nickName} value={p.nickName}>{p.nickName}</option>
                                ))}
                            </select>
                            <span className="text-white">vs.</span>
                            <select className="form-select form-select-sm rounded-5"
                                    style={{width: '180px'}}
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
                                <option value="true">Finished 🏆</option>
                                <option value="false">In progress ⌛️</option>
                            </select>
                            {isFiltered && (
                                <button className="btn btn-sm btn-outline-light rounded-5"
                                        onClick={clearFilters}>
                                    Clear
                                </button>
                            )}
                        </div>
                        {loading ? (
                            <h3 className="text-center text-white bg-dark p-3 rounded-5">
                                Loading series... ⏳
                            </h3>
                        ) : (
                            <div className="d-flex flex-column align-items-center gap-4 pt-4 pb-5"
                                 style={{
                                     height: '100vh',
                                     overflowY: 'auto',
                                     width: '100%',
                                 }}>
                                {seriesList.map(series => (
                                    <div key={series.seriesId}
                                         onClick={() => navigate(`/series/${series.seriesId}`)}
                                         className="responsive-width-series mb-4 rounded-5 p-3 text-white"
                                         style={{
                                             cursor: 'pointer',
                                             backgroundColor: series.completed ? 'rgba(30, 130, 76, 0.90)' : 'rgba(0, 0, 0, 0.90)',
                                         }}
                                    >
                                        <div className="d-flex flex-column align-items-center">
                                            <h6 className="text-white">{new Intl.DateTimeFormat('en-GB').format(new Date(series.createdAt))}</h6>
                                            <div className="d-flex flex-row justify-content-center gap-3">
                                                <div className="d-flex flex-column justify-content-center align-items-center text-center">
                                                    <h5 className="text-white mb-4 mt-3">{series.playerOneNickName}</h5>
                                                    <p className="text-white text-center">{series.teamOneName.name}</p>
                                                    <img src={series.teamOneName.logo}
                                                         alt={series.teamOneName.name}
                                                         style={{width: '60px', height: '60px'}}
                                                         loading="lazy"/>
                                                </div>
                                                <div className="d-flex flex-row justify-content-center align-items-center gap-3 mx-4">
                                                    <h2 className="mb-1">{series.playerOneWins}</h2>
                                                    <h4>:</h4>
                                                    <h2 className="mb-1">{series.playerTwoWins}</h2>
                                                </div>
                                                <div className="d-flex flex-column justify-content-center align-items-center text-center">
                                                    <h5 className="text-white mb-4 mt-3">{series.playerTwoNickName}</h5>
                                                    <p className="text-white">{series.teamTwoName.name}</p>
                                                    <img src={series.teamTwoName.logo}
                                                         alt={series.teamTwoName.name}
                                                         style={{width: '60px', height: '60px'}}
                                                         loading="lazy"/>
                                                </div>
                                            </div>
                                            <p className="text-white mt-3">{series.completed ? series.winner + " 🏆" : "In progress ⌛️"}</p>
                                        </div>
                                    </div>
                                ))}
                                {seriesList.length === 0 && (
                                    <h5 className="text-center text-white bg-dark p-3 rounded-5">
                                        {isFiltered ? "No series found for this filter." : "No series yet."}
                                    </h5>
                                )}
                                {hasMore && (
                                    <div className="d-flex justify-content-center">
                                        <button className=" btn btn-outline-light m-2 p-1 px-3 rounded-5"
                                                onClick={handleLoadMore}
                                                disabled={loadingMore}>
                                            {loadingMore ? "Loading... ⏳" : "Load More"}
                                        </button>
                                    </div>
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