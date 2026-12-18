const express = require("express");
const { ObjectId } = require("mongodb");
const { connectDB } = require("../config/db");
const { verifyJWT, verifyRole, verifyActive } = require("../middleware/auth");

const router = express.Router();
const STATUSES = ["pending", "inprogress", "done", "canceled"];

async function collection() {
  const db = await connectDB();
  return db.collection("donationRequests");
}

function toObjectId(id) {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

async function paginatedList(filter, query) {
  const col = await collection();
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 10, 1), 50);
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    col.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).toArray(),
    col.countDocuments(filter),
  ]);

  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}

function statusFilter(base, query) {
  if (STATUSES.includes(query.status)) {
    return { ...base, donationStatus: query.status };
  }
  return base;
}

router.get("/public", async (req, res) => {
  const filter = { donationStatus: "pending" };
  res.send(await paginatedList(filter, req.query));
});

router.get("/my", verifyJWT, async (req, res) => {
  const filter = statusFilter({ requesterEmail: req.user.email }, req.query);
  res.send(await paginatedList(filter, req.query));
});

router.get("/", verifyJWT, verifyRole("admin", "volunteer"), async (req, res) => {
  const filter = statusFilter({}, req.query);
  res.send(await paginatedList(filter, req.query));
});

router.post("/", verifyJWT, verifyActive, async (req, res) => {
  const fields = [
    "recipientName",
    "recipientDistrict",
    "recipientUpazila",
    "hospitalName",
    "addressLine",
    "bloodGroup",
    "donationDate",
    "donationTime",
    "requestMessage",
  ];

  for (const field of fields) {
    if (!req.body[field]) {
      return res.status(400).send({ message: `${field} is required` });
    }
  }

  const doc = { createdAt: new Date() };
  fields.forEach((field) => (doc[field] = req.body[field]));
  doc.requesterName = req.user.name;
  doc.requesterEmail = req.user.email;
  doc.donationStatus = "pending";
  doc.donor = null;

  const col = await collection();
  const result = await col.insertOne(doc);
  res.status(201).send({ insertedId: result.insertedId });
});

router.get("/:id", verifyJWT, async (req, res) => {
  const _id = toObjectId(req.params.id);
  if (!_id) return res.status(400).send({ message: "Invalid id" });

  const col = await collection();
  const request = await col.findOne({ _id });
  if (!request) return res.status(404).send({ message: "Request not found" });
  res.send(request);
});

router.patch("/:id", verifyJWT, verifyActive, async (req, res) => {
  const _id = toObjectId(req.params.id);
  if (!_id) return res.status(400).send({ message: "Invalid id" });

  const col = await collection();
  const request = await col.findOne({ _id });
  if (!request) return res.status(404).send({ message: "Request not found" });

  const isOwner = request.requesterEmail === req.user.email;
  if (!isOwner && req.user.role !== "admin") {
    return res.status(403).send({ message: "Forbidden access" });
  }

  const editable = [
    "recipientName",
    "recipientDistrict",
    "recipientUpazila",
    "hospitalName",
    "addressLine",
    "bloodGroup",
    "donationDate",
    "donationTime",
    "requestMessage",
  ];
  const updates = {};
  editable.forEach((field) => {
    if (req.body[field]) updates[field] = req.body[field];
  });

  await col.updateOne({ _id }, { $set: updates });
  res.send({ message: "Request updated" });
});

router.patch("/:id/donate", verifyJWT, verifyActive, async (req, res) => {
  const _id = toObjectId(req.params.id);
  if (!_id) return res.status(400).send({ message: "Invalid id" });

  const col = await collection();
  const result = await col.updateOne(
    { _id, donationStatus: "pending" },
    {
      $set: {
        donationStatus: "inprogress",
        donor: { name: req.user.name, email: req.user.email },
      },
    }
  );

  if (result.matchedCount === 0) {
    return res.status(400).send({ message: "This request is no longer pending" });
  }
  res.send({ message: "Donation confirmed" });
});

router.patch("/:id/status", verifyJWT, async (req, res) => {
  const _id = toObjectId(req.params.id);
  if (!_id) return res.status(400).send({ message: "Invalid id" });

  const { status } = req.body;
  if (!["done", "canceled"].includes(status)) {
    return res.status(400).send({ message: "Status must be done or canceled" });
  }

  const col = await collection();
  const request = await col.findOne({ _id });
  if (!request) return res.status(404).send({ message: "Request not found" });

  const isOwner = request.requesterEmail === req.user.email;
  const isStaff = ["admin", "volunteer"].includes(req.user.role);
  if (!isOwner && !isStaff) {
    return res.status(403).send({ message: "Forbidden access" });
  }

  if (request.donationStatus !== "inprogress") {
    return res.status(400).send({ message: "Only inprogress requests can be changed" });
  }

  await col.updateOne({ _id }, { $set: { donationStatus: status } });
  res.send({ message: "Status updated" });
});

router.delete("/:id", verifyJWT, async (req, res) => {
  const _id = toObjectId(req.params.id);
  if (!_id) return res.status(400).send({ message: "Invalid id" });

  const col = await collection();
  const request = await col.findOne({ _id });
  if (!request) return res.status(404).send({ message: "Request not found" });

  const isOwner = request.requesterEmail === req.user.email;
  if (!isOwner && req.user.role !== "admin") {
    return res.status(403).send({ message: "Forbidden access" });
  }

  await col.deleteOne({ _id });
  res.send({ message: "Request deleted" });
});

module.exports = router;
