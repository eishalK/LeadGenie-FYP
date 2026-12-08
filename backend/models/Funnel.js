const mongoose = require("mongoose");

const funnelSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Funnel title is required"],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    template: {
      type: String,
      default: "Modern Hero Matrix Layout",
    },
    // Public Landing Page Content
    headline: {
      type: String,
      required: [true, "Headline is required"],
      trim: true,
    },
    subheadline: {
      type: String,
      default: "",
      trim: true,
    },
    ctaText: {
      type: String,
      default: "Get Instant Access",
      trim: true,
    },
    // Metrics shown on your Funnels & Pages dashboard
    visits: {
      type: Number,
      default: 0,
    },
    conversions: {
      type: Number,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Funnel || mongoose.model("Funnel", funnelSchema);