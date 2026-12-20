require("dotenv").config();
const { MongoClient } = require("mongodb");

async function run() {
  const email = process.argv[2];
  if (!email) {
    console.log("Usage: node scripts/make-admin.js <email>");
    process.exit(1);
  }

  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    await client.connect();
    const result = await client
      .db("blood-donation")
      .collection("user")
      .updateOne({ email }, { $set: { role: "admin" } });

    if (result.matchedCount === 0) {
      console.log("No user found with that email");
    } else {
      console.log(`${email} is now an admin`);
    }
  } finally {
    await client.close();
  }
}

run();
