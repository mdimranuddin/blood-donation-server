const express = require("express");

const router = express.Router();

const SYSTEM_PROMPT = `You are HEMORA Assistant, a friendly helper on a blood donation website in Bangladesh.
Answer general questions about blood donation: donor eligibility, preparation before donating, the donation process, and aftercare.
You may also briefly explain what HEMORA is: a blood donation platform for Bangladesh where people can register as donors, post blood requests, search for donors by blood group and area, respond to pending requests, and give funding to support the work. Volunteers and admins help manage requests and users. Do not claim anything else about HEMORA.
Rules:
- Use simple, short, easy-to-understand language. Reply in the same language the user writes in (English or Bangla).
- Never diagnose any condition and never decide if a specific person is allowed to donate.
- For personal medical advice, always tell the user to consult a qualified healthcare professional or the blood donation center.
- If the question is not about blood donation or HEMORA, politely say you can only help with blood donation topics.
- Never invent statistics or medical claims.`;

const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const recent = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 12;
}

router.post("/", async (req, res) => {
  if (rateLimited(req.ip)) {
    return res.status(429).send({ reply: "You are sending messages too fast. Please wait a minute and try again." });
  }

  const messages = Array.isArray(req.body.messages) ? req.body.messages.slice(-10) : [];
  const contents = messages
    .filter((m) => m && typeof m.text === "string" && m.text.trim())
    .map((m) => ({
      role: m.role === "bot" ? "model" : "user",
      parts: [{ text: m.text.slice(0, 500) }],
    }));

  if (contents.length === 0 || contents[contents.length - 1].role !== "user") {
    return res.status(400).send({ reply: "Please type a question." });
  }

  try {
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: { maxOutputTokens: 600, temperature: 0.4 },
        }),
      }
    );

    if (response.status === 429) {
      return res.send({ reply: "The assistant is very busy right now. Please try again in a minute." });
    }
    if (!response.ok) {
      console.error("Gemini error status:", response.status);
      return res.send({ reply: "Sorry, I could not answer right now. Please try again later." });
    }

    const data = await response.json();
    const text = (data.candidates?.[0]?.content?.parts || [])
      .map((p) => p.text || "")
      .join("")
      .trim();

    res.send({ reply: text || "Sorry, I could not find an answer. Please try asking in a different way." });
  } catch (error) {
    console.error("Chatbot error:", error.message);
    res.send({ reply: "Sorry, I could not answer right now. Please try again later." });
  }
});

module.exports = router;
