import json
import numpy as np
from kafka import KafkaProducer

from config.kafka_config import BOOTSTRAP_SERVERS, TOPIC_NAME


class NumpyEncoder(json.JSONEncoder):
    def default(self, value):
        if isinstance(value, np.integer):
            return int(value)
        if isinstance(value, np.floating):
            return float(value)
        if isinstance(value, np.ndarray):
            return value.tolist()
        return super().default(value)


def send_to_kafka(stats_df):
    producer = KafkaProducer(
        bootstrap_servers=BOOTSTRAP_SERVERS,
        value_serializer=lambda value: json.dumps(value, cls=NumpyEncoder).encode("utf-8"),
        retries=10,
        retry_backoff_ms=1000,
        request_timeout_ms=30000,
    )

    try:
        for _, row in stats_df.iterrows():
            producer.send(TOPIC_NAME, row.to_dict())
        producer.flush()
        print(f"Sent {len(stats_df)} teams to Kafka topic '{TOPIC_NAME}'")
    finally:
        producer.close()
