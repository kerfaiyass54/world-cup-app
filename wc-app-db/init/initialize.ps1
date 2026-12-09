$environmentPath = [System.IO.Path]::GetFullPath(
    (Join-Path $PSScriptRoot "..\..\wc-app-environment")
)

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw "Docker is required to initialize the databases."
}

Push-Location $environmentPath
try {
    & docker compose up -d postgresql mongodb
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to start PostgreSQL and MongoDB."
    }

    $postgresReady = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        & docker compose exec -T postgresql pg_isready -U alibou *> $null
        if ($LASTEXITCODE -eq 0) {
            $postgresReady = $true
            break
        }
        Start-Sleep -Seconds 2
    }
    if (-not $postgresReady) {
        throw "PostgreSQL did not become ready in time."
    }

    $mongoReady = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        $ping = & docker compose exec -T mongodb mongosh --quiet `
            --username admin --password admin --authenticationDatabase admin `
            --eval "db.adminCommand('ping').ok" 2>$null
        if ($LASTEXITCODE -eq 0 -and ($ping -join "").Trim() -eq "1") {
            $mongoReady = $true
            break
        }
        Start-Sleep -Seconds 2
    }
    if (-not $mongoReady) {
        throw "MongoDB did not become ready in time."
    }

    foreach ($database in @("worldcup_db", "world-cup-profiles")) {
        $exists = & docker compose exec -T postgresql psql `
            --username alibou --dbname postgres --tuples-only --no-align `
            --command "SELECT 1 FROM pg_database WHERE datname = '$database';"
        if ($LASTEXITCODE -ne 0) {
            throw "Could not check whether PostgreSQL database '$database' exists."
        }

        if (($exists -join "").Trim() -ne "1") {
            & docker compose exec -T postgresql createdb --username alibou $database
            if ($LASTEXITCODE -ne 0) {
                throw "Could not create PostgreSQL database '$database'."
            }
            Write-Host "Created PostgreSQL database $database"
        } else {
            Write-Host "Found PostgreSQL database $database"
        }
    }

    $analyticsPath = Join-Path $PSScriptRoot "wc-analytics.sql"
    $profilesPath = Join-Path $PSScriptRoot "wc-profiles.sql"
    $mongoPath = Join-Path $PSScriptRoot "mongo-init.js"

    & docker compose cp $analyticsPath "postgresql:/tmp/wc-analytics.sql"
    if ($LASTEXITCODE -ne 0) { throw "Could not copy the analytics schema into PostgreSQL." }
    & docker compose cp $profilesPath "postgresql:/tmp/wc-profiles.sql"
    if ($LASTEXITCODE -ne 0) { throw "Could not copy the profiles schema into PostgreSQL." }
    & docker compose cp $mongoPath "mongodb:/tmp/mongo-init.js"
    if ($LASTEXITCODE -ne 0) { throw "Could not copy the MongoDB initializer into MongoDB." }

    & docker compose exec -T postgresql psql --set ON_ERROR_STOP=1 `
        --username alibou --dbname worldcup_db --file /tmp/wc-analytics.sql
    if ($LASTEXITCODE -ne 0) { throw "Failed to initialize the worldcup_db schema." }

    & docker compose exec -T postgresql psql --set ON_ERROR_STOP=1 `
        --username alibou --dbname world-cup-profiles --file /tmp/wc-profiles.sql
    if ($LASTEXITCODE -ne 0) { throw "Failed to initialize the world-cup-profiles schema." }

    & docker compose exec -T mongodb mongosh --quiet `
        --username admin --password admin --authenticationDatabase admin `
        --file /tmp/mongo-init.js
    if ($LASTEXITCODE -ne 0) { throw "Failed to initialize or verify MongoDB collections." }

    $analyticsTables = @(
        "champion_stats", "champion_era_stats", "runnerup_stats",
        "runnerup_without_titles", "thirdplace_stats", "top3_stats",
        "top3_consistency_stats", "host_metrics", "host_top3_by_country",
        "scoring_corr_stats", "scoring_by_era", "structure_by_era",
        "teams_growth", "matches_growth", "worldcup_summary_stats",
        "yearly_summary", "highest_attendance", "highest_avg_attendance",
        "attendance_by_year", "avg_attendance_by_year", "attendance_by_host",
        "avg_attendance_by_host", "best_top_scorer", "top_scorer_goals",
        "team_statistics"
    )
    $createdAnalyticsTables = & docker compose exec -T postgresql psql `
        --username alibou --dbname worldcup_db --tuples-only --no-align `
        --command "SELECT tablename FROM pg_tables WHERE schemaname = 'public';"
    if ($LASTEXITCODE -ne 0) { throw "Could not verify analytics tables." }
    $missingAnalyticsTables = @(
        $analyticsTables | Where-Object { $_ -notin $createdAnalyticsTables }
    )
    if ($missingAnalyticsTables.Count -gt 0) {
        throw "Missing analytics tables: $($missingAnalyticsTables -join ', ')"
    }

    $profileTables = @("users", "profiles")
    $createdProfileTables = & docker compose exec -T postgresql psql `
        --username alibou --dbname world-cup-profiles --tuples-only --no-align `
        --command "SELECT tablename FROM pg_tables WHERE schemaname = 'public';"
    if ($LASTEXITCODE -ne 0) { throw "Could not verify profile tables." }
    $missingProfileTables = @(
        $profileTables | Where-Object { $_ -notin $createdProfileTables }
    )
    if ($missingProfileTables.Count -gt 0) {
        throw "Missing profile tables: $($missingProfileTables -join ', ')"
    }

    Write-Host "Database schemas and MongoDB collections are initialized and verified."
} finally {
    Pop-Location
}
