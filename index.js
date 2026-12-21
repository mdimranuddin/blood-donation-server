require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { connectDB } = require("./config/db");
const { verifyJWT } = require("./middleware/auth");

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:3000" }));
app.use(express.json());

connectDB().catch((error) => console.error("MongoDB connection failed:", error.message));

app.get("/", (req, res) => {
  res.send("Blood Donation server is running");
});

app.get("/api/me", verifyJWT, (req, res) => {
  res.send(req.user);
});

app.use("/api/donation-requests", require("./routes/donationRequests"));
app.use("/api/stats/charts", require("./routes/charts"));
app.use("/api/stats", require("./routes/stats"));
app.use("/api/users", require("./routes/users"));
app.use("/api/funding", require("./routes/funding"));
app.use("/api/chatbot", require("./routes/chatbot"));
app.use("/api/donors", require("./routes/donors"));

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

module.exports = app;
