import { useCallback, useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";

import {
  Plus,
  Clock,
  Video,
  Mail,
  Calendar,
  X,
  Trash2,
  Copy,
  ExternalLink,
} from "lucide-react";

import toast from "react-hot-toast";
import axios from "axios";

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const getUserIdFromToken = () => {
  try {
    const token = localStorage.getItem("token");
    if (!token) return "";
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.id || payload._id || "";
  } catch {
    return "";
  }
};

const getLocalDateString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getAppointmentDate = (date) => {
  if (!date) return "";
  const str = String(date).trim();
  const match = str.match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/);
  return match ? match[1] : str;
};

const getAppointmentDateTime = (date, time) => {
  if (!date || !time) return null;

  const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;

  let [, hours, minutes, period] = match;
  hours = Number(hours);
  minutes = Number(minutes);
  period = period.toUpperCase();

  if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) {
    return null;
  }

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

  if (
    appointmentDateTime.getFullYear() !== year ||
    appointmentDateTime.getMonth() !== month - 1 ||
    appointmentDateTime.getDate() !== day
  ) {
    return null;
  }

  return appointmentDateTime;
};

const isDateTimeInPast = (date, time) => {
  const appointmentDateTime = getAppointmentDateTime(date, time);
  if (!appointmentDateTime) return true;
  return appointmentDateTime.getTime() <= Date.now();
};

const getDefaultTimeSlot = (date) => {
  const slots = [
    "11:00 AM",
    "11:30 AM",
    "12:00 PM",
    "12:30 PM",
    "1:00 PM",
    "1:30 PM",
    "2:00 PM",
    "2:30 PM",
    "3:00 PM",
    "3:30 PM",
    "4:00 PM",
    "4:30 PM",
    "5:00 PM",
    "5:30 PM",
    "6:00 PM",
    "6:30 PM",
    "7:00 PM",
  ];

  return slots.find((slot) => !isDateTimeInPast(date, slot)) || "";
};

// ==========================================
// APPOINTMENTS VIEW
// ==========================================

