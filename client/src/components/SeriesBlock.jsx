import React from "react";

const Side = ({name, team, logo, isWinner}) => (
    <div className="series-side">
        <img className="series-side__logo" src={logo} alt={team} loading="lazy"/>
        <span className={`series-side__name${isWinner ? " is-winner" : ""}`} title={name}>{name}</span>
        <span className="series-side__team">{team}</span>
    </div>
);

export const SeriesBlock = ({
                                createdAt, playerOne, teamOne, teamOneLogo, playerTwo, teamTwo, teamTwoLogo,
                                completed, winner, playerOneWins, playerTwoWins, label
                            }) => {
    const hasScore = playerOneWins != null && playerTwoWins != null;

    return (
        <div className="series-block">
            <div className="series-block__meta">
                <span>{label ?? new Intl.DateTimeFormat('en-GB').format(new Date(createdAt))}</span>
                <span className={`status-pill ${completed ? "done" : "live"}`}>{completed ? "Finished" : "In progress"}</span>
            </div>
            <div className="series-block__body">
                <Side name={playerOne} team={teamOne} logo={teamOneLogo} isWinner={completed && winner === playerOne}/>
                <div className="series-block__score">
                    {hasScore ? (<>{playerOneWins}<span>:</span>{playerTwoWins}</>) : <span>vs</span>}
                </div>
                <Side name={playerTwo} team={teamTwo} logo={teamTwoLogo} isWinner={completed && winner === playerTwo}/>
            </div>
            {completed && winner && <div className="series-block__winner">🏆 {winner}</div>}
        </div>
    )
}
