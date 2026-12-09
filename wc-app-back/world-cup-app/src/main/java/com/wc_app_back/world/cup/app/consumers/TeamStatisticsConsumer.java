package com.wc_app_back.world.cup.app.consumers;

import com.wc_app_back.world.cup.app.entities.TeamStatistics;
import com.wc_app_back.world.cup.app.repositories.TeamStatisticsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class TeamStatisticsConsumer {

    private final TeamStatisticsRepository repository;

    @KafkaListener(topics = "${TEAM_STATISTICS_TOPIC:team_statistics}")
    public void consume(Map<String, Object> payload) {
        Object teamValue = payload.get("team");
        if (teamValue == null || teamValue.toString().isBlank()) {
            return;
        }

        String team = teamValue.toString();
        TeamStatistics stats = repository.findByTeam(team)
                .orElseGet(TeamStatistics::new);

        stats.setTeam(team);
        stats.setMatchesPlayed(asInteger(payload.get("matches_played")));
        stats.setWins(asInteger(payload.get("wins")));
        stats.setDraws(asInteger(payload.get("draws")));
        stats.setLosses(asInteger(payload.get("losses")));
        stats.setGoalsScored(asInteger(payload.get("goals_scored")));
        stats.setGoalsConceded(asInteger(payload.get("goals_conceded")));
        stats.setGoalDifference(asInteger(payload.get("goal_difference")));
        stats.setAppearances(asInteger(payload.get("appearances")));
        stats.setWinPercentage(asDouble(payload.get("win_percentage")));
        stats.setAvgAttendance(asDouble(payload.get("avg_attendance")));

        repository.save(stats);
    }

    private Integer asInteger(Object value) {
        return value instanceof Number number ? number.intValue() : null;
    }

    private Double asDouble(Object value) {
        return value instanceof Number number ? number.doubleValue() : null;
    }
}
