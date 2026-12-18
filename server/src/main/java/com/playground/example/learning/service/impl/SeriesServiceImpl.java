package com.playground.example.learning.service.impl;

import com.playground.example.learning.dto.SeriesDto.SeriesRequestDto;
import com.playground.example.learning.dto.SeriesDto.SeriesResponseDto;
import com.playground.example.learning.entity.*;
import com.playground.example.learning.exception.InvalidMatchDataException;
import com.playground.example.learning.exception.ResourceNotFoundException;
import com.playground.example.learning.mapper.SeriesMapper;
import com.playground.example.learning.repository.*;
import com.playground.example.learning.service.SeriesService;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class SeriesServiceImpl implements SeriesService
{
    private final SeriesRepository seriesRepository;
    private final PlayerRepository playerRepository;
    private final TeamRepository teamRepository;
    private final MatchRepository matchRepository;
    private final MatchServiceImpl matchService;
    private final PlayoffServiceImpl playoffService;
    private final PlayoffRepository playoffRepository;

    private static final int WINS_TO_COMPLETE = 4;
    private static final int INITIAL_MATCHES = 4;
    private static final int MAX_MATCHES = 7;

    @Override
    @Transactional
    public SeriesResponseDto createSeries(SeriesRequestDto dto)
    {
        if (dto.getPlayerOneNickName().equals(dto.getPlayerTwoNickName())) {
            throw new IllegalArgumentException("Player One and Two cannot be the same.");
        }

        // Fetch players
        Player playerOne = playerRepository.findByNickName(dto.getPlayerOneNickName())
            .orElseThrow(() -> new ResourceNotFoundException("Player one not found"));

        Player playerTwo = playerRepository.findByNickName(dto.getPlayerTwoNickName())
            .orElseThrow(() -> new ResourceNotFoundException("Player two not found"));

        // Fetch teams
        Team teamOne = teamRepository.findByName(dto.getTeamOneName())
            .orElseThrow(() -> new ResourceNotFoundException("Team one not found"));

        Team teamTwo = teamRepository.findByName(dto.getTeamTwoName())
            .orElseThrow(() -> new ResourceNotFoundException("Team two not found"));

        // Create Series entity
        Series series = new Series();
        series.setCreatedAt(LocalDateTime.now());
        series.setPlayerOne(playerOne);
        series.setPlayerTwo(playerTwo);
        series.setTeamOne(teamOne);
        series.setTeamTwo(teamTwo);
        series.setPlayerOneWins(0);
        series.setPlayerTwoWins(0);
        series.setCompleted(false);
        seriesRepository.save(series);

        // Create initial 4 matches (2 home for each player)
        List<Match> matches = generateInitialMatchesForSeries(series);

        // Return response
        List<Long> matchIds = matches.stream().map(Match::getId).collect(Collectors.toList());

        return new SeriesResponseDto(
            series.getId(),
            series.getCreatedAt(),
            playerOne.getNickName(),
            playerTwo.getNickName(),
            teamOne,
            teamTwo,
            series.getPlayerOneWins(),
            series.getPlayerTwoWins(),
            null,
            series.getPlayoff() != null ? series.getPlayoff().getId() : null,
            matchIds, // Optional playoff ID
            series.isCompleted()
        );
    }

    public List<Match> generateInitialMatchesForSeries(Series series)
    {
        Player p1 = series.getPlayerOne();
        Player p2 = series.getPlayerTwo();
        Team t1 = series.getTeamOne();
        Team t2 = series.getTeamTwo();

        List<Match> matches = new ArrayList<>();
        // Game 1 & 2: p1 home
        matches.add(matchService.createSeriesMatch(p1, p2, t1, t2, series));
        matches.add(matchService.createSeriesMatch(p1, p2, t1, t2, series));
        // Game 3 & 4: p2 home
        matches.add(matchService.createSeriesMatch(p2, p1, t2, t1, series));
        matches.add(matchService.createSeriesMatch(p2, p1, t2, t1, series));

        matchRepository.saveAll(matches);
        return matches;
    }

    @Override
    @Transactional
    public void updateSeriesAfterMatch(Match match)
    {
        Series series = match.getSeries();
        if(series == null || !Boolean.TRUE.equals(match.getIsFinished())) return;

        recalculateSeries(series);

        if(series.getPlayoff() != null)
        {
            updatePlayoffProgress(series);
        }
    }

    /**
     * Recomputes the series state from all its finished matches, so that editing a match
     * (even repeatedly or changing its winner) always leads to a consistent result.
     */
    private void recalculateSeries(Series series)
    {
        List<Match> matches = new ArrayList<>(matchRepository.findBySeriesOrderByIdAsc(series));

        int playerOneWins = 0;
        int playerTwoWins = 0;
        int played = 0;
        for(Match m : matches)
        {
            if(!Boolean.TRUE.equals(m.getIsFinished())) continue;
            played++;
            Player winner = m.getHtScore() > m.getAtScore() ? m.getHtPlayer() : m.getAtPlayer();
            if(winner.getId().equals(series.getPlayerOne().getId()))
            {
                playerOneWins++;
            }
            else if(winner.getId().equals(series.getPlayerTwo().getId()))
            {
                playerTwoWins++;
            }
        }

        if(playerOneWins > WINS_TO_COMPLETE || playerTwoWins > WINS_TO_COMPLETE)
        {
            throw new InvalidMatchDataException("This result would give a player more than " + WINS_TO_COMPLETE + " wins in the series.");
        }

        boolean completed = playerOneWins == WINS_TO_COMPLETE || playerTwoWins == WINS_TO_COMPLETE;
        series.setPlayerOneWins(playerOneWins);
        series.setPlayerTwoWins(playerTwoWins);
        series.setCompleted(completed);
        series.setWinner(!completed ? null : playerOneWins == WINS_TO_COMPLETE ? series.getPlayerOne() : series.getPlayerTwo());

        // Matches that will certainly be played: those already played + wins the leader still needs
        int requiredMatches = Math.max(INITIAL_MATCHES,
            Math.min(MAX_MATCHES, played + WINS_TO_COMPLETE - Math.max(playerOneWins, playerTwoWins)));

        // Remove scheduled matches that are no longer needed (e.g. after an edit), latest first
        for(int i = matches.size() - 1; i >= 0 && matches.size() > requiredMatches; i--)
        {
            Match m = matches.get(i);
            if(!Boolean.TRUE.equals(m.getIsFinished()))
            {
                series.getMatches().removeIf(sm -> sm.getId().equals(m.getId()));
                matchRepository.delete(m);
                matches.remove(i);
            }
        }

        while(matches.size() < requiredMatches)
        {
            matches.add(createNextSeriesMatch(series, matches.size() + 1));
        }

        seriesRepository.save(series);
    }

    private void updatePlayoffProgress(Series series)
    {
        Playoff playoff = playoffRepository.findByIdWithSeries(series.getPlayoff().getId())
            .orElseThrow(() -> new ResourceNotFoundException("Playoff not found"));
        List<Series> allSeries = playoff.getSeries();

        // Semifinal stage
        if(allSeries.size() == 2)
        {
            if(allSeries.get(0).isCompleted() && allSeries.get(1).isCompleted())
            {
                playoff.setSemiFinalsCompleted(true);
                playoffService.updatePlayoffAfterSemis(playoff.getId());
            }
            return;
        }

        if(allSeries.size() != 4) return;

        boolean isSemifinal = allSeries.get(0).getId().equals(series.getId()) || allSeries.get(1).getId().equals(series.getId());
        if(isSemifinal)
        {
            if(!semifinalWinnersMatchFinal(allSeries))
            {
                throw new InvalidMatchDataException("The final and 3rd-place series were already created from the semifinal results, so the semifinal winner cannot change anymore.");
            }
            return;
        }

        // Final / 3rd-place stage
        if(allSeries.get(2).isCompleted() && allSeries.get(3).isCompleted())
        {
            playoff.setFinalsCompleted(true);
            playoffService.finalizePlayoff(playoff.getId());
        }
        else
        {
            playoff.setFinalsCompleted(false);
            playoff.setWinner(null);
            playoff.setSecondPlace(null);
            playoff.setThirdPlace(null);
            playoffRepository.save(playoff);
        }
    }

    private boolean semifinalWinnersMatchFinal(List<Series> allSeries)
    {
        Series semi1 = allSeries.get(0);
        Series semi2 = allSeries.get(1);
        if(!semi1.isCompleted() || !semi2.isCompleted()) return false;

        Set<Long> semiWinners = Set.of(semi1.getWinner().getId(), semi2.getWinner().getId());
        return allSeries.subList(2, 4).stream()
            .anyMatch(s -> Set.of(s.getPlayerOne().getId(), s.getPlayerTwo().getId()).equals(semiWinners));
    }

    @Override
    public Match createNextSeriesMatch(Series series, int matchNumber)
    {
        boolean playerOneHome;
        switch(matchNumber)
        {
            case 1, 2, 5, 7 -> playerOneHome = true;
            case 3, 4, 6 -> playerOneHome = false;
            default -> throw new IllegalArgumentException("Invalid match number for series: " + matchNumber);
        }

        if(playerOneHome)
        {
            return matchService.createSeriesMatch(series.getPlayerOne(), series.getPlayerTwo(), series.getTeamOne(), series.getTeamTwo(), series);
        }
        return matchService.createSeriesMatch(series.getPlayerTwo(), series.getPlayerOne(), series.getTeamTwo(), series.getTeamOne(), series);
    }

    @Override
    public List<SeriesResponseDto> getAllSeries(int limit, int offset, String player, String opponent, Boolean completed)
    {
        Pageable pageable = PageRequest.of(offset / limit, limit, Sort.by(Sort.Direction.DESC, "createdAt"));

        Specification<Series> filter = Specification.where(null);
        if(player != null && !player.isBlank())
        {
            filter = filter.and(SeriesRepository.involvesPlayer(player));
        }
        if(opponent != null && !opponent.isBlank())
        {
            filter = filter.and(SeriesRepository.involvesPlayer(opponent));
        }
        if(completed != null)
        {
            filter = filter.and(SeriesRepository.hasCompleted(completed));
        }

        return seriesRepository.findAll(filter, pageable)
            .stream()
            .map(SeriesMapper::toResponseDto)
            .collect(Collectors.toList());
    }
}
