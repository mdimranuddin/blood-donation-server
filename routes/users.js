const express = require("express");
const { connectDB } = require("../config/db");
const { verifyJWT, verifyRole } = require("../middleware/auth");

const router = express.Router();

async function collection() {
  const db = await connectDB();
  return db.collection("user");
}

router.get("/", verifyJWT, verifyRole("admin"), async (req, res) => {
  const col = await collection();
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
  const skip = (page - 1) * limit;

  const filter = {};
  if (["active", "blocked"].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const [items, total] = await Promise.all([
    col
      .find(filter, { projection: { name: 1, email: 1, image: 1, role: 1, status: 1 } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    col.countDocuments(filter),
  ]);

  res.send({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
});

router.patch("/status", verifyJWT, verifyRole("admin"), async (req, res) => {
  const { email, status } = req.body;

  if (!email || !["active", "blocked"].includes(status)) {
    return res.status(400).send({ message: "Email and a valid status are required" });
  }
  if (email === req.user.email) {
    return res.status(400).send({ message: "You cannot change your own status" });
  }

  const col = await collection();
  const result = await col.updateOne({ email }, { $set: { status } });
  if (result.matchedCount === 0) {
    return res.status(404).send({ message: "User not found" });
  }
  res.send({ message: `User is now ${status}` });
});

router.patch("/role", verifyJWT, verifyRole("admin"), async (req, res) => {
  const { email, role } = req.body;

  if (!email || !["volunteer", "admin"].includes(role)) {
    return res.status(400).send({ message: "Email and a valid role are required" });
  }
  if (email === req.user.email) {
    return res.status(400).send({ message: "You cannot change your own role" });
  }

  const col = await collection();
  const target = await col.findOne({ email });
  if (!target) {
    return res.status(404).send({ message: "User not found" });
  }
  if (role === "volunteer" && target.role !== "donor") {
    return res.status(400).send({ message: "Only a donor can become a volunteer" });
  }
  if (target.role === "admin") {
    return res.status(400).send({ message: "This user is already an admin" });
  }

  await col.updateOne({ email }, { $set: { role } });
  res.send({ message: `User is now ${role}` });
});

module.exports = router;
