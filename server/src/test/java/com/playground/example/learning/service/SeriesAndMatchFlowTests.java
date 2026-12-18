package com.playground.example.learning.service;

import com.playground.example.learning.dto.MatchDto.MatchRequestDto;
import com.playground.example.learning.dto.MatchDto.MatchResponseDto;
import com.playground.example.learning.dto.PlayoffDto.PlayoffRequestDto;
import com.playground.example.learning.dto.SeriesDto.SeriesRequestDto;
import com.playground.example.learning.entity.*;
import com.playground.example.learning.exception.InvalidMatchDataException;
import com.playground.example.learning.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@ActiveProfiles("test")
@SpringBootTest
class SeriesAndMatchFlowTests
{
    @Autowired private SeriesService seriesService;
    @Autowired private MatchesService matchesService;
    @Autowired private PlayoffService playoffService;
    @Autowired private PlayerRepository playerRepository;
    @Autowired private TeamRepository teamRepository;
    @Autowired private SeriesRepository seriesRepository;
    @Autowired private MatchRepository matchRepository;
    @Autowired private PlayoffRepository playoffRepository;
    @Autowired private PlayerStatsRepository playerStatsRepository;
    @Autowired private PlayerTeamCounterRepository playerTeamCounterRepository;
    @Autowired private TransactionTemplate transactionTemplate;

    private Player player(String prefix)
    {
        return playerRepository.save(new Player(null, "First", "Last", prefix + "-" + UUID.randomUUID()));
    }

    private Team team(String prefix)
    {
        return teamRepository.save(new Team(null, prefix + "-" + UUID.randomUUID(), "logo"));
    }

    private Long newSeries(Player p1, Player p2)
    {
        return seriesService.createSeries(new SeriesRequestDto(
            p1.getNickName(), p2.getNickName(), team("t1").getName(), team("t2").getName(), "test")).getSeriesId();
    }

    private Long newPlayoff()
    {
        return playoffService.createPlayoff(new PlayoffRequestDto("Cup",
            player("a").getNickName(), player("b").getNickName(), player("c").getNickName(), player("d").getNickName(),
            team("t").getName(), team("t").getName(), team("t").getName(), team("t").getName(), "test")).getPlayoffId();
    }

    private Series series(Long id)
    {
        return seriesRepository.findById(id).orElseThrow();
    }

    private List<Match> matches(Long seriesId)
    {
        return matchRepository.findBySeriesOrderByIdAsc(series(seriesId));
    }

    private Match winNext(Long seriesId, Player winner)
    {
        Match next = matches(seriesId).stream().filter(m -> !m.getIsFinished()).findFirst().orElseThrow();
        boolean homeWins = next.getHtPlayer().getId().equals(winner.getId());
        matchesService.finishMatch(next.getId(), homeWins ? 3 : 1, homeWins ? 1 : 3, false);
        return next;
    }

    private void editWinner(Match match, Player winner)
    {
        boolean homeWins = match.getHtPlayer().getId().equals(winner.getId());
        matchesService.finishMatch(match.getId(), homeWins ? 5 : 2, homeWins ? 2 : 5, false);
    }

    private PlayerStats stats(Player p)
    {
        return playerStatsRepository.findByPlayerId(p.getId()).orElseThrow();
    }

    @Test
    void sweepCompletesSeriesWithFourMatches()
    {
        Player p1 = player("p1"), p2 = player("p2");
        Long id = newSeries(p1, p2);
        for (int i = 0; i < 4; i++) winNext(id, p1);

        Series s = series(id);
        assertTrue(s.isCompleted());
        assertEquals(4, s.getPlayerOneWins());
        assertEquals(p1.getId(), s.getWinner().getId());
        assertEquals(4, matches(id).size());
    }

    @Test
    void fullSevenGameSeriesSchedulesMatchesWhenNeeded()
    {
        Player p1 = player("p1"), p2 = player("p2");
        Long id = newSeries(p1, p2);

        winNext(id, p1);
        winNext(id, p2);
        assertEquals(5, matches(id).size()); // 1-1: game 5 is certain
        winNext(id, p1);
        winNext(id, p2);
        assertEquals(6, matches(id).size()); // 2-2: game 6 is certain
        winNext(id, p1);
        winNext(id, p2);
        assertEquals(7, matches(id).size()); // 3-3: game 7
        winNext(id, p2);

        Series s = series(id);
        assertTrue(s.isCompleted());
        assertEquals(3, s.getPlayerOneWins());
        assertEquals(4, s.getPlayerTwoWins());
        assertEquals(p2.getId(), s.getWinner().getId());
        assertEquals(7, matches(id).size());
    }

