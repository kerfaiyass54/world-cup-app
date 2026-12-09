const exhibition = db.getSiblingDB("wc_exihibit");
const predictionsDb = db.getSiblingDB("wc_predict");

const groupDefinitions = [
  { name: "A", teams: ["Mexico", "South Africa", "South Korea", "Czechia"] },
  { name: "B", teams: ["Canada", "Bosnia", "Qatar", "Switzerland"] },
  { name: "C", teams: ["Brazil", "Morocco", "Haiti", "Scotland"] },
  { name: "D", teams: ["USA", "Paraguay", "Australia", "Turkiye"] },
  { name: "E", teams: ["Germany", "Curacao", "Ivory Coast", "Ecuador"] },
  { name: "F", teams: ["Netherlands", "Japan", "Sweden", "Tunisia"] },
  { name: "G", teams: ["Belgium", "Egypt", "Iran", "New Zealand"] },
  { name: "H", teams: ["Spain", "Cape Verde", "Saudi Arabia", "Uruguay"] },
  { name: "I", teams: ["France", "Senegal", "Iraq", "Norway"] },
  { name: "J", teams: ["Argentina", "Algeria", "Austria", "Jordan"] },
  { name: "K", teams: ["Colombia", "DR Congo", "Portugal", "Uzbekistan"] },
  { name: "L", teams: ["England", "Croatia", "Ghana", "Panama"] },
];

const catalogAliases = {
  Bosnia: "Bosnia and Herzegovina",
  Turkiye: "Türkiye",
};

const teamNames = [
  ...new Set(groupDefinitions.flatMap((group) => group.teams)),
];
const teams = new Map(
  exhibition.teams
    .find({ name: { $in: teamNames.map((name) => catalogAliases[name] || name) } })
    .toArray()
    .map((team) => [team.name, team._id.toString()]),
);

for (const name of teamNames) {
  if (!teams.has(catalogAliases[name] || name)) {
    throw new Error(`Missing team '${catalogAliases[name] || name}' in wc_exihibit.teams`);
  }
}

function fixtures(teamIds, tournamentId, groupId) {
  const matches = [];
  for (let first = 0; first < teamIds.length; first += 1) {
    for (let second = first + 1; second < teamIds.length; second += 1) {
      matches.push({
        id: `${groupId}-${first + 1}-${second + 1}`,
        teamHomeId: teamIds[first],
        teamAwayId: teamIds[second],
        winnerTeamId: null,
        goalsHome: null,
        goalsAway: null,
        tournamentId,
        groupId,
        knockoutId: null,
        played: false,
      });
    }
  }
  return matches;
}

function makeTournament(user, tournamentId) {
  return {
    _id: tournamentId,
    email: user.email,
    startDate: ISODate("2026-12-20T00:00:00.000Z"),
    started: false,
    groups: groupDefinitions.map((definition) => {
      const groupId = `${tournamentId}-group-${definition.name}`;
      const teamIds = definition.teams.map((name) =>
        teams.get(catalogAliases[name] || name),
      );
      return {
        id: groupId,
        name: definition.name,
        teamIds,
        matches: fixtures(teamIds, tournamentId, groupId),
      };
    }),
    knockouts: [],
  };
}

function predictionGroups(seed) {
  return groupDefinitions.map((definition, groupIndex) => {
    const matches = [
      [0, 1],
      [2, 3],
      [0, 2],
      [1, 3],
      [0, 3],
      [1, 2],
    ].map(([homeIndex, awayIndex], matchIndex) => ({
      home: definition.teams[homeIndex],
      away: definition.teams[awayIndex],
      homeScore: (seed + groupIndex + matchIndex) % 4,
      awayScore: (seed + groupIndex + matchIndex + 1) % 3,
    }));

    return {
      name: definition.name,
      teams: definition.teams,
      matches,
    };
  });
}

function predictionBracket(seed) {
  let teamNames = groupDefinitions.flatMap((group, index) =>
    index < 8 ? group.teams.slice(0, 3) : group.teams.slice(0, 2),
  );
  teamNames = teamNames.slice(0, 32);
  let nextId = 81;
  const rounds = [];

  while (teamNames.length > 1) {
    const matches = [];
    const winners = [];
    for (let index = 0; index < teamNames.length; index += 2) {
      const homeScore = (seed + index) % 4;
      let awayScore = (seed + index + 1) % 4;
      if (homeScore === awayScore) {
        awayScore = (awayScore + 1) % 4;
      }
      const homeTeam = teamNames[index];
      const awayTeam = teamNames[index + 1];
      const winner = homeScore > awayScore ? homeTeam : awayTeam;
      matches.push({
        id: nextId,
        homeTeam,
        awayTeam,
        homeScore,
        awayScore,
      });
      nextId += 1;
      winners.push(winner);
    }
    rounds.push(matches);
    teamNames = winners;
  }

  return {
    round32: rounds[0],
    round16: rounds[1],
    quarterFinals: rounds[2],
    semiFinals: rounds[3],
    final: rounds[4],
  };
}

const demoUsers = [
  {
    email: "demo.alex@example.test",
    tournamentId: "demo-tournament-alex",
    seed: 1,
  },
  {
    email: "demo.samira@example.test",
    tournamentId: "demo-tournament-samira",
    seed: 2,
  },
];

predictionsDb.predictions.createIndex(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: "string" } } },
);

for (const user of demoUsers) {
  const tournament = makeTournament(user, user.tournamentId);
  const tournamentResult = exhibition.tournaments.updateOne(
    { _id: tournament._id },
    { $setOnInsert: tournament },
    { upsert: true },
  );

  const bracket = predictionBracket(user.seed);
  const finalMatch = bracket.final[0];
  const semifinal = bracket.semiFinals[0];
  const prediction = {
    _id: `demo-prediction-${user.email.split("@")[0].replace(".", "-")}`,
    email: user.email,
    champion:
      finalMatch.homeScore > finalMatch.awayScore
        ? finalMatch.homeTeam
        : finalMatch.awayTeam,
    thirdPlace:
      semifinal.homeScore > semifinal.awayScore
        ? semifinal.awayTeam
        : semifinal.homeTeam,
    groupsJson: JSON.stringify(predictionGroups(user.seed)),
    bracketJson: JSON.stringify(bracket),
    createdAt: ISODate("2026-12-09T00:00:00.000Z").toISOString(),
  };
  const predictionResult = predictionsDb.predictions.updateOne(
    { email: user.email },
    { $setOnInsert: prediction },
    { upsert: true },
  );

  const tournamentCount = exhibition.tournaments.countDocuments({
    email: user.email,
  });
  const savedPrediction = predictionsDb.predictions.findOne({
    email: user.email,
  });
  if (tournamentCount < 1 || !savedPrediction) {
    throw new Error(`Failed to verify sample data for ${user.email}`);
  }

  print(
    `${user.email}: tournament ${tournamentResult.upsertedCount ? "inserted" : "already exists"}, ` +
      `prediction ${predictionResult.upsertedCount ? "inserted" : "already exists"}`,
  );
}

print("Verified demo tournaments and predictions.");
