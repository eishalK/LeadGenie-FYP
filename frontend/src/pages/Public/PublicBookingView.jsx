
import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";

import { CheckCircle2 } from "lucide-react";

import toast from "react-hot-toast";
import axios from "axios";


// ==========================================
// AVAILABLE TIME SLOTS
// ==========================================

const PRESET_SLOTS = [
  "11:00 AM",
  "11:30 AM",
  "1:00 PM",
  "1:30 PM",
  "2:00 PM",
  "2:30 PM",
  "3:00 PM",
];


// ==========================================
// HELPER FUNCTIONS
// ==========================================

// Get today's date using local timezone.
const getLocalDateString = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};


// Convert a 12-hour time string into a local Date object.
const getAppointmentDateTime = (date, time) => {
  if (!date || !time) return null;

  const match = time.match(
    /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i
  );

  if (!match) return null;

  let [, hours, minutes, period] = match;

  hours = Number(hours);
  minutes = Number(minutes);
  period = period.toUpperCase();

  if (
    hours < 1 ||
    hours > 12 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  // Convert to 24-hour format.
  let convertedHours = hours % 12;

  if (period === "PM") {
    convertedHours += 12;
  }

  const [year, month, day] = date.split("-").map(Number);

  const appointmentDateTime = new Date(
    year,
    month - 1,
    day,
    convertedHours,
    minutes,
    0,
    0
  );

  // Validate selected date.
  if (
    appointmentDateTime.getFullYear() !== year ||
    appointmentDateTime.getMonth() !== month - 1 ||
    appointmentDateTime.getDate() !== day
  ) {
    return null;
  }

  return appointmentDateTime;
};


// Check whether an appointment time has passed.
const isTimeSlotInPast = (date, time) => {
  const appointmentDateTime = getAppointmentDateTime(
    date,
    time
  );

  if (!appointmentDateTime) return true;

  return appointmentDateTime.getTime() <= Date.now();
};


// ==========================================
// PUBLIC BOOKING VIEW
// ==========================================

const PublicBookingView = () => {
  const { ownerId } = useParams();

  // Date and time selection.
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");

  // Customer information.
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");

  // Booking information.
  const [bookedSlots, setBookedSlots] = useState([]);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Keep track of current time.
  // This forces the page to re-render so passed slots
  // automatically become disabled.
  const [, setCurrentTime] = useState(Date.now());


  // ==========================================
  // AUTOMATIC TIME REFRESH
  // ==========================================

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 10000);

    return () => window.clearInterval(interval);
  }, []);


  // ==========================================
  // FETCH BOOKED SLOTS
  // ==========================================

  useEffect(() => {
    if (!selectedDate) {
      setBookedSlots([]);
      return;
    }

    let isActive = true;

    const fetchBookings = async () => {
      try {
        const res = await axios.get(
          `/api/appointments/public/${ownerId}?date=${selectedDate}`
        );

        if (!isActive) return;

        // Ignore cancelled appointments.
        const activeAppointments = (
          res.data.appointments || []
        ).filter(
          (app) => app.status !== "Cancelled"
        );

        const taken = activeAppointments.map(
          (app) => app.timeSlot
        );

        setBookedSlots(taken);
      } catch (err) {
        console.error("Error fetching slots:", err);

        if (isActive) {
          toast.error(
            "Unable to load available time slots."
          );
        }
      }
    };

    fetchBookings();

    return () => {
      isActive = false;
    };
  }, [selectedDate, ownerId]);


  // ==========================================
  // SLOT AVAILABILITY
  // ==========================================

  const isSlotDisabled = (slot) => {
    const alreadyBooked = bookedSlots.includes(slot);

    const alreadyPassed = isTimeSlotInPast(
      selectedDate,
      slot
    );

    return alreadyBooked || alreadyPassed;
  };


  // ==========================================
  // HANDLE APPOINTMENT SUBMISSION
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !selectedDate ||
      !selectedSlot ||
      !clientName.trim() ||
      !clientEmail.trim()
    ) {
      return toast.error(
        "Please fill all fields and select a time slot."
      );
    }

    // Prevent past dates.
    if (selectedDate < getLocalDateString()) {
      return toast.error(
        "You cannot book an appointment for a past date."
      );
    }

    // Convert selected appointment into a local Date.
    const appointmentDateTime = getAppointmentDateTime(
      selectedDate,
      selectedSlot
    );

    if (!appointmentDateTime) {
      setSelectedSlot("");

      return toast.error(
        "Please select a valid appointment time."
      );
    }

    // Final frontend past-time validation.
    if (appointmentDateTime.getTime() <= Date.now()) {
      setSelectedSlot("");

      return toast.error(
        "This time slot has already passed. Please select another time."
      );
    }

    // Check whether slot is already booked.
    if (bookedSlots.includes(selectedSlot)) {
      setSelectedSlot("");

      return toast.error(
        "This time slot is already booked. Please select another."
      );
    }

    setLoading(true);

    try {
      await axios.post(
        `/api/appointments/public/${ownerId}`,
        {
          clientName: clientName.trim(),
          clientEmail: clientEmail.trim(),

          date: selectedDate,
          timeSlot: selectedSlot,

          // Send exact appointment timestamp.
          scheduledAt: appointmentDateTime.toISOString(),

          // Send browser timezone offset.
          timezoneOffsetMinutes: new Date().getTimezoneOffset(),

          meetingType: "Strategy Call",
          duration: "30 min",
          platform: "Video Meeting",
        }
      );

      setSuccess(true);

      toast.success("Appointment booked successfully!");

    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to book appointment.";

      toast.error(errorMessage);

      // Refresh booked slots if the booking failed.
      // This helps if another customer booked the slot.
      try {
        const res = await axios.get(
          `/api/appointments/public/${ownerId}?date=${selectedDate}`
        );

        const activeAppointments = (
          res.data.appointments || []
        ).filter(
          (app) => app.status !== "Cancelled"
        );

        setBookedSlots(
          activeAppointments.map((app) => app.timeSlot)
        );
      } catch (refreshError) {
        console.error(
          "Unable to refresh booked slots:",
          refreshError
        );
      }

    } finally {
      setLoading(false);
    }
  };


  // ==========================================
  // SUCCESS SCREEN
  // ==========================================

  if (success) {
    return (
      <div className="min-h-screen bg-[#070314] text-white flex items-center justify-center p-6">

        <div className="bg-white/5 border border-white/10 rounded-3xl p-8 text-center max-w-md w-full space-y-4 backdrop-blur-xl">

          <div className="w-16 h-16 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 size={32} />
          </div>

          <h2 className="text-xl font-bold">
            Booking Confirmed!
          </h2>

          <p className="text-xs text-gray-400 leading-relaxed">
            Your meeting has been scheduled and added to
            the business owner's calendar.
          </p>

        </div>
      </div>
    );
  }


  // ==========================================
  // BOOKING PAGE
  // ==========================================

  return (
    <div className="min-h-screen bg-[#070314] text-white p-6 md:p-12 flex justify-center items-center font-sans">

      <div className="max-w-xl w-full bg-gradient-to-b from-white/[0.07] to-white/[0.02] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl backdrop-blur-2xl">

        <h1 className="text-2xl font-extrabold mb-1">
          Schedule an Appointment
        </h1>

        <p className="text-xs text-gray-400 mb-6">
          Choose your preferred date and time slot.
        </p>


        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >

          {/* DATE SELECTION */}

          <div>

            <label className="block text-xs text-gray-300 font-medium mb-1.5">
              Select Date
            </label>

            <input
              type="date"
              min={getLocalDateString()}
              required
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setSelectedSlot("");
                setBookedSlots([]);
              }}
              className="w-full bg-[#12092b] border border-white/10 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-orange-500"
            />

          </div>


          {/* AVAILABLE TIME SLOTS */}

          {selectedDate && (
            <div>

              <label className="block text-xs text-gray-300 font-medium mb-2">
                Available Time Slots
              </label>

              <div className="grid grid-cols-3 gap-2.5">

                {PRESET_SLOTS.map((slot) => {
                  const isTaken = bookedSlots.includes(slot);

                  const isPast = isTimeSlotInPast(
                    selectedDate,
                    slot
                  );

                  const isDisabled = isTaken || isPast;

                  const isSelected = selectedSlot === slot;

                  return (
                    <button
                      type="button"
                      key={slot}
                      disabled={isDisabled}
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-mono font-medium transition-all ${
                        isDisabled
                          ? "bg-white/5 text-gray-600 cursor-not-allowed line-through border border-transparent"
                          : isSelected
                          ? "bg-orange-600 text-white shadow-lg shadow-orange-600/30 border border-orange-500"
                          : "bg-white/5 text-gray-300 hover:bg-white/10 border border-white/5 cursor-pointer"
                      }`}
                    >

                      {slot}

                      {isTaken
                        ? " (Booked)"
                        : isPast
                        ? " (Passed)"
                        : ""}

                    </button>
                  );
                })}

              </div>

              <p className="text-[10px] text-gray-500 mt-3">
                Past time slots and already booked slots are unavailable.
              </p>

            </div>
          )}


          {/* CLIENT INFORMATION */}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">

            {/* NAME */}

            <div>

              <label className="block text-xs text-gray-300 font-medium mb-1.5">
                Your Name
              </label>

              <input
                type="text"
                required
                placeholder="John Doe"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full bg-[#12092b]/80 border border-white/10 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-orange-500"
              />

            </div>


            {/* EMAIL */}

            <div>

              <label className="block text-xs text-gray-300 font-medium mb-1.5">
                Your Email
              </label>

              <input
                type="email"
                required
                placeholder="john@example.com"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                className="w-full bg-[#12092b]/80 border border-white/10 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-orange-500"
              />

            </div>

          </div>


          {/* SUBMIT BUTTON */}

          <button
            type="submit"
            disabled={
              loading ||
              !selectedSlot ||
              isSlotDisabled(selectedSlot)
            }
            className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold py-3.5 rounded-xl text-xs transition-all shadow-lg shadow-orange-600/20 disabled:opacity-50 disabled:cursor-not-allowed mt-2 cursor-pointer"
          >

            {loading
              ? "Confirming Booking..."
              : "Confirm Appointment"}

          </button>

        </form>
      </div>
    </div>
  );
};

export default PublicBookingView;