    @Test
    void editingFinishedSeriesMatchDoesNotDoubleCount()
    {
        Player p1 = player("p1"), p2 = player("p2");
        Long id = newSeries(p1, p2);
        Match first = winNext(id, p1);

        editWinner(first, p1); // same winner, different score
        assertEquals(1, series(id).getPlayerOneWins());
        assertEquals(0, series(id).getPlayerTwoWins());

        editWinner(first, p2); // winner changed
        assertEquals(0, series(id).getPlayerOneWins());
        assertEquals(1, series(id).getPlayerTwoWins());

        PlayerStats s1 = stats(p1);
        assertEquals(1, s1.getMatchesPlayed());
        assertEquals(0, s1.getWins());
        assertEquals(1, s1.getLosses());
        assertEquals(2, s1.getScoredGoals());
        assertEquals(5, s1.getConcededGoals());
        assertEquals(0, s1.getPoints());
        assertEquals(3, stats(p2).getPoints());
    }

    @Test
    void editingCanRemoveNoLongerNeededMatchAndUncompleteSeries()
    {
        Player p1 = player("p1"), p2 = player("p2");
        Long id = newSeries(p1, p2);
        winNext(id, p1);
        Match secondGame = winNext(id, p2);
        winNext(id, p1);
        winNext(id, p2);
        assertEquals(6, matches(id).size());

        editWinner(secondGame, p1); // now 3-1, game 6 not needed anymore
        assertEquals(3, series(id).getPlayerOneWins());
        assertEquals(1, series(id).getPlayerTwoWins());
        assertEquals(5, matches(id).size());

        winNext(id, p1); // 4-1
        assertTrue(series(id).isCompleted());

        editWinner(secondGame, p2); // back to 3-2: not completed, game 6 needed again
        Series s = series(id);
        assertFalse(s.isCompleted());
        assertNull(s.getWinner());
        assertEquals(6, matches(id).size());
    }

    @Test
    void editGivingMoreThanFourWinsIsRejectedAndRolledBack()
    {
        Player p1 = player("p1"), p2 = player("p2");
        Long id = newSeries(p1, p2);
        Long lostId = winNext(id, p2).getId();
        for (int i = 0; i < 4; i++) winNext(id, p1);
        assertTrue(series(id).isCompleted());

        Match before = matchRepository.findById(lostId).orElseThrow();
        int p1PointsBefore = stats(p1).getPoints();

        assertThrows(InvalidMatchDataException.class, () -> editWinner(before, p1));

        Series s = series(id);
        assertEquals(4, s.getPlayerOneWins());
        assertEquals(1, s.getPlayerTwoWins());
        assertEquals(p1PointsBefore, stats(p1).getPoints());
        Match after = matchRepository.findById(lostId).orElseThrow();
        assertEquals(before.getHtScore(), after.getHtScore());
        assertEquals(before.getAtScore(), after.getAtScore());
    }

    @Test
    void invalidOvertimeEditKeepsStatsUntouched()
    {
        Long id = newSeries(player("p1"), player("p2"));
        Match first = matches(id).get(0);
        matchesService.finishMatch(first.getId(), 3, 2, true);
        assertEquals(1, stats(first.getHtPlayer()).getExtraTimeWins());
        assertEquals(2, stats(first.getHtPlayer()).getPoints());

        assertThrows(InvalidMatchDataException.class, () -> matchesService.finishMatch(first.getId(), 5, 2, true));
        assertEquals(1, stats(first.getHtPlayer()).getMatchesPlayed());
        assertEquals(2, stats(first.getHtPlayer()).getPoints());

        matchesService.finishMatch(first.getId(), 4, 2, false);
        PlayerStats home = stats(first.getHtPlayer());
        assertEquals(0, home.getExtraTimeWins());
        assertEquals(1, home.getWins());
        assertEquals(3, home.getPoints());
        assertEquals(1, stats(first.getAtPlayer()).getLosses());
        assertEquals(0, stats(first.getAtPlayer()).getExtraTimeLosses());
    }

    @Test
    void teamUsageIsCountedOncePerMatchAndRevertedOnDelete()
    {
        Player p1 = player("p1"), p2 = player("p2");
        Team t1 = team("t1"), t2 = team("t2");
        MatchResponseDto created = matchesService.createStandaloneMatch(new MatchRequestDto(
            "2026-12-18T20:00:00", p1.getNickName(), p2.getNickName(), t1.getName(), t2.getName(), 3, 1, false, null, "test"));

        matchesService.finishMatch(created.getId(), 1, 3, false); // edit
        assertEquals(1, playerTeamCounterRepository.findByPlayerAndTeam(p1, t1).orElseThrow().getMatchCount());
        assertEquals(1, stats(p1).getLosses());
        assertEquals(0, stats(p1).getWins());

        matchesService.deleteMatchById(created.getId());
        assertTrue(playerTeamCounterRepository.findByPlayerAndTeam(p1, t1).isEmpty());
        assertEquals(0, stats(p1).getMatchesPlayed());
        assertEquals(0, stats(p1).getLosses());
        assertEquals(0, stats(p2).getPoints());
    }

    @Test
    void invalidStandaloneMatchDoesNotChangeTeamUsage()
    {
        Player p1 = player("p1"), p2 = player("p2");
        Team t1 = team("t1"), t2 = team("t2");
        assertThrows(InvalidMatchDataException.class, () -> matchesService.createStandaloneMatch(new MatchRequestDto(
            "2026-12-18T20:00:00", p1.getNickName(), p2.getNickName(), t1.getName(), t2.getName(), 5, 1, true, null, "test")));
        assertTrue(playerTeamCounterRepository.findByPlayerAndTeam(p1, t1).isEmpty());
    }

