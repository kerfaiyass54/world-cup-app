# Database demo data

These seed records are associated by email with two local demo accounts created
in the Keycloak realm `world-cup`:

- `demo.alex@example.test`
- `demo.samira@example.test`

Each account has a tournament in `wc_exihibit.tournaments` and a prediction in
`wc_predict.predictions`. The seed uses the tournament, group, match, and prediction
field types used by the exhibition and prediction services. It references the
existing team records, and inserts records only when the corresponding seed record
is missing.

After starting the environment and creating the demo users in Keycloak, run from
the repository root in PowerShell:

```powershell
.\wc-app-db\seed\seed-demo-data.ps1
```

The script can be rerun safely; it preserves existing records and checks that every
demo user has tournament and prediction data.
