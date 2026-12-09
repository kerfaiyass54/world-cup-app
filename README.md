# World Cup Analytics Platform 🏆📊

[![Angular](https://img.shields.io/badge/Angular-21-DD0031?logo=angular&logoColor=white)](https://angular.dev/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)](https://python.org/)
[![Kafka](https://img.shields.io/badge/Kafka-Streaming-231F20?logo=apachekafka&logoColor=white)](https://kafka.apache.org/)

[![My Skills](https://skillicons.dev/icons?i=java,spring,angular,ts,python,fastapi,pandas,numpy,postgres,mongodb,kafka,docker,graphql,git,github)](https://skillicons.dev)

A multi-application World Cup data platform that combines historical football datasets, Python analytics and AI services, Spring Boot APIs, Kafka messaging, persistent storage and an Angular dashboard. It is organized as several independently runnable backend services rather than one monolithic server.

---

## ✨ Platform Capabilities

- **World Cup historical analytics:** champion counts, host-country performance, scoring trends, team rankings and tournament-era comparisons.
- **Interactive Angular dashboard:** responsive data views and Chart.js visualizations.
- **AI conversational experience:** a World Cup chatbot with conversation and message APIs, retrieval-oriented dependencies and Gemini integration.
- **Tournament data processing:** Python pipelines load and transform World Cup datasets and publish analytics events to Kafka.
- **Team statistics:** historical match CSV cleaning, preprocessing and team-level statistics.
- **Match simulation:** FastAPI service with Kafka consumer/producer lifecycle.
- **Exhibition / match-result processing:** Spring Boot service backed by MongoDB and Kafka.
- **Prediction API:** Spring Boot GraphQL service backed by MongoDB.
- **User profiles:** separate Spring Boot service using PostgreSQL and Spring Security.
- **Containerized infrastructure:** PostgreSQL, MongoDB, Kafka, Zookeeper, Kafka UI, pgAdmin and Mongo Express.

## 🧠 Python Analytics & AI Services

| Project | Responsibility | Main dependencies |
|---|---|---|
| `simulation-service` | FastAPI match simulation endpoints; consumes match messages and publishes simulation results through Kafka; uses Elasticsearch for stored/searchable results. | FastAPI, Uvicorn, aiokafka, Elasticsearch, Pydantic |
| `teams-stats` | Loads historical matches (1930–2022), cleans and preprocesses data, calculates team statistics and sends results to Kafka. | pandas, NumPy, kafka-python |
| `world_cup_chatbot` | World Cup conversational API with conversation/message routes and a retrieval-oriented AI stack. | FastAPI, Gemini SDK, ChromaDB, sentence-transformers, Transformers, PyTorch, MongoDB/Motor, MCP |
| `world_cup_tournaments` | Loads the World Cup tournament dataset and publishes analytics results to Kafka. | pandas, Kafka |
| `worldcup_analytics` | Derives tournament-era and host-country features and calculates top-three counts, host advantage and team/scoring correlations. | pandas, NumPy, project-local analysis modules |

### Example Python commands

Run each command from its project directory after installing that project's own `requirements.txt`:

```bash
# API-based services
cd wc-app-ai/world_cup_chatbot
python -m venv .venv
# activate the environment, then:
pip install -r requirements.txt
uvicorn app.main:app --reload

# Match simulation API
cd ../simulation-service
pip install -r requirements.txt
uvicorn main:app --reload

# Batch / event-driven pipelines
cd ../teams-stats
pip install -r requirements.txt
python main.py

cd ../world_cup_tournaments
pip install -r requirements.txt
python main.py

cd ../worldcup_analytics
pip install -r requirements.txt
python main.py
```

The pipelines require their corresponding datasets, Kafka broker and any configured MongoDB / Elasticsearch services. The repository contains independent dependency files; use a separate virtual environment per Python project.

## 🏗️ High-Level Architecture

```mermaid
flowchart TD
  Visitor[Football fans / analysts] --> UI[Angular 21 dashboard]
  UI --> MainAPI[World Cup Spring Boot API]
  UI --> Predict[Prediction GraphQL API]
  UI --> Profiles[User Profiles API]
  UI --> Chat[World Cup Chatbot API]

  MainAPI --> PG[(PostgreSQL)]
  Profiles --> PG
  Predict --> Mongo[(MongoDB)]
  Exhibit[Exhibition / Match Result Service] --> Mongo
  Exhibit <--> Kafka[(Apache Kafka)]
  MainAPI <--> Kafka

  subgraph Python[Python services]
    Sim[Simulation Service]
    Stats[Teams Statistics]
    Bot[World Cup Chatbot]
    Tour[World Cup Tournament Pipeline]
    Analytics[World Cup Analytics]
  end
  Sim <--> Kafka
  Stats --> Kafka
  Tour --> Kafka
  Analytics --> Stats
  Bot --> Mongo
  Sim --> ES[(Elasticsearch)]
```

The diagram represents the service boundaries and dependencies visible in the repository. Exact runtime connectivity still depends on each service's local configuration.

## 🧩 Java Services

| Module | Port in checked-in configuration | Persistence / messaging | Purpose |
|---|---:|---|---|
| `wc-app-back/world-cup-app` | 9040 | PostgreSQL, Kafka, Kafka Streams | Main World Cup REST/data-processing backend |
| `wc-exihibit` | 8010 | MongoDB, Kafka | Exhibition and match-result event processing |
| `wc-predict` | 8012 | MongoDB, GraphQL | Prediction-oriented API with GraphiQL enabled |
| `wc-user-profiles` | 8070 | PostgreSQL, Spring Security | User profile management |

The Java modules use Java 21. The main API uses Spring Boot 4.0.5; the other checked-in POMs declare Spring Boot 4.1.0. Review compatibility and dependency alignment when upgrading the modules together.

## 🎨 Angular Frontend

The UI lives in `wc-app-front/` and uses:

- Angular 21.2 and TypeScript 5.9
- Apollo Angular / Apollo Client and GraphQL
- Keycloak Angular / keycloak-js
- Chart.js
- Bootstrap 5 and Bootstrap Icons
- Country flag icons
- RxJS

Run it with:

```bash
cd wc-app-front
npm ci
npm start
```

The Angular development server normally runs at [http://localhost:4200](http://localhost:4200).

## 🗄️ Infrastructure

The Compose file is `wc-app-environment/docker-compose.yml`.

| Component | Host port | Purpose |
|---|---:|---|
| PostgreSQL 15 | 5437 | Relational World Cup data |
| MongoDB 7 | 27019 | Document data |
| Mongo Express | 8081 | MongoDB browser |
| pgAdmin | 5054 | PostgreSQL browser |
| Zookeeper | 22181 | Kafka coordination |
| Kafka host listener | 9092 | Host-side producer/consumer access |
| Kafka internal listener | 29093 | Container-to-container access |
| Kafka UI | 8085 | Topic and consumer inspection |

Start the infrastructure:

```bash
cd wc-app-environment
docker compose up -d
docker compose ps
```

Stop it with `docker compose down`. Persistent named volumes retain database data.

**Configuration warning:** `wc-exihibit` currently points to MongoDB host port 27017, while the Compose mapping exposes MongoDB on host port 27019. Use the container hostname/port when running inside the Compose network, or align the local property with the published host port. Do not assume all service properties already match the Compose defaults.

## 🚀 Getting Started

### Prerequisites

- Java 21
- Maven 3.9+
- Node.js and npm
- Python 3.11+ (check individual requirements)
- Docker Desktop / Docker Engine with Compose
- Git

### Clone and start infrastructure

```bash
git clone https://github.com/kerfaiyass54/world-cup-app.git
cd world-cup-app
docker compose -f wc-app-environment/docker-compose.yml up -d
```


For example, the main API:

```bash
cd wc-app-back/world-cup-app
./mvnw spring-boot:run
```

Build and test a module with:


```bash
./mvnw clean verify
```

Run the other Java modules from their own directories (`wc-exihibit`, `wc-predict`, `wc-user-profiles`).

### Run the frontend

```bash
cd wc-app-front
npm ci
npm start
```

## ⚙️ Configuration & Security

- Java services currently have local development values in their `application.properties`; externalize credentials and broker/database URLs before deployment.
- Compose credentials are development defaults, not production secrets.
- The chatbot currently configures permissive CORS in its FastAPI application. Restrict allowed origins before exposing it.
- Configure Keycloak realm/client details consistently between Angular and protected backend services.
- Keep dataset files, model artifacts and provider keys out of Git unless licensing and security have been checked.

## 🧪 Testing & Quality

- Java: `./mvnw test` or `./mvnw clean verify` inside each module.
- Angular: `npm test` and `npm run build` in `wc-app-front`.
- Python: install each project's requirements and add/run project-specific tests where available.
- Kafka workflows should be validated with the Compose broker and the exact message contracts expected by the consumers.

## 📁 Repository Layout

```text
world-cup-app/
├── wc-app-front/                  # Angular dashboard
├── wc-app-back/world-cup-app/     # Main Spring Boot API
├── wc-exihibit/                   # MongoDB + Kafka exhibition service
├── wc-predict/                    # GraphQL prediction API
├── wc-user-profiles/              # User profile service
├── wc-app-ai/
│   ├── simulation-service/
│   ├── teams-stats/
│   ├── world_cup_chatbot/
│   ├── world_cup_tournaments/
│   └── worldcup_analytics/
├── wc-app-db/                     # SQL initialization
└── wc-app-environment/            # Docker Compose infrastructure
```

## 🤝 Contributing

1. Create a focused branch for the relevant service.
2. Preserve service boundaries and document changes to Kafka message contracts.
3. Keep Python dependencies isolated per AI project.
4. Add tests for data transformations, APIs and event handlers.
5. Update service configuration and this documentation when ports or integrations change.

<<<<<<< HEAD
### Development Setup

1. Fork the repository and clone your fork:
   ```bash
   git clone https://github.com/kerfaiyass54/world-cup-app.git
   ```

2. Set up the environment as described in the [Installation](#%E2%9C%93-installation) section.

3. Create a new branch for your feature or bugfix:
   ```bash
   git checkout -b feature/your-feature-name
   ```

### Code Style Guidelines

- **Java:** Follow the Spring Boot coding conventions and use Lombok for reducing boilerplate code.
- **Python:** Follow PEP 8 guidelines and use type hints where applicable.
- **Angular:** Follow Angular Style Guide and use TypeScript best practices.
- **General:** Write clear, concise, and well-documented code.

### Pull Request Process

1. Ensure your code passes all tests.
2. Write a clear description of your changes in the pull request.
3. Reference any issues that your pull request resolves.
4. Request a review from a maintainer.
=======
---

**Explore football history through data engineering, analytics, AI and interactive visualization.**
>>>>>>> 46913d34cf22bbd03ff56cc5fa605d75648a418d
