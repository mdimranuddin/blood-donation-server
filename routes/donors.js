const express = require("express");
const { connectDB } = require("../config/db");

const router = express.Router();
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

router.get("/search", async (req, res) => {
  const { bloodGroup, district, upazila } = req.query;

  if (!BLOOD_GROUPS.includes(bloodGroup) || !district || !upazila) {
    return res.status(400).send({ message: "Blood group, district and upazila are required" });
  }

  try {
    const db = await connectDB();
    const items = await db
      .collection("user")
      .find(
        {
          bloodGroup,
          district: String(district),
          upazila: String(upazila),
          status: { $ne: "blocked" },
        },
        { projection: { name: 1, email: 1, image: 1, bloodGroup: 1, district: 1, upazila: 1 } }
      )
      .limit(50)
      .toArray();

    res.send({ items });
  } catch (error) {
    console.error("Donor search error:", error.message);
    res.status(500).send({ message: "Could not search donors" });
  }
});

module.exports = router;
