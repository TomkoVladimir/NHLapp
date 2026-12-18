import React, {useEffect, useState} from 'react'
import logo from '../assets/nhlLogo.png'
import {Navbar} from "../components/Navbar.jsx";
import Sidebar from "../components/Sidebar.jsx";
import {useNavigate} from "react-router-dom";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const Homepage = () => {
    const [allStats, setAllStats] = useState([])
    const [recentSeries, setRecentSeries] = useState(null)
    const navigate = useNavigate();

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
            }
        };

        fetchStats();

        fetch(`${apiBaseUrl}/api/series?limit=3&offset=0`)
            .then(res => res.json())
            .then(setRecentSeries)
            .catch(error => {
                console.error("Error fetching recent series:", error);
                setRecentSeries([]);
            });
    }, []);

    return (
        <Sidebar>
            <Navbar>
                <div className="homepage-bg">
                    <div className="recentSeries p-3 px-4 rounded-5"
                         style={{backgroundColor: 'rgba(0, 0, 0, 0.8)'}}>
                        <h4 className="mb-2">Last series</h4>
                        {recentSeries === null ? (
                            <p className="text-center mb-0">Loading series... ⏳</p>
                        ) : recentSeries.length === 0 ? (
                            <p className="text-center mb-0">No series played yet.</p>
                        ) : (
                            <div className="d-flex flex-column gap-2">
                                {recentSeries.map(series => (
                                    <div key={series.seriesId}
                                         role="button"
                                         title="Show series detail"
                                         onClick={() => navigate(`/series/${series.seriesId}`)}
                                         className="recentSeries-card rounded-4 px-3 py-1"
                                         style={{backgroundColor: series.completed ? 'rgba(30, 130, 76, 0.90)' : 'rgba(255, 255, 255, 0.08)'}}>
                                        <div className="d-flex align-items-center justify-content-between gap-2">
                                            <span className="recentSeries-player text-end">{series.playerOneNickName}</span>
                                            <img src={series.teamOneName.logo} alt={series.teamOneName.name}
                                                 style={{width: '28px', height: '28px'}} loading="lazy"/>
                                            <span className="fw-bold text-nowrap">{series.playerOneWins} : {series.playerTwoWins}</span>
                                            <img src={series.teamTwoName.logo} alt={series.teamTwoName.name}
                                                 style={{width: '28px', height: '28px'}} loading="lazy"/>
                                            <span className="recentSeries-player">{series.playerTwoNickName}</span>
                                        </div>
                                        <div className="text-center small mt-1" style={{opacity: 0.8}}>
                                            {new Intl.DateTimeFormat('en-GB').format(new Date(series.createdAt))}
                                            {" · "}
                                            {series.completed ? series.winner + " 🏆" : "In progress ⌛️"}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="topPlayers p-5 rounded-5"
                         style={{marginLeft: '100px', marginBottom: '30px', backgroundColor: 'rgba(0, 0, 0, 0.8)'}}>
                        <h2 className="mb-4"> Top players</h2>
                        {allStats.length > 0 ? (
                            <table style={{width: '100%'}}>
                                <thead>
                                <tr>
                                    <th style={{padding: '8px'}}>#</th>
                                    <th style={{padding: '8px'}}>Player</th>
                                    <th style={{padding: '8px'}}>Efficiency</th>
                                </tr>
                                </thead>
                                <tbody>
                                {allStats.slice(0, 5).map((player, index) => (
                                    <tr key={index}>
                                        <td style={{padding: '8px'}}>{index + 1}</td>
                                        <td style={{padding: '8px'}}>{player.playerName}</td>
                                        <td style={{padding: '8px', textAlign: 'right'}}>{player.efficiency.toFixed(3)}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="text-center">Loading player stats... ⏳</p>
                        )}
                    </div>
                    <img className="logo"
                         style={{marginRight: '200px', marginTop: '50px'}}
                         src={logo}
                         alt="Logo"
                    ></img>
                    <div className="email-paragraph text-center">
                        <h4>If you have any questions or need help, please contact support.</h4>
                        <a href="mailto:tomko.vladimir1@gmail.com" className="text-white">
                            <i className="bi bi-envelope-at fs-1" style={{ cursor: 'pointer' }}></i>
                        </a>
                    </div>
                </div>
            </Navbar>
        </Sidebar>

    )
}

export default Homepage