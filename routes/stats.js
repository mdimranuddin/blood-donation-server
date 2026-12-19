const express = require("express");
const { connectDB } = require("../config/db");
const { verifyJWT, verifyRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", verifyJWT, verifyRole("admin", "volunteer"), async (req, res) => {
  const db = await connectDB();

  const [totalUsers, totalRequests, funding] = await Promise.all([
    db.collection("user").countDocuments(),
    db.collection("donationRequests").countDocuments(),
    db
      .collection("funding")
      .aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }])
      .toArray(),
  ]);

  res.send({
    totalUsers,
    totalRequests,
    totalFunding: funding[0]?.total || 0,
  });
});

module.exports = router;