    @Test
    void seriesMatchCannotBeDeleted()
    {
        Long id = newSeries(player("p1"), player("p2"));
        Long matchId = matches(id).get(0).getId();
        assertThrows(InvalidMatchDataException.class, () -> matchesService.deleteMatchById(matchId));
        assertEquals(4, matches(id).size());
    }

    @Test
    void playoffProgressesAndProtectsSemifinalResults()
    {
        Long playoffId = newPlayoff();

        List<Long> semis = playoffSeriesIds(playoffId);
        assertEquals(2, semis.size());
        for (Long semi : semis) {
            Player winner = series(semi).getPlayerOne();
            for (int i = 0; i < 4; i++) winNext(semi, winner);
        }

        List<Long> all = playoffSeriesIds(playoffId);
        assertEquals(4, all.size());
        assertTrue(playoffRepository.findById(playoffId).orElseThrow().isSemiFinalsCompleted());

        // Changing a semifinal winner after the final exists is rejected
        Long semi1 = all.get(0);
        Match semiGame = matches(semi1).get(0);
        editWinner(semiGame, series(semi1).getPlayerOne()); // same winner -> allowed
        Player semiLoser = series(semi1).getPlayerTwo();
        assertThrows(InvalidMatchDataException.class, () -> editWinner(semiGame, semiLoser));
        assertEquals(4, series(semi1).getPlayerOneWins());

        for (Long fin : all.subList(2, 4)) {
            Player winner = series(fin).getPlayerOne();
            for (int i = 0; i < 4; i++) winNext(fin, winner);
        }
        Playoff playoff = playoffRepository.findById(playoffId).orElseThrow();
        assertTrue(playoff.isFinalsCompleted());
        assertNotNull(playoff.getWinner());
        assertNotNull(playoff.getSecondPlace());
        assertNotNull(playoff.getThirdPlace());

        // Un-completing a final-stage series resets the placements
        Long finalStage = playoffSeriesIds(playoffId).get(3);
        Match finalGame = matches(finalStage).get(0);
        editWinner(finalGame, series(finalStage).getPlayerTwo());
        playoff = playoffRepository.findById(playoffId).orElseThrow();
        assertFalse(playoff.isFinalsCompleted());
        assertNull(playoff.getWinner());
    }

    @Test
    void playoffPagingTreatsOffsetAsItemOffset()
    {
        for (int i = 0; i < 3; i++) newPlayoff();
        long total = playoffRepository.count();

        int returned = transactionTemplate.execute(tx -> playoffService.getAllPlayoffs(2, 2).size());
        assertEquals(Math.min(2, total - 2), returned);
    }

    @Test
    void seriesCanBeFilteredByPlayerAndOpponent()
    {
        Player a = player("fa"), b = player("fb"), c = player("fc");
        Long ab = newSeries(a, b);
        Long ca = newSeries(c, a);
        Long bc = newSeries(b, c);

        List<Long> withA = transactionTemplate.execute(tx -> seriesService.getAllSeries(10, 0, a.getNickName(), null, null)
            .stream().map(s -> s.getSeriesId()).toList());
        assertEquals(List.of(ca, ab), withA); // newest first

        List<Long> aVsC = transactionTemplate.execute(tx -> seriesService.getAllSeries(10, 0, a.getNickName(), c.getNickName(), null)
            .stream().map(s -> s.getSeriesId()).toList());
        assertEquals(List.of(ca), aVsC);

        List<Long> bOnlyViaOpponent = transactionTemplate.execute(tx -> seriesService.getAllSeries(10, 0, null, b.getNickName(), null)
            .stream().map(s -> s.getSeriesId()).toList());
        assertEquals(List.of(bc, ab), bOnlyViaOpponent);

        List<Long> secondPage = transactionTemplate.execute(tx -> seriesService.getAllSeries(1, 1, a.getNickName(), null, null)
            .stream().map(s -> s.getSeriesId()).toList());
        assertEquals(List.of(ab), secondPage);
    }

    @Test
    void seriesCanBeFilteredByCompletion()
    {
        Player a = player("ca"), b = player("cb");
        Long finished = newSeries(a, b);
        for (int i = 0; i < 4; i++) winNext(finished, a);
        Long running = newSeries(b, a);

        List<Long> done = transactionTemplate.execute(tx -> seriesService.getAllSeries(10, 0, a.getNickName(), null, true)
            .stream().map(s -> s.getSeriesId()).toList());
        assertEquals(List.of(finished), done);

        List<Long> inProgress = transactionTemplate.execute(tx -> seriesService.getAllSeries(10, 0, a.getNickName(), null, false)
            .stream().map(s -> s.getSeriesId()).toList());
        assertEquals(List.of(running), inProgress);
    }

    private List<Long> playoffSeriesIds(Long playoffId)
    {
        return transactionTemplate.execute(tx -> playoffRepository.findByIdWithSeries(playoffId).orElseThrow()
            .getSeries().stream().map(Series::getId).toList());
    }
}
