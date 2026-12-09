$composeFile = [System.IO.Path]::GetFullPath(
    (Join-Path $PSScriptRoot "..\..\wc-app-environment\docker-compose.yml")
)
$seedFile = Join-Path $PSScriptRoot "mongo-demo-data.js"

& docker compose -f $composeFile cp $seedFile "mongodb:/tmp/mongo-demo-data.js"
if ($LASTEXITCODE -ne 0) {
    throw "Could not copy the demo data seed into MongoDB."
}

& docker compose -f $composeFile exec -T mongodb mongosh --quiet `
    --username admin --password admin --authenticationDatabase admin `
    --file /tmp/mongo-demo-data.js
if ($LASTEXITCODE -ne 0) {
    throw "Could not seed or verify demo tournament and prediction data."
}
