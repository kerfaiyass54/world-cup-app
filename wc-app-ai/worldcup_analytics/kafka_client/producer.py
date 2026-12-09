import json
import os
import numpy as np
from kafka import KafkaProducer

from loader.csv_loader import load_summary
from features.era_feature import add_era
from features.host_feature import add_host_features

from domains.champions.champions_analysis import (
    champion_counts,
    champion_by_era
)

from domains.runnerups.runnerup_analysis import (
    runnerup_counts,
    runnerup_without_titles
)

from domains.thirdplace.thirdplace_analysis import (
    thirdplace_counts
)

from domains.top3.top3_analysis import (
    top3_counts,
    consistency_score
)

from domains.hosts.host_analysis import (
    host_top3_count,
    host_final_count,
    host_champion_count,
    host_advantage_ratio
)

from domains.scoring.scoring_analysis import (
    teams_vs_scoring_corr,
    scoring_by_era
)

from domains.tournaments.structure_analysis import (
    structure_by_era,
    teams_growth,
    matches_growth
)


class NumpyEncoder(json.JSONEncoder):
    def default(self, value):
        if isinstance(value, np.integer):
            return int(value)
        if isinstance(value, np.floating):
            return float(value)
        if isinstance(value, np.ndarray):
            return value.tolist()
        return super().default(value)


producer = KafkaProducer(
    bootstrap_servers=os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092"),
    value_serializer=lambda value: json.dumps(value, cls=NumpyEncoder).encode("utf-8"),
    retries=10,
    retry_backoff_ms=1000,
    request_timeout_ms=30000,
)


def to_json_safe(data):
    if hasattr(data, "to_dict"):
        try:
            return data.to_dict(orient="records")
        except Exception:
            return data.reset_index().to_dict(orient="records")
    return data


def send(topic, payload):
    producer.send(topic, to_json_safe(payload))


def produce_analytics():
    df = load_summary()
    df = add_era(df)
    df = add_host_features(df)

    send("worldcup.analytics.champions", champion_counts(df))
    send("worldcup.analytics.champions_by_era", champion_by_era(df))
    send("worldcup.analytics.runnerups", runnerup_counts(df))
    send("worldcup.analytics.runnerups_without_titles", list(runnerup_without_titles(df)))
    send("worldcup.analytics.thirdplace", thirdplace_counts(df))
    send("worldcup.analytics.top3", top3_counts(df))
    send("worldcup.analytics.top3_consistency", consistency_score(df))

    send(
        "worldcup.analytics.host_metrics",
        {
            "host_top3_count": int(host_top3_count(df)),
            "host_final_count": int(host_final_count(df)),
            "host_champion_count": int(host_champion_count(df)),
            "host_top3_ratio": float(host_advantage_ratio(df)),
        },
    )

    send(
        "worldcup.analytics.scoring_corr",
        {"teams_scoring_corr": float(teams_vs_scoring_corr(df))},
    )
    send("worldcup.analytics.scoring_by_era", scoring_by_era(df))
    send("worldcup.analytics.structure_by_era", structure_by_era(df))
    send("worldcup.analytics.teams_growth", teams_growth(df))
    send("worldcup.analytics.matches_growth", matches_growth(df))

    producer.flush()
    producer.close()
    print("ALL analytics streamed successfully")


if __name__ == "__main__":
    produce_analytics()
