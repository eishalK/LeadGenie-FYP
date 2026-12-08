const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true, // Isolates data per business owner
    },
    clientName: { type: String, required: true },
    clientEmail: { type: String, required: true },
    date: { type: String, required: true }, // Format: "YYYY-MM-DD"
    timeSlot: { type: String, required: true }, // e.g., "2:00 PM"
    meetingType: { type: String, default: "Strategy Call" },
    duration: { type: String, default: "30 min" },
    platform: { type: String, default: "Video Meeting" },
    status: {
      type: String,
      enum: ["Confirmed", "Pending", "Cancelled"],
      default: "Confirmed",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Appointment", appointmentSchema);