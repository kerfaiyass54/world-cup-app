-- =========================
-- CHAMPIONS
-- =========================

CREATE TABLE IF NOT EXISTS champion_stats (
                                id SERIAL PRIMARY KEY,
                                country TEXT UNIQUE NOT NULL,
                                wins INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS champion_era_stats (
                                    id SERIAL PRIMARY KEY,
                                    era TEXT NOT NULL,
                                    country TEXT NOT NULL,
                                    wins INTEGER NOT NULL,
                                    UNIQUE (era, country)
);

-- =========================
-- RUNNER-UPS & THIRD PLACE
-- =========================

CREATE TABLE IF NOT EXISTS runnerup_stats (
                                id SERIAL PRIMARY KEY,
                                country TEXT UNIQUE NOT NULL,
                                runnerup_count INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS runnerup_without_titles (
                                         id SERIAL PRIMARY KEY,
                                         country TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS thirdplace_stats (
                                  id SERIAL PRIMARY KEY,
                                  country TEXT UNIQUE NOT NULL,
                                  thirdplace_count INTEGER NOT NULL
);

-- =========================
-- TOP 3
-- =========================

CREATE TABLE IF NOT EXISTS top3_stats (
                            id SERIAL PRIMARY KEY,
                            country TEXT UNIQUE NOT NULL,
                            appearances INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS top3_consistency_stats (
                                        id SERIAL PRIMARY KEY,
                                        country TEXT UNIQUE NOT NULL,
                                        consistency_score DOUBLE PRECISION NOT NULL
);

-- =========================
-- HOST ANALYTICS
-- =========================

CREATE TABLE IF NOT EXISTS host_metrics (
                              id SERIAL PRIMARY KEY,
                              metric TEXT UNIQUE NOT NULL,
                              value DOUBLE PRECISION NOT NULL
);

CREATE TABLE IF NOT EXISTS host_top3_by_country (
                                      id SERIAL PRIMARY KEY,
                                      country TEXT UNIQUE NOT NULL,
                                      top3_count INTEGER NOT NULL
);

-- =========================
-- SCORING ANALYTICS
-- =========================

CREATE TABLE IF NOT EXISTS scoring_corr_stats (
                                    id SERIAL PRIMARY KEY,
                                    metric TEXT UNIQUE NOT NULL,
                                    value DOUBLE PRECISION NOT NULL
);

CREATE TABLE IF NOT EXISTS scoring_by_era (
                                id SERIAL PRIMARY KEY,
                                era TEXT UNIQUE NOT NULL,
                                avg_goals_per_game DOUBLE PRECISION NOT NULL
);

-- =========================
-- TOURNAMENT STRUCTURE
-- =========================

CREATE TABLE IF NOT EXISTS structure_by_era (
                                  id SERIAL PRIMARY KEY,
                                  era TEXT UNIQUE NOT NULL,
                                  avg_teams DOUBLE PRECISION NOT NULL,
                                  avg_matches DOUBLE PRECISION NOT NULL,
                                  avg_goals DOUBLE PRECISION NOT NULL
);

CREATE TABLE IF NOT EXISTS teams_growth (
                              id SERIAL PRIMARY KEY,
                              year INTEGER UNIQUE NOT NULL,
                              teams INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS matches_growth (
                                id SERIAL PRIMARY KEY,
                                year INTEGER UNIQUE NOT NULL,
                                matches INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS worldcup_summary_stats (
                                        id SERIAL PRIMARY KEY,

                                        total_editions INTEGER NOT NULL,
                                        total_champions INTEGER NOT NULL,
                                        total_hosts INTEGER NOT NULL,

                                        highest_avg_goals DOUBLE PRECISION NOT NULL,
                                        highest_avg_goals_year INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS yearly_summary (
                                id SERIAL PRIMARY KEY,
                                year INTEGER,
                                host VARCHAR(100),
                                champion VARCHAR(100),
                                runner_up VARCHAR(100),
                                matches INTEGER,
                                top_scorer_player VARCHAR(100),
                                top_scorer_goals INTEGER
);

CREATE TABLE IF NOT EXISTS highest_attendance (
                                    id SERIAL PRIMARY KEY,
                                    year INTEGER,
                                    host VARCHAR(100),
                                    attendance INTEGER
);

CREATE TABLE IF NOT EXISTS highest_avg_attendance (
                                        id SERIAL PRIMARY KEY,
                                        year INTEGER,
                                        host VARCHAR(100),
                                        attendance_avg INTEGER
);

CREATE TABLE IF NOT EXISTS attendance_by_year (
                                    id SERIAL PRIMARY KEY,
                                    year INTEGER,
                                    attendance INTEGER
);

CREATE TABLE IF NOT EXISTS avg_attendance_by_year (
                                        id SERIAL PRIMARY KEY,
                                        year INTEGER,
                                        attendance_avg INTEGER
);

CREATE TABLE IF NOT EXISTS attendance_by_host (
                                    id SERIAL PRIMARY KEY,
                                    host VARCHAR(100),
                                    attendance INTEGER
);

CREATE TABLE IF NOT EXISTS avg_attendance_by_host (
                                        id SERIAL PRIMARY KEY,
                                        host VARCHAR(100),
                                        attendance_avg INTEGER
);

CREATE TABLE IF NOT EXISTS best_top_scorer (
                                 id SERIAL PRIMARY KEY,
                                 year INTEGER,
                                 player VARCHAR(100),
                                 goals INTEGER
);

CREATE TABLE IF NOT EXISTS top_scorer_goals (
                                  id SERIAL PRIMARY KEY,
                                  year INTEGER,
                                  top_scorer_player VARCHAR(100),
                                  top_scorer_goals INTEGER
);

CREATE TABLE IF NOT EXISTS team_statistics (
    id SERIAL PRIMARY KEY,
    team TEXT,
    matches_played INTEGER,
    wins INTEGER,
    draws INTEGER,
    losses INTEGER,
    goals_scored INTEGER,
    goals_conceded INTEGER,
    goal_difference INTEGER,
    win_percentage DOUBLE PRECISION,
    avg_attendance DOUBLE PRECISION,
    appearances INTEGER
);
