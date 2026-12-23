require("dotenv").config();
const { MongoClient } = require("mongodb");

async function run() {
  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    await client.connect();
    const db = client.db("blood-donation");
    const collections = await db.listCollections().toArray();
    const names = collections.map((c) => c.name).filter((n) => n.toLowerCase().includes("jwk"));

    if (names.length === 0) {
      console.log("No jwks collection found");
      return;
    }

    for (const name of names) {
      const result = await db.collection(name).deleteMany({});
      console.log(`Cleared ${result.deletedCount} key(s) from "${name}"`);
    }
  } finally {
    await client.close();
  }
}

run();
