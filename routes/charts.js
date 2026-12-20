const express = require("express");
const { connectDB } = require("../config/db");
const { verifyJWT, verifyRole } = require("../middleware/auth");

const router = express.Router();

const DAY = 24 * 60 * 60 * 1000;
const OFFSET = 6 * 60 * 60 * 1000;

function label(ms) {
  return new Date(ms).toISOString().slice(5, 10);
}

router.get("/", verifyJWT, verifyRole("admin", "volunteer"), async (req, res) => {
  try {
    const db = await connectDB();
    const since = new Date(Date.now() - 190 * DAY);
    const requests = await db
      .collection("donationRequests")
      .find({ createdAt: { $gte: since } }, { projection: { createdAt: 1 } })
      .toArray();

    const todayStart = Math.floor((Date.now() + OFFSET) / DAY) * DAY;

    const daily = Array.from({ length: 14 }, (_, i) => ({
      label: label(todayStart - (13 - i) * DAY),
      count: 0,
    }));

    const weekly = Array.from({ length: 8 }, (_, i) => ({
      label: label(todayStart - ((7 - i) * 7 + 6) * DAY),
      count: 0,
    }));

    const currentMonth = new Date(todayStart);
    const monthly = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth() - (5 - i), 1));
      return { label: d.toISOString().slice(0, 7), count: 0 };
    });

    for (const r of requests) {
      const t = new Date(r.createdAt).getTime() + OFFSET;
      const dayStart = Math.floor(t / DAY) * DAY;
      const diffDays = Math.round((todayStart - dayStart) / DAY);

      if (diffDays >= 0 && diffDays <= 13) daily[13 - diffDays].count += 1;
      if (diffDays >= 0 && diffDays <= 55) weekly[7 - Math.floor(diffDays / 7)].count += 1;

      const monthKey = new Date(t).toISOString().slice(0, 7);
      const month = monthly.find((m) => m.label === monthKey);
      if (month) month.count += 1;
    }

    res.send({ daily, weekly, monthly });
  } catch (error) {
    console.error("Chart data error:", error.message);
    res.status(500).send({ message: "Could not load chart data" });
  }
});

module.exports = router;
