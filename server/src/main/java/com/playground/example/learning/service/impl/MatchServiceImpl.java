package com.playground.example.learning.service.impl;

import com.playground.example.learning.dto.MatchDto.MatchRequestDto;
import com.playground.example.learning.dto.MatchDto.MatchResponseDto;
import com.playground.example.learning.entity.*;
import com.playground.example.learning.events.MatchFinishedEvent;
import com.playground.example.learning.exception.InvalidMatchDataException;
import com.playground.example.learning.exception.ResourceNotFoundException;
import com.playground.example.learning.mapper.MatchMapper;
import com.playground.example.learning.repository.*;
import com.playground.example.learning.service.MatchesService;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class MatchServiceImpl implements MatchesService
{
    private MatchRepository matchRepository;
    private PlayerRepository playerRepository;
    private TeamRepository teamRepository;
    private PlayerTeamCounterRepository playerTeamCounterRepository;
    private SeriesRepository seriesRepository;
    private PlayerStatsRepository playerStatsRepository;

    @Autowired
    private ApplicationEventPublisher eventPublisher;

    @Override
    @Transactional
    public MatchResponseDto createStandaloneMatch(MatchRequestDto requestDto)
    {
        if (requestDto.getHtPlayerNickName().equals(requestDto.getAtPlayerNickName())) {
            throw new IllegalArgumentException("Player One and Two cannot be the same.");
        }

        if (requestDto.getSeriesId() != null) {
            throw new InvalidMatchDataException("Series matches are created automatically and cannot be added manually.");
        }

        boolean overTime = Boolean.TRUE.equals(requestDto.getOverTime());
        validateResult(requestDto.getHtScore(), requestDto.getAtScore(), overTime);

        Player homePlayer = playerRepository.findByNickName(requestDto.getHtPlayerNickName())
            .orElseThrow(() -> new ResourceNotFoundException("Home player not found"));

        Player awayPlayer = playerRepository.findByNickName(requestDto.getAtPlayerNickName())
            .orElseThrow(() -> new ResourceNotFoundException("Away player not found"));

        Team homeTeam = teamRepository.findByName(requestDto.getHomeTeam())
            .orElseThrow(() -> new ResourceNotFoundException("Home team not found"));

        Team awayTeam = teamRepository.findByName(requestDto.getAwayTeam())
            .orElseThrow(() -> new ResourceNotFoundException("Away team not found"));

        PlayerStats homePlayerStats = getOrCreateStats(homePlayer);
        PlayerStats awayPlayerStats = getOrCreateStats(awayPlayer);

        Match match = MatchMapper.toMatchEntity(requestDto);
        match.setHtPlayer(homePlayer);
        match.setAtPlayer(awayPlayer);
        match.setHomeTeam(homeTeam);
        match.setAwayTeam(awayTeam);
        match.setSeries(null);
        setResult(match, requestDto.getHtScore(), requestDto.getAtScore(), overTime);
        match.setIsFinished(true);

        applyMatchToStats(match, homePlayerStats, awayPlayerStats, 1);
        changeTeamUsage(homePlayer, homeTeam, 1);
        changeTeamUsage(awayPlayer, awayTeam, 1);

        Match savedMatch = matchRepository.save(match);
        playerStatsRepository.save(homePlayerStats);
        playerStatsRepository.save(awayPlayerStats);

        return MatchMapper.toResponseDto(savedMatch);
    }

    public Match createSeriesMatch(Player homePlayer, Player awayPlayer, Team homeTeam, Team awayTeam, Series series)
    {
        Match match = new Match();
        match.setMatchDate(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss"))); // Set current date
        match.setHtPlayer(homePlayer);
        match.setAtPlayer(awayPlayer);
        match.setHomeTeam(homeTeam);
        match.setAwayTeam(awayTeam);
        match.setSeries(series);
        match.setIsFinished(false); // Initially not finished
        return matchRepository.save(match);
    }

    @Override
    @Transactional
    public MatchResponseDto finishMatch(Long matchId, int htScore, int atScore, boolean overTime)
    {
        validateResult(htScore, atScore, overTime);

        Match match = matchRepository.findById(matchId)
            .orElseThrow(() -> new ResourceNotFoundException("Match not found"));

        PlayerStats homePlayerStats = getOrCreateStats(match.getHtPlayer());
        PlayerStats awayPlayerStats = getOrCreateStats(match.getAtPlayer());

        boolean wasFinished = Boolean.TRUE.equals(match.getIsFinished());
        if (wasFinished) {
            // Editing an already finished match: remove its previous result first
            applyMatchToStats(match, homePlayerStats, awayPlayerStats, -1);
        }

        setResult(match, htScore, atScore, overTime);
        match.setIsFinished(true);
        applyMatchToStats(match, homePlayerStats, awayPlayerStats, 1);

        if (!wasFinished) {
            changeTeamUsage(match.getHtPlayer(), match.getHomeTeam(), 1);
            changeTeamUsage(match.getAtPlayer(), match.getAwayTeam(), 1);
        }

        matchRepository.save(match);
        playerStatsRepository.save(homePlayerStats);
        playerStatsRepository.save(awayPlayerStats);

        // Handled synchronously within this transaction, so a failure there rolls back the whole edit
        eventPublisher.publishEvent(new MatchFinishedEvent(this, match));

        return MatchMapper.toResponseDto(match);
    }

    private void validateResult(Integer htScore, Integer atScore, boolean overTime)
    {
        if (htScore == null || atScore == null || htScore < 0 || atScore < 0) {
            throw new InvalidMatchDataException("Both scores must be provided and cannot be negative.");
        }
        if (htScore.equals(atScore)) {
            throw new InvalidMatchDataException("Match cannot end in a draw.");
        }
        if (overTime && Math.abs(htScore - atScore) != 1) {
            throw new InvalidMatchDataException("Overtime is only allowed with a 1-goal difference.");
        }
    }

    private void setResult(Match match, int htScore, int atScore, boolean overTime)
    {
        boolean homeWon = htScore > atScore;
        int winnerPoints = overTime ? 2 : 3;
        int loserPoints = overTime ? 1 : 0;

        match.setHtScore(htScore);
        match.setAtScore(atScore);
        match.setOverTime(overTime);
        match.setHtPoints(homeWon ? winnerPoints : loserPoints);
        match.setAtPoints(homeWon ? loserPoints : winnerPoints);
    }

    /**
     * Adds (sign = 1) or removes (sign = -1) the result of a finished match to/from the players' stats.
     */
    private void applyMatchToStats(Match match, PlayerStats homeStats, PlayerStats awayStats, int sign)
    {
        int htScore = match.getHtScore();
        int atScore = match.getAtScore();

        homeStats.setMatchesPlayed(homeStats.getMatchesPlayed() + sign);
        awayStats.setMatchesPlayed(awayStats.getMatchesPlayed() + sign);
        homeStats.setScoredGoals(homeStats.getScoredGoals() + sign * htScore);
        homeStats.setConcededGoals(homeStats.getConcededGoals() + sign * atScore);
        awayStats.setScoredGoals(awayStats.getScoredGoals() + sign * atScore);
        awayStats.setConcededGoals(awayStats.getConcededGoals() + sign * htScore);
        homeStats.setPoints(homeStats.getPoints() + sign * valueOrZero(match.getHtPoints()));
        awayStats.setPoints(awayStats.getPoints() + sign * valueOrZero(match.getAtPoints()));

        PlayerStats winner = htScore > atScore ? homeStats : awayStats;
        PlayerStats loser = htScore > atScore ? awayStats : homeStats;

        if (Boolean.TRUE.equals(match.getOverTime())) {
            winner.setExtraTimeWins(winner.getExtraTimeWins() + sign);
            loser.setExtraTimeLosses(loser.getExtraTimeLosses() + sign);
        } else {
            winner.setWins(winner.getWins() + sign);
            loser.setLosses(loser.getLosses() + sign);
        }
    }

    private static int valueOrZero(Integer value)
    {
        return value == null ? 0 : value;
    }

    private PlayerStats getOrCreateStats(Player player)
    {
        return playerStatsRepository.findByPlayerId(player.getId())
            .orElseGet(() -> {
                PlayerStats newStats = new PlayerStats();
                newStats.setPlayer(player);
                return playerStatsRepository.save(newStats);
            });
    }

    public List<MatchResponseDto> getAllMatches(int limit, int offset) {
        Pageable pageable = PageRequest.of(offset / limit, limit, Sort.by(Sort.Direction.DESC, "matchDate"));

        return matchRepository.findAll(pageable)
            .stream()
            .map(MatchMapper::toResponseDto)
            .collect(Collectors.toList());
    }

    private void changeTeamUsage(Player player, Team team, int delta)
    {
        Optional<PlayerTeamCounter> existingPairPlayerAndTeam = playerTeamCounterRepository.findByPlayerAndTeam(player, team);

        if(existingPairPlayerAndTeam.isPresent())
        {
            PlayerTeamCounter counter = existingPairPlayerAndTeam.get();
            int newCount = counter.getMatchCount() + delta;
            if(newCount <= 0)
            {
                playerTeamCounterRepository.delete(counter);
            }
            else
            {
                counter.setMatchCount(newCount);
                playerTeamCounterRepository.save(counter);
            }
        }
        else if(delta > 0)
        {
            PlayerTeamCounter counter = new PlayerTeamCounter(player, team);
            counter.setMatchCount(delta);
            playerTeamCounterRepository.save(counter);
        }
    }

    @Override
    public MatchResponseDto getMatchById(Long matchId)
    {
        Match match = matchRepository.findById(matchId)
            .orElseThrow(() -> new ResourceNotFoundException("Match not found"));

        return MatchMapper.toResponseDto(match);
    }

    @Override
    @Transactional
    public void deleteMatchById(Long matchId)
    {
        Match match = matchRepository.findById(matchId)
            .orElseThrow(() -> new ResourceNotFoundException("Match not found"));

        if (match.getSeries() != null) {
            throw new InvalidMatchDataException("Series matches cannot be deleted.");
        }

        if (Boolean.TRUE.equals(match.getIsFinished())) {
            PlayerStats homeStats = playerStatsRepository.findByPlayerId(match.getHtPlayer().getId())
                .orElseThrow(() -> new IllegalStateException("Home stats not found"));

            PlayerStats awayStats = playerStatsRepository.findByPlayerId(match.getAtPlayer().getId())
                .orElseThrow(() -> new IllegalStateException("Away stats not found"));

            applyMatchToStats(match, homeStats, awayStats, -1);
            changeTeamUsage(match.getHtPlayer(), match.getHomeTeam(), -1);
            changeTeamUsage(match.getAtPlayer(), match.getAwayTeam(), -1);

            playerStatsRepository.save(homeStats);
            playerStatsRepository.save(awayStats);
        }

        matchRepository.delete(match);
    }
}
