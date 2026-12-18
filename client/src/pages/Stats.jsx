import React, {useEffect, useState} from 'react'
import Sidebar from "../components/Sidebar.jsx";
import {Navbar} from "../components/Navbar.jsx";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const Stats = () => {
    const [stats, setStats] = useState([]);
    const [favTeams, setFavTeams] = useState([]);
    const [mergedData, setMergedData] = useState([]);

    useEffect(() => {
        // Fetch stats
        fetch(`${apiBaseUrl}/api/stats`)
            .then(res => res.json())
            .then(data => setStats(data))
            .catch(console.error);

        // Fetch favorite teams
        fetch(`${apiBaseUrl}/api/player-team-counters/favouriteTeams`)
            .then(res => res.json())
            .then(data => setFavTeams(data))
            .catch(console.error);
    }, []);

    useEffect(() => {
        if (stats.length && favTeams.length) {
            // Merge by playerId
            const merged = stats.map(stat => {
                const favTeam = favTeams.find(team => team.nickName === stat.player);
                return {
                    ...stat,
                    favTeam: favTeam ? favTeam.team : null,
                };
            });
            setMergedData(merged);
        }
    }, [stats, favTeams]);

    return (
        <Sidebar>
            <Navbar>
                <div className="stats-bg">
                    <header className="page-header">
                        <h1 className="page-title">Player Statistics</h1>
                        <p className="page-subtitle">Sorted by points per game</p>
                    </header>
                    <div className="page-body d-flex flex-column align-items-center">
                        {stats.length > 0 ? (
                            <div className="glass table-wrap" style={{width: 'auto'}}>
                                <div className="table-scroll">
                                    <table className="table table-glass text-center align-middle">
                                        <thead>
                                        <tr>
                                            <th>Nickname</th>
                                            <th>Favorite Team</th>
                                            <th title="Games Played">GP</th>
                                            <th title="Wins">W</th>
                                            <th title="Losses">L</th>
                                            <th title="Overtime Wins">OTW</th>
                                            <th title="Overtime Losses">OTL</th>
                                            <th title="Points">PTS</th>
                                            <th title="Goals For">GF</th>
                                            <th title="Goals Against">GA</th>
                                            <th title="Goal Difference">DIFF</th>
                                            <th title="Points per Game">PPG</th>
                                            <th title="Goals For per Game">GFPG</th>
                                            <th title="Goals Against per Game">GAPG</th>
                                            <th title="Win percentage">W%</th>
                                            <th title="Loss percentage">L%</th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {[...mergedData]
                                            .sort((a, b) => (b.points / b.matchesPlayed) - (a.points / a.matchesPlayed))
                                            .map((player, index) => {
                                                const diff = player.scoredGoals - player.concededGoals;
                                                return (
                                                    <tr key={index}>
                                                        <td className="fw-semibold">{player.player}</td>
                                                        <td>
                                                            {player.favTeam ? (
                                                                <span className="team-cell">
                                                                    <img className="team-logo" src={player.favTeam.logo} alt="" loading="lazy"/>
                                                                    {player.favTeam.name}
                                                                </span>
                                                            ) : (
                                                                <span className="text-muted-glass">N/A</span>
                                                            )}
                                                        </td>
                                                        <td>{player.matchesPlayed}</td>
                                                        <td>{player.wins}</td>
                                                        <td>{player.losses}</td>
                                                        <td>{player.extraTimeWins}</td>
                                                        <td>{player.extraTimeLosses}</td>
                                                        <td className="fw-semibold">{player.points}</td>
                                                        <td>{player.scoredGoals}</td>
                                                        <td>{player.concededGoals}</td>
                                                        <td className={diff > 0 ? "text-win" : diff < 0 ? "text-loss" : ""}>
                                                            {diff > 0 ? `+${diff}` : diff}
                                                        </td>
                                                        <td className="cell-highlight">{(player.points / player.matchesPlayed).toFixed(2)}</td>
                                                        <td>{(player.scoredGoals / player.matchesPlayed).toFixed(2)}</td>
                                                        <td>{(player.concededGoals / player.matchesPlayed).toFixed(2)}</td>
                                                        <td>{((player.wins + player.extraTimeWins) / player.matchesPlayed).toFixed(2)}</td>
                                                        <td>{((player.losses + player.extraTimeLosses) / player.matchesPlayed).toFixed(2)}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ) : (
                            <div className="loading-pill glass">
                                <span className="spinner-border spinner-border-sm"></span> Loading stats…
                            </div>
                        )}
                    </div>
                </div>
            </Navbar>
        </Sidebar>
    )
}

export default Stats