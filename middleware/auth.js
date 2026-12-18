const { connectDB } = require("../config/db");

let jwks;

async function getJwks() {
  if (!jwks) {
    const { createRemoteJWKSet } = await import("jose");
    jwks = createRemoteJWKSet(new URL(`${process.env.CLIENT_URL}/api/auth/jwks`));
  }
  return jwks;
}

async function verifyJWT(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).send({ message: "Unauthorized access" });
    }

    const token = header.split(" ")[1];
    const { jwtVerify } = await import("jose");
    const { payload } = await jwtVerify(token, await getJwks(), {
      issuer: process.env.CLIENT_URL,
      audience: process.env.CLIENT_URL,
    });

    const db = await connectDB();
    const user = await db.collection("user").findOne({ email: payload.email });
    if (!user) {
      return res.status(401).send({ message: "Unauthorized access" });
    }

    req.user = {
      email: user.email,
      name: user.name,
      role: user.role || "donor",
      status: user.status || "active",
    };
    next();
  } catch (error) {
    return res.status(401).send({ message: "Unauthorized access" });
  }
}

function verifyRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).send({ message: "Forbidden access" });
    }
    next();
  };
}

function verifyActive(req, res, next) {
  if (req.user.status !== "active") {
    return res.status(403).send({ message: "Your account is blocked" });
  }
  next();
}

module.exports = { verifyJWT, verifyRole, verifyActive };
