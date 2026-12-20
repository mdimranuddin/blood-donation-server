const express = require("express");
const Stripe = require("stripe");
const { connectDB } = require("../config/db");
const { verifyJWT } = require("../middleware/auth");

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function collection() {
  const db = await connectDB();
  return db.collection("funding");
}

router.get("/", verifyJWT, async (req, res) => {
  const col = await collection();
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    col
      .find({}, { projection: { name: 1, amount: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    col.countDocuments(),
  ]);

  res.send({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
});

router.post("/checkout", verifyJWT, async (req, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount < 1 || amount > 10000) {
    return res.status(400).send({ message: "Amount must be between 1 and 10000 dollars" });
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: Math.round(amount * 100),
            product_data: { name: "HEMORA funding" },
          },
        },
      ],
      metadata: { email: req.user.email, name: req.user.name },
      success_url: `${process.env.CLIENT_URL}/funding?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL}/funding?canceled=true`,
    });

    res.send({ url: session.url });
  } catch (error) {
    console.error("Stripe checkout error:", error.message);
    res.status(500).send({ message: "Could not start the payment" });
  }
});

router.post("/confirm", verifyJWT, async (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) {
    return res.status(400).send({ message: "sessionId is required" });
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.metadata?.email !== req.user.email) {
      return res.status(403).send({ message: "Forbidden access" });
    }
    if (session.payment_status !== "paid") {
      return res.status(400).send({ message: "Payment is not completed" });
    }

    const col = await collection();
    await col.updateOne(
      { sessionId },
      {
        $setOnInsert: {
          sessionId,
          name: req.user.name,
          email: req.user.email,
          amount: session.amount_total / 100,
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    res.send({ message: "Thank you for your funding" });
  } catch (error) {
    console.error("Stripe confirm error:", error.message);
    res.status(400).send({ message: "Could not verify the payment" });
  }
});

module.exports = router;
