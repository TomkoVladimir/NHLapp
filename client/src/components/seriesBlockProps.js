// Maps a SeriesResponseDto from the API to <SeriesBlock> props
export const seriesBlockProps = (series) => ({
    createdAt: series.createdAt,
    playerOne: series.playerOneNickName,
    teamOne: series.teamOneName.name,
    teamOneLogo: series.teamOneName.logo,
    playerTwo: series.playerTwoNickName,
    teamTwo: series.teamTwoName.name,
    teamTwoLogo: series.teamTwoName.logo,
    completed: series.completed,
    winner: series.winner,
    playerOneWins: series.playerOneWins,
    playerTwoWins: series.playerTwoWins,
});