const AppointmentsView = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);

  const ownerId = getUserIdFromToken();
  const publicLink = `${window.location.origin}/book/${ownerId}`;

  // Empty string means "Show All Dates" so saved records are never hidden on load
  const [filterDate, setFilterDate] = useState("");
  const [modalDate, setModalDate] = useState(getLocalDateString());

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [timeSlot, setTimeSlot] = useState(
    getDefaultTimeSlot(getLocalDateString())
  );
  const [meetingType, setMeetingType] = useState("Strategy Call");
  const [duration, setDuration] = useState("30 min");
  const [platform, setPlatform] = useState("Video Meeting");

  const [, setCurrentTime] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 10000);

    return () => window.clearInterval(interval);
  }, []);

  // ==========================================
  // FETCH APPOINTMENTS
  // ==========================================

  const fetchAppointments = useCallback(
    async ({ background = false } = {}) => {
      if (!background) {
        setLoading(true);
      }

      try {
        const token = localStorage.getItem("token");

        const res = await axios.get("/api/appointments", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setAppointments(res.data.appointments || []);
      } catch (err) {
        console.error("Fetch Appointments Error:", err);

        if (!background) {
          toast.error(
            err.response?.data?.message || "Failed to load appointments."
          );
        }
      } finally {
        if (!background) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const initialRefresh = window.setTimeout(() => {
      fetchAppointments();
    }, 0);

    const refreshInterval = window.setInterval(() => {
      fetchAppointments({ background: true });
    }, 15000);

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        fetchAppointments({ background: true });
      }
    };

    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      window.clearTimeout(initialRefresh);
      window.clearInterval(refreshInterval);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [fetchAppointments]);

  // ==========================================
  // BOOKING LINK
  // ==========================================

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicLink);
      toast.success("Public booking link copied to clipboard!");
    } catch {
      toast.error("Unable to copy booking link.");
    }
  };

  // ==========================================
  // CREATE MANUAL APPOINTMENT
  // ==========================================

  const handleCreateAppointment = async (e) => {
    e.preventDefault();

    if (
      !clientName.trim() ||
      !clientEmail.trim() ||
      !modalDate ||
      !timeSlot.trim()
    ) {
      return toast.error("Please fill in all required fields.");
    }

    if (modalDate < getLocalDateString()) {
      return toast.error(
        "You cannot schedule an appointment for a past date."
      );
    }

    const appointmentDateTime = getAppointmentDateTime(
      modalDate,
      timeSlot.trim()
    );

    if (!appointmentDateTime) {
      return toast.error("Please enter a valid time, e.g. 3:45 PM.");
    }

    if (appointmentDateTime.getTime() <= Date.now()) {
      return toast.error(
        "This time has already passed. Please select a future time."
      );
    }

    try {
      const token = localStorage.getItem("token");

      await axios.post(
        "/api/appointments",
        {
          clientName: clientName.trim(),
          clientEmail: clientEmail.trim(),
          date: modalDate,
          timeSlot: timeSlot.trim(),
          scheduledAt: appointmentDateTime.toISOString(),
          timezoneOffsetMinutes: new Date().getTimezoneOffset(),
          meetingType,
          duration,
          platform,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success("Appointment created successfully!");
      setIsModalOpen(false);
      setClientName("");
      setClientEmail("");
      setTimeSlot(getDefaultTimeSlot(modalDate));
      setMeetingType("Strategy Call");
      setDuration("30 min");
      setPlatform("Video Meeting");

      fetchAppointments();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Error scheduling appointment."
      );
    }
  };

  // ==========================================
  // STATUS UPDATE
  // ==========================================

  const handleStatusChange = async (id, newStatus) => {
    try {
      const token = localStorage.getItem("token");

      await axios.patch(
        `/api/appointments/${id}/status`,
        { status: newStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success(`Status updated to ${newStatus}`);
      fetchAppointments();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update status.");
    }
  };

  // ==========================================
  // DELETE APPOINTMENT
  // ==========================================

  const handleDeleteAppointment = (id) => {
    toast(
      (t) => (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold text-white">
            Cancel this appointment?
          </p>

          <div className="flex gap-2">
            <button
              onClick={async () => {
                toast.dismiss(t.id);

                try {
                  const token = localStorage.getItem("token");

                  await axios.delete(`/api/appointments/${id}`, {
                    headers: {
                      Authorization: `Bearer ${token}`,
                    },
                  });

                  toast.success("Appointment cancelled successfully.");
                  fetchAppointments();
                } catch (err) {
                  toast.error(
                    err.response?.data?.error ||
                      "Failed to cancel appointment."
                  );
                }
              }}
              className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              Confirm
            </button>

            <button
              onClick={() => toast.dismiss(t.id)}
              className="bg-white/10 hover:bg-white/20 text-gray-300 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      ),
      {
        duration: 6000,
        style: {
          background: "#12092b",
          border: "1px solid rgba(255,255,255,0.1)",
          color: "#fff",
        },
      }
    );
  };

  // ==========================================
  // FILTER APPOINTMENTS
  // ==========================================

  const todayStr = getLocalDateString();

  // Strictly show only slots booked for today's date
  const bookedSlotTimes = appointments
    .filter(
      (app) =>
        getAppointmentDate(app.date) === todayStr &&
        app.status !== "Cancelled"
    )
    .map((app) => app.timeSlot);

  // Show all appointments unless a specific date filter is chosen
  const filteredAppointments = filterDate
    ? appointments.filter(
        (app) => getAppointmentDate(app.date) === filterDate
      )
    : appointments;

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="flex min-h-screen bg-[#0a051a] text-white">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />

      <div className="flex-1 p-6 md:p-10 overflow-y-auto">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold">Appointments Scheduling</h1>
            <p className="text-gray-400 text-xs mt-1">
              Review active availability nodes and client bookings.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-2 rounded-xl">
              <Calendar size={14} className="text-orange-500" />
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="bg-transparent text-xs text-white outline-none cursor-pointer"
              />
              {filterDate && (
                <button
                  type="button"
                  onClick={() => setFilterDate("")}
                  className="text-[10px] text-orange-400 hover:text-orange-300 ml-1 cursor-pointer"
                  title="Show all dates"
                >
                  All
                </button>
              )}
            </div>

            <button
              onClick={() => {
                const defaultDate = filterDate || getLocalDateString();
                setModalDate(defaultDate);
                setTimeSlot(getDefaultTimeSlot(defaultDate));
                setIsModalOpen(true);
              }}
              className="bg-orange-600 hover:bg-orange-500 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-lg shadow-orange-600/10 transition-all"
            >
              <Plus size={14} />
              New Appointment
            </button>
          </div>
        </div>

        {/* PUBLIC BOOKING LINK */}
        <div className="bg-gradient-to-r from-orange-600/10 via-amber-600/5 to-transparent border border-orange-500/20 rounded-2xl p-5 mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-white">
              Client Booking Link
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Share this link with your customers or leads so they can book
              open time slots directly on your calendar.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <input
              type="text"
              readOnly
              value={publicLink}
              className="bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-xs text-gray-300 font-mono w-full md:w-72 outline-none"
            />

            <button
              onClick={handleCopyLink}
              className="bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <Copy size={13} />
              Copy
            </button>

            <a
              href={`/book/${ownerId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-orange-600 hover:bg-orange-500 text-white p-2 rounded-xl transition-all cursor-pointer"
              title="Preview Public Page"
            >
              <ExternalLink size={14} />
            </a>
          </div>
        </div>

        {/* TODAY'S BOOKED SLOTS */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-6 space-y-3">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
            Today's Booked Slots ({todayStr})
          </h3>

          <div className="flex flex-wrap gap-2">
            {bookedSlotTimes.length > 0 ? (
              [...new Set(bookedSlotTimes)].map((slot) => (
                <div
                  key={slot}
                  className="px-4 py-2 rounded-xl text-xs font-medium font-mono bg-red-500/10 border border-red-500/20 text-red-400"
                >
                  {slot} (Booked)
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-500">
                No appointments booked for today.
              </p>
            )}
          </div>
        </div>

        {/* BOOKED SESSIONS */}
        <div className="space-y-4">
          <div className="flex items-center justify-between pl-1">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500">
              {filterDate
                ? `Booked Sessions for ${filterDate} (${filteredAppointments.length})`
                : `All Booked Sessions (${filteredAppointments.length})`}
            </h3>
          </div>

          {loading ? (
            <p className="text-xs text-gray-400 animate-pulse pl-1">
              Loading appointments...
            </p>
          ) : filteredAppointments.length === 0 ? (
            <div className="border border-dashed border-white/10 rounded-2xl p-8 text-center text-gray-500 text-xs bg-white/[0.01]">
              {filterDate
                ? `No appointments scheduled for ${filterDate}.`
                : "No appointments scheduled yet."}
            </div>
          ) : (
            filteredAppointments.map((app) => (
              <div
                key={app._id}
                className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 backdrop-blur-md"
              >
                <div className="flex gap-4 items-center">
                  <div className="text-center font-mono border-r border-white/10 pr-4 min-w-[95px]">
                    <span className="text-lg font-bold block text-orange-400">
                      {app.timeSlot}
                    </span>

                    <span className="text-[10px] text-gray-400 flex items-center justify-center gap-1 mt-0.5">
                      <Calendar size={10} />
                      {getAppointmentDate(app.date)}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-white">
                      {app.clientName}
                    </h4>

                    <p className="text-xs text-gray-400 flex items-center gap-1.5 mt-0.5">
                      {app.meetingType} ·
                      <Clock size={12} />
                      {app.duration} ·
                      <Video size={12} />
                      {app.platform}
                    </p>

                    <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-1">
                      <Mail size={12} />
                      {app.clientEmail}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                  <select
                    value={app.status}
                    onChange={(e) =>
                      handleStatusChange(app._id, e.target.value)
                    }
                    className={`text-xs px-3 py-1.5 rounded-xl font-medium outline-none cursor-pointer border ${
                      app.status === "Confirmed"
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        : app.status === "Pending"
                        ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        : "bg-red-500/10 text-red-400 border-red-500/20"
                    }`}
                  >
                    <option
                      value="Confirmed"
                      className="bg-[#12092b] text-emerald-400"
                    >
                      Confirmed
                    </option>
                    <option
                      value="Pending"
                      className="bg-[#12092b] text-amber-400"
                    >
                      Pending
                    </option>
                    <option
                      value="Cancelled"
                      className="bg-[#12092b] text-red-400"
                    >
                      Cancelled
                    </option>
                  </select>

                  <button
                    onClick={() => handleDeleteAppointment(app._id)}
                    className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition-all cursor-pointer border border-red-500/20"
                    title="Delete Appointment"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* MANUAL APPOINTMENT MODAL */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#12092b] border border-white/15 rounded-3xl max-w-md w-full p-6 md:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-5 right-5 text-gray-400 hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>

              <h3 className="text-lg font-bold mb-4">
                Schedule Manual Appointment
              </h3>

              <form onSubmit={handleCreateAppointment} className="space-y-4">
                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Client Name
                  </label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Client Email
                  </label>
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="jane@example.com"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Appointment Date
                  </label>
                  <input
                    type="date"
                    required
                    min={getLocalDateString()}
                    value={modalDate}
                    onChange={(e) => {
                      setModalDate(e.target.value);
                      setTimeSlot(getDefaultTimeSlot(e.target.value));
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Time Slot (e.g., 3:45 PM)
                  </label>
                  <input
                    type="text"
                    required
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    placeholder="e.g. 3:45 PM"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white font-mono"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    Past times are not allowed for today's date.
                  </p>
                  {timeSlot && isDateTimeInPast(modalDate, timeSlot.trim()) && (
                    <p className="text-[10px] text-red-400 mt-1">
                      This appointment time has already passed.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Meeting Type
                  </label>
                  <input
                    type="text"
                    value={meetingType}
                    onChange={(e) => setMeetingType(e.target.value)}
                    placeholder="Strategy Call, Consultation, etc."
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-300 font-medium mb-1">
                      Duration
                    </label>
                    <select
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className="w-full bg-[#0a051a] border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white cursor-pointer"
                    >
                      <option value="15 min">15 min</option>
                      <option value="30 min">30 min</option>
                      <option value="45 min">45 min</option>
                      <option value="60 min">60 min</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-gray-300 font-medium mb-1">
                      Platform
                    </label>
                    <select
                      value={platform}
                      onChange={(e) => setPlatform(e.target.value)}
                      className="w-full bg-[#0a051a] border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white cursor-pointer"
                    >
                      <option value="Video Meeting">Video Meeting</option>
                      <option value="Phone Call">Phone Call</option>
                      <option value="In-Person">In-Person</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={
                    !timeSlot.trim() ||
                    isDateTimeInPast(modalDate, timeSlot.trim())
                  }
                  className="w-full bg-orange-600 hover:bg-orange-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl text-xs transition-all mt-2 cursor-pointer shadow-lg shadow-orange-600/20"
                >
                  Save Appointment
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AppointmentsView;