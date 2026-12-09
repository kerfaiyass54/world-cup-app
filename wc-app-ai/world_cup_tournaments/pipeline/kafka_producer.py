import json
import os
import numpy as np
from kafka import KafkaProducer

from pipeline.yearly_summary import yearly_summary
from pipeline.attendance import (
    highest_attendance,
    highest_average_attendance,
    attendance_by_year,
    average_attendance_by_year,
    attendance_by_host,
    average_attendance_by_host
)

from pipeline.topscorer import (
    best_top_scorer_record,
    top_scorer_goals_by_year,
    country_with_most_top_scorers,
    most_frequent_top_scorer
)

from pipeline.host_analysis import host_summary


class NumpyEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, np.integer):
            return int(obj)
        if isinstance(obj, np.floating):
            return float(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        return super().default(obj)


producer = KafkaProducer(
    bootstrap_servers=os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092"),
    value_serializer=lambda value: json.dumps(value, cls=NumpyEncoder).encode("utf-8"),
    retries=10,
    retry_backoff_ms=1000,
    request_timeout_ms=30000,
)


def send_to_kafka(topic, data):
    if hasattr(data, "to_dict"):
        data = data.to_dict(orient="records")
    producer.send(topic, value=data)


def produce_all_results(df):
    topics = [
        ("worldcup_yearly_summary", yearly_summary(df)),
        ("worldcup_highest_attendance", highest_attendance(df)),
        ("worldcup_highest_avg_attendance", highest_average_attendance(df)),
        ("worldcup_attendance_by_year", attendance_by_year(df)),
        ("worldcup_avg_attendance_by_year", average_attendance_by_year(df)),
        ("worldcup_attendance_by_host", attendance_by_host(df)),
        ("worldcup_avg_attendance_by_host", average_attendance_by_host(df)),
        ("worldcup_best_top_scorer", best_top_scorer_record(df)),
        ("worldcup_top_scorer_goals", top_scorer_goals_by_year(df)),
        ("worldcup_top_scorer_counts", country_with_most_top_scorers(df).to_dict()),
        ("worldcup_most_frequent_top_scorer", {"player": most_frequent_top_scorer(df)}),
        ("worldcup_host_summary", host_summary(df)),
    ]

    try:
        for topic, payload in topics:
            send_to_kafka(topic, payload)
        producer.flush()
        print("All results sent to Kafka successfully.")
    finally:
        producer.close()
