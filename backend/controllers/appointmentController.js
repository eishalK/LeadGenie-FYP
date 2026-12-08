
const Appointment = require("../models/Appointment");

// ==========================================
// SHARED DATE & TIME VALIDATION
// ==========================================

const normalizeDate = (date) => {
  if (typeof date !== "string") return "";
  return date.split("T")[0];
};

const validateAppointmentDateTime = ({
  date,
  timeSlot,
  scheduledAt,
  timezoneOffsetMinutes,
}) => {
  if (!date || !timeSlot || !scheduledAt) {
    return "Please provide a valid appointment date and time.";
  }

  // Validate date format.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return "Invalid appointment date.";
  }

  // Validate 12-hour time format.
  const match = timeSlot.match(
    /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i
  );

  if (!match) {
    return "Invalid time format. Use a format such as 3:45 PM.";
  }

  let [, hours, minutes, period] = match;

  hours = Number(hours);
  minutes = Number(minutes);
  period = period.toUpperCase();

  if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) {
    return "Invalid appointment time.";
  }

  // Validate calendar date.
  const [year, month, day] = date.split("-").map(Number);

  const dateCheck = new Date(
    Date.UTC(year, month - 1, day)
  );

  if (
    dateCheck.getUTCFullYear() !== year ||
    dateCheck.getUTCMonth() + 1 !== month ||
    dateCheck.getUTCDate() !== day
  ) {
    return "Invalid appointment date.";
  }

  // Convert 12-hour time into 24-hour time.
  let expectedHour = hours % 12;

  if (period === "PM") {
    expectedHour += 12;
  }

  // Validate timezone offset.
  if (
    !Number.isInteger(timezoneOffsetMinutes) ||
    timezoneOffsetMinutes < -840 ||
    timezoneOffsetMinutes > 840
  ) {
    return "Invalid timezone information.";
  }

  // Parse the actual appointment timestamp.
  const appointmentDateTime = new Date(scheduledAt);

  if (Number.isNaN(appointmentDateTime.getTime())) {
    return "Invalid appointment timestamp.";
  }

  // Calculate the expected UTC timestamp from the user's
  // local date, time, and timezone offset.
  const expectedTimestamp =
    Date.UTC(
      year,
      month - 1,
      day,
      expectedHour,
      minutes
    ) +
    timezoneOffsetMinutes * 60000;

  // Ensure the submitted timestamp matches the selected
  // local appointment date and time.
  if (
    appointmentDateTime.getTime() !== expectedTimestamp
  ) {
    return "Appointment date and time do not match.";
  }

  // Reject appointments that have already passed.
  if (appointmentDateTime.getTime() <= Date.now()) {
    return "This appointment time has already passed. Please select a future time.";
  }

  return null;
};


// ==========================================
// PRIVATE CONTROLLERS (BUSINESS OWNER)
// ==========================================

// Get owner appointments.
const getOwnerAppointments = async (req, res) => {
  try {
    const ownerId = req.user._id || req.user.id;
    const { date } = req.query;

    const query = { ownerId };

    if (date) {
      query.date = date;
    }

    const appointments = await Appointment.find(query)
      .sort({ timeSlot: 1 });

    res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    console.error("Get Appointments Error:", err);

    res.status(500).json({
      success: false,
      error: err.message,
      message: err.message,
    });
  }
};


// Create appointment manually by business owner.
const createOwnerAppointment = async (req, res) => {
  try {
    const ownerId = req.user._id || req.user.id;

    const {
      clientName,
      clientEmail,
      date,
      timeSlot,
      scheduledAt,
      timezoneOffsetMinutes,
      meetingType,
      duration,
      platform,
    } = req.body;

    if (
      !clientName?.trim() ||
      !clientEmail?.trim() ||
      !date ||
      !timeSlot
    ) {
      return res.status(400).json({
        success: false,
        error: "Please fill in all required fields.",
        message: "Please fill in all required fields.",
      });
    }

    const cleanDate = normalizeDate(date);

    // Validate date and time before saving.
    const validationError = validateAppointmentDateTime({
      date: cleanDate,
      timeSlot: timeSlot.trim(),
      scheduledAt,
      timezoneOffsetMinutes,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        error: validationError,
        message: validationError,
      });
    }

    // Check whether the slot is already booked.
    // Cancelled appointments do not block availability.
    const existing = await Appointment.findOne({
      ownerId,
      date: cleanDate,
      timeSlot: timeSlot.trim(),
      status: { $ne: "Cancelled" },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        error: "This time slot is already booked.",
        message: "This time slot is already booked.",
      });
    }

    const newAppointment = await Appointment.create({
      ownerId,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      date: cleanDate,
      timeSlot: timeSlot.trim(),
      meetingType: meetingType || "Strategy Call",
      duration: duration || "30 min",
      platform: platform || "Video Meeting",
      status: "Confirmed",
    });

    res.status(201).json({
      success: true,
      appointment: newAppointment,
    });
  } catch (err) {
    console.error("Create Appointment Error:", err);

    res.status(500).json({
      success: false,
      error: err.message,
      message: err.message,
    });
  }
};


