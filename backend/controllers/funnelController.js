const Funnel = require("../models/Funnel");
const Customer = require("../models/Customer");

// Helper to create a URL-friendly slug
const generateSlug = (title) => {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `${base}-${Date.now().toString(36)}`;
};

// ==========================================
// PRIVATE CONTROLLERS (Business Owner)
// ==========================================

const getUserFunnels = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const funnels = await Funnel.find({ userId }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, funnels });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createFunnel = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { title, template, headline, subheadline, ctaText } = req.body;

    if (!title || !headline) {
      return res.status(400).json({ message: "Title and headline are required." });
    }

    const slug = generateSlug(title);

    const funnel = await Funnel.create({
      userId,
      title,
      slug,
      template: template || "Modern Hero Matrix Layout",
      headline,
      subheadline: subheadline || "",
      ctaText: ctaText || "Get Instant Access",
    });

    res.status(201).json({ success: true, funnel });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateFunnel = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const funnel = await Funnel.findOneAndUpdate(
      { _id: req.params.id, userId },
      req.body,
      { new: true }
    );

    if (!funnel) {
      return res.status(404).json({ message: "Funnel not found." });
    }

    res.status(200).json({ success: true, funnel });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteFunnel = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const funnel = await Funnel.findOneAndDelete({ _id: req.params.id, userId });

    if (!funnel) {
      return res.status(404).json({ message: "Funnel not found." });
    }

    res.status(200).json({ success: true, message: "Funnel deleted." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ==========================================
// PUBLIC CONTROLLERS (Landing Page Visitors)
// ==========================================

// 1. Load public landing page & increment visit counter
const getPublicFunnelBySlug = async (req, res) => {
  try {
    const funnel = await Funnel.findOneAndUpdate(
      { slug: req.params.slug, isPublished: true },
      { $inc: { visits: 1 } },
      { new: true }
    );

    if (!funnel) {
      return res.status(404).json({ message: "Landing page not found." });
    }

    res.status(200).json({ success: true, funnel });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 2. Capture lead from landing page -> Save to Customer CRM + Increment conversions
const submitFunnelLead = async (req, res) => {
  try {
    const { name, email, phone, company } = req.body;

    if (!name || !email) {
      return res.status(400).json({ message: "Name and email are required." });
    }

    const funnel = await Funnel.findOne({ slug: req.params.slug, isPublished: true });
    if (!funnel) {
      return res.status(404).json({ message: "Landing page not found." });
    }

    // Create or update lead in the owner's CRM (Customer model)
    await Customer.findOneAndUpdate(
      { userId: funnel.userId, email: email.toLowerCase().trim() },
      {
        userId: funnel.userId,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        phone: phone || "",
        company: company || "",
        notes: `Captured via Funnel: ${funnel.title}`,
      },
      { upsert: true, new: true }
    );

    // Increment conversion count on the funnel
    funnel.conversions += 1;
    await funnel.save();

    res.status(201).json({ success: true, message: "Lead captured successfully!" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getUserFunnels,
  createFunnel,
  updateFunnel,
  deleteFunnel,
  getPublicFunnelBySlug,
  submitFunnelLead,
};