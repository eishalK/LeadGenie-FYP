const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware"); 
const {
  getOwnerAppointments,
  createOwnerAppointment,
  deleteOwnerAppointment,
  updateAppointmentStatus,
  getPublicAppointments,
  createPublicAppointment,
} = require("../controllers/appointmentController");

// Private routes (Business Owner) 
router.get("/", auth, getOwnerAppointments);
router.post("/", auth, createOwnerAppointment);
router.patch("/:id/status", auth, updateAppointmentStatus);
router.delete("/:id", auth, deleteOwnerAppointment);

// Public routes (External Leads)
router.get("/public/:ownerId", getPublicAppointments);
router.post("/public/:ownerId", createPublicAppointment);

module.exports = router;