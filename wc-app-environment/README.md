# World Cup local infrastructure

This Compose project runs shared development dependencies. It is a local-development stack, not a production deployment: Kafka and Elasticsearch use unauthenticated internal listeners, Keycloak runs in development mode, and the sample .env values are placeholders.

## First run

```bash
cp .env.example .env
# Edit .env and replace every sample password.
docker compose config
docker compose up -d
docker compose ps
```

Start optional administration tools only when needed:

```bash
docker compose --profile tools up -d
```

## Local endpoints

| Service | Endpoint |
|---|---|
| PostgreSQL | localhost:5437 |
| MongoDB | localhost:27019 |
| Elasticsearch | http://localhost:9200 |
| Kafka (host applications) | localhost:9092 |
| Kafka (containers) | kafka:29093 |
| Keycloak | http://localhost:8080 |
| Mongo Express (tools profile) | http://localhost:8081 |
| pgAdmin (tools profile) | http://localhost:5054 |
| Kafka UI (tools profile) | http://localhost:8085 |

Within Compose, use service DNS names and container ports, not published host ports:
- PostgreSQL: postgresql:5432
- MongoDB: mongodb:27017
- Kafka: kafka:29093
- Elasticsearch: elasticsearch:9200

The PostgreSQL init script creates world-cup-profiles in addition to worldcup_db. Initialization scripts run only when the PostgreSQL data volume is first created. If you change initialization SQL after the volume already exists, apply the database change manually; do not delete a volume unless you intentionally want to destroy its data.

## Lifecycle

```bash
docker compose logs -f
docker compose logs -f kafka
docker compose down
```

To remove persistent local data as well:

```bash
docker compose down -v
```

WARNING: down -v permanently deletes the named database, Kafka, Elasticsearch, Keycloak and pgAdmin volumes.

## Configuration and security notes

- Keep .env private. It is ignored by Git; commit only .env.example.
- Generate distinct strong values for every password (for example, openssl rand -hex 32). Do not reuse production credentials.
- Host ports are bound to 127.0.0.1 to avoid exposing development databases and admin consoles to the LAN.
- Admin UIs are behind the optional tools profile and should remain off unless actively used.
- Health checks and dependency health conditions gate startup; depends_on alone does not mean a dependency is ready.
- Named volumes preserve state across container recreation. Back them up before upgrades or destructive operations.
- Pin image versions rather than using latest; review and update pins deliberately.
- For production, use managed services or a hardened deployment: TLS, authenticated Kafka, Elasticsearch security, non-development Keycloak with a dedicated database, secret manager, backups, monitoring, network policies, resource sizing, and tested upgrade/restore procedures.

## Existing application configuration

Some repository services still have hard-coded local defaults. For containers, configure them to use the internal DNS endpoints above. In particular, Spring services must use postgresql:5432 / mongodb:27017 and kafka:29093; host-run processes should use the published loopback ports. The simulation API reads KAFKA_BOOTSTRAP_SERVERS and ELASTIC_URL; other Python batch projects currently contain hard-coded Kafka bootstrap addresses and need a small configuration refactor before they can reliably run as Compose jobs.
