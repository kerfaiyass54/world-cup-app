# World Cup Platform on Kubernetes

This directory contains Kubernetes manifests organized around the topics in the repository's Kubernetes guide: workloads, Services, Ingress, ConfigMaps and Secrets, persistent storage, Jobs/CronJobs, RBAC, NetworkPolicies, autoscaling, and the end-to-end deployment workflow.

## Branch layout

The Kubernetes work is split into reviewable, stacked branches:

1. `k8s/01-app-workloads` — application Deployments and ClusterIP Services.
2. `k8s-data-platform` — PostgreSQL, MongoDB, Elasticsearch, Zookeeper, Kafka, and Keycloak, including persistent volume claim templates.
3. `k8s-security-networking` — Ingress, NetworkPolicies, RBAC, and the local secret environment template.
4. `k8s-operations-docs` — batch CronJobs, CPU-based HPAs, root Kustomize entrypoint, and this guide.

Merge the branches in order. Each later branch is based on the previous branch's head, so the PRs are intentionally stacked.

## Prerequisites

- A Kubernetes cluster with a default StorageClass.
- An Ingress controller that supports the `nginx` IngressClass.
- Metrics Server for HorizontalPodAutoscaler metrics.
- A container registry containing the application images referenced below.
- `kubectl` with Kustomize support.

The manifests use a single namespace, `world-cup`. The database and messaging components are single-replica development configurations, not highly available production clusters.

## Build and publish application images

The image names in the manifests are examples under GitHub Container Registry. Build and push each image from its corresponding service directory, tagging it as referenced by the manifests:

| Service | Build context | Image |
|---|---|---|
| Main API | `wc-app-back/world-cup-app` | `ghcr.io/kerfaiyass54/world-cup-app/wc-app-back:latest` |
| Exhibition | `wc-exihibit` | `ghcr.io/kerfaiyass54/world-cup-app/wc-exihibit:latest` |
| Predictions | `wc-predict` | `ghcr.io/kerfaiyass54/world-cup-app/wc-predict:latest` |
| User profiles | `wc-user-profiles` | `ghcr.io/kerfaiyass54/world-cup-app/wc-user-profiles:latest` |
| Frontend | `wc-app-front` | `ghcr.io/kerfaiyass54/world-cup-app/wc-app-front:latest` |
| Simulation API | `wc-app-ai/simulation-service` | `ghcr.io/kerfaiyass54/world-cup-app/simulation-service:latest` |
| Chatbot API | `wc-app-ai/world_cup_chatbot` | `ghcr.io/kerfaiyass54/world-cup-app/world-cup-chatbot:latest` |
| Teams stats job | `wc-app-ai/teams-stats` | `ghcr.io/kerfaiyass54/world-cup-app/teams-stats:latest` |
| Tournaments job | `wc-app-ai/world_cup_tournaments` | `ghcr.io/kerfaiyass54/world-cup-app/world-cup-tournaments:latest` |
| Analytics job | `wc-app-ai/worldcup_analytics` | `ghcr.io/kerfaiyass54/world-cup-app/worldcup-analytics:latest` |

Example build/push (repeat for each service, adjusting context and image):

```bash
docker build -t ghcr.io/kerfaiyass54/world-cup-app/wc-app-back:latest wc-app-back/world-cup-app
docker push ghcr.io/kerfaiyass54/world-cup-app/wc-app-back:latest
```

Authenticate to GHCR before pushing. If you use another registry, update the image fields or use Kustomize image overrides.

## Configure secrets

Do not commit real credentials. Copy the example and replace all placeholders locally:

```bash
cp k8s/security/secrets.env.example k8s/security/secrets.env
```

Create the namespace and secret before applying the full stack:

```bash
kubectl apply -f k8s/base/namespace.yaml
kubectl -n world-cup create secret generic world-cup-secrets --from-env-file=k8s/security/secrets.env
```

If the secret already exists, use `kubectl create secret generic ... --dry-run=client -o yaml | kubectl apply -f -` to update it. In production, use an external secret manager or your platform's encrypted-secret workflow instead of storing credentials in Git.

## Deploy

```bash
kubectl apply -k k8s
kubectl -n world-cup get pods,services,statefulsets,deployments
kubectl -n world-cup get ingress
```

Kustomize applies the namespace, application workloads, data platform, security resources, and scheduled jobs. The database StatefulSets create PVCs using the cluster's default StorageClass.

## Local ingress access

Configure DNS or add host entries pointing the listed hostnames to the Ingress controller's external address:

- `world-cup.local` — Angular frontend
- `api.world-cup.local` — main API
- `exhibition.world-cup.local` — exhibition API
- `predictions.world-cup.local` — prediction API
- `profiles.world-cup.local` — user profiles API
- `simulation.world-cup.local` — simulation API
- `chatbot.world-cup.local` — chatbot API
- `auth.world-cup.local` — Keycloak

The Ingress manifest assumes an NGINX Ingress Controller. TLS is intentionally not configured in this local-development baseline; add a certificate and TLS secret before exposing it beyond a trusted environment.

## Operations

- Inspect workloads: `kubectl -n world-cup get all`
- Inspect events: `kubectl -n world-cup get events --sort-by=.lastTimestamp`
- View logs: `kubectl -n world-cup logs deploy/world-cup-app`
- Check a rollout: `kubectl -n world-cup rollout status deploy/world-cup-app`
- Roll back: `kubectl -n world-cup rollout undo deploy/world-cup-app`
- Inspect storage: `kubectl -n world-cup get pvc`
- Inspect scheduled jobs: `kubectl -n world-cup get cronjobs,jobs`
- Inspect autoscaling: `kubectl -n world-cup get hpa`

The CronJob schedules (03:00, 04:00, and 05:00 UTC) are starting defaults and should be aligned with actual data-refresh requirements. The HPAs require Metrics Server.

## Important application integration work

These manifests are a deployment baseline, not a claim that every service has already been validated on Kubernetes:

- The Python batch projects `teams-stats`, `world_cup_tournaments`, and `worldcup_analytics` currently contain hard-coded Kafka and/or data-path configuration in their source. The CronJob environment values document the intended cluster endpoints, but the application code must read those environment variables for them to take effect.
- The frontend image uses an unprivileged NGINX runtime on port 8080 and serves a static Angular build. Angular does not automatically consume a Kubernetes ConfigMap as browser runtime configuration; API and Keycloak URLs must be wired into the frontend build or an explicit runtime-config mechanism.
- The Java and Python API readiness/liveness checks use TCP probes because application-specific health endpoints were not confirmed. Replace them with HTTP health endpoints when available.
- MongoDB root credentials are used by the local baseline. Create least-privilege application users before production use.
- PostgreSQL and MongoDB use one replica each; Kafka and Zookeeper are also single-replica. These are not HA configurations.
- Elasticsearch security is disabled to match the existing local Compose environment. Do not expose it publicly; configure the worker nodes' `vm.max_map_count` to at least `262144` as required by Elasticsearch.
- Keycloak uses `start-dev`; configure a production database, hostname, TLS, and production mode before real deployment.
- NetworkPolicies require a CNI plugin that enforces them. The default-deny policies may need adjustments for your cluster DNS, ingress-controller namespace, and required outbound integrations (for example, the chatbot's Gemini API access over HTTPS).
- The referenced GHCR images must be built and published before Pods can start.

## Validation status

The manifests have been authored and organized with Kustomize. They have not yet been applied to a live cluster, and image builds, application integration, ingress routing, storage provisioning, and HPA behavior still require cluster-level validation.
