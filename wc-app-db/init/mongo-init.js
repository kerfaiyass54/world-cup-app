const databases = [
  { name: "wc_exihibit", collections: ["teams", "tournaments"] },
  { name: "wc_predict", collections: ["predictions"] },
];

for (const { name, collections } of databases) {
  const target = db.getSiblingDB(name);
  const existing = new Set(target.getCollectionNames());

  for (const collection of collections) {
    if (!existing.has(collection)) {
      target.createCollection(collection);
      print(`Created ${name}.${collection}`);
    } else {
      print(`Found ${name}.${collection}`);
    }
  }

  const missing = collections.filter(
    (collection) => !target.getCollectionNames().includes(collection),
  );
  if (missing.length > 0) {
    throw new Error(`Failed to create ${name} collections: ${missing.join(", ")}`);
  }
}