// Delete appointment.
const deleteOwnerAppointment = async (req, res) => {
  try {
    const ownerId = req.user._id || req.user.id;

    const appointment = await Appointment.findOne({
      _id: req.params.id,
      ownerId,
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: "Appointment not found.",
        message: "Appointment not found.",
      });
    }

    await appointment.deleteOne();

    res.status(200).json({
      success: true,
      message: "Appointment cancelled.",
    });
  } catch (err) {
    console.error("Delete Appointment Error:", err);

    res.status(500).json({
      success: false,
      error: err.message,
      message: err.message,
    });
  }
};


// Update appointment status.
const updateAppointmentStatus = async (req, res) => {
  try {
    const ownerId = req.user._id || req.user.id;
    const { status } = req.body;

    const validStatuses = [
      "Confirmed",
      "Pending",
      "Cancelled",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: "Invalid status value.",
        message: "Invalid status value.",
      });
    }

    const updatedAppointment = await Appointment.findOneAndUpdate(
      {
        _id: req.params.id,
        ownerId,
      },
      { status },
      { new: true }
    );

    if (!updatedAppointment) {
      return res.status(404).json({
        success: false,
        error: "Appointment not found.",
        message: "Appointment not found.",
      });
    }

    res.status(200).json({
      success: true,
      appointment: updatedAppointment,
    });
  } catch (err) {
    console.error("Update Status Error:", err);

    res.status(500).json({
      success: false,
      error: err.message,
      message: err.message,
    });
  }
};


// ==========================================
// PUBLIC CONTROLLERS (EXTERNAL LEADS)
// ==========================================

// Get public appointments for a particular date.
const getPublicAppointments = async (req, res) => {
  try {
    const { ownerId } = req.params;
    const { date } = req.query;

    const cleanDate = normalizeDate(date);

    if (!cleanDate) {
      return res.status(400).json({
        success: false,
        error: "Please provide a valid date.",
        message: "Please provide a valid date.",
      });
    }

    const appointments = await Appointment.find({
      ownerId,
      date: cleanDate,
    }).sort({ timeSlot: 1 });

    res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    console.error("Get Public Appointments Error:", err);

    res.status(500).json({
      success: false,
      error: err.message,
      message: err.message,
    });
  }
};


// Create appointment through public booking page.
const createPublicAppointment = async (req, res) => {
  try {
    const { ownerId } = req.params;

    const {
      clientName,
      clientEmail,
      date,
      timeSlot,
      scheduledAt,
      timezoneOffsetMinutes,
      meetingType,
      duration,
      platform,
    } = req.body;

    if (
      !clientName?.trim() ||
      !clientEmail?.trim() ||
      !date ||
      !timeSlot
    ) {
      return res.status(400).json({
        success: false,
        error: "Please fill in all required fields.",
        message: "Please fill in all required fields.",
      });
    }

    const cleanDate = normalizeDate(date);

    // Validate the appointment before saving.
    const validationError = validateAppointmentDateTime({
      date: cleanDate,
      timeSlot: timeSlot.trim(),
      scheduledAt,
      timezoneOffsetMinutes,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        error: validationError,
        message: validationError,
      });
    }

    // Check existing active bookings.
    const existingBooking = await Appointment.findOne({
      ownerId,
      date: cleanDate,
      timeSlot: timeSlot.trim(),
      status: { $ne: "Cancelled" },
    });

    if (existingBooking) {
      return res.status(400).json({
        success: false,
        error: "This time slot has already been booked.",
        message: "This time slot has already been booked.",
      });
    }

    const newAppointment = await Appointment.create({
      ownerId,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      date: cleanDate,
      timeSlot: timeSlot.trim(),
      meetingType: meetingType || "Strategy Call",
      duration: duration || "30 min",
      platform: platform || "Video Meeting",
      status: "Confirmed",
    });

    res.status(201).json({
      success: true,
      appointment: newAppointment,
    });
  } catch (err) {
    console.error("Create Public Appointment Error:", err);

    res.status(500).json({
      success: false,
      error: err.message,
      message: err.message,
    });
  }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  getOwnerAppointments,
  createOwnerAppointment,
  deleteOwnerAppointment,
  updateAppointmentStatus,
  getPublicAppointments,
  createPublicAppointment,
};
