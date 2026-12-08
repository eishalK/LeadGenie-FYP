const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const {
  getUserFunnels,
  createFunnel,
  updateFunnel,
  deleteFunnel,
  getPublicFunnelBySlug,
  submitFunnelLead,
} = require("../controllers/funnelController");

// Private routes (Dashboard)
router.get("/", auth, getUserFunnels);
router.post("/", auth, createFunnel);
router.put("/:id", auth, updateFunnel);
router.delete("/:id", auth, deleteFunnel);

// Public routes (External Landing Page)
router.get("/public/:slug", getPublicFunnelBySlug);
router.post("/public/:slug/lead", submitFunnelLead);

module.exports = router;