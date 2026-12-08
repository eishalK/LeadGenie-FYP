import { useState, useEffect, useCallback, useMemo } from "react";
import Sidebar from "../../components/Sidebar";
import {
  Plus,
  Layout,
  Copy,
  Trash2,
  X,
  ArrowUpRight,
  Search,
  Filter,
  ArrowUpDown,
  TrendingUp,
  User,
} from "lucide-react";
import toast from "react-hot-toast";
import axios from "axios";

const TEMPLATES = [
  "Modern Hero Matrix Layout",
  "Minimalist Lead Capture",
  "Product Launch Split Screen",
  "Webinar Registration Funnel",
];

// Matches your exact Deal model stages from Deals Pipeline
const FUNNEL_STAGES = [
  {
    key: "Qualification",
    label: "Qualification",
    matchStages: ["Qualification"],
    color: "bg-[#3172b8] hover:bg-[#3b82ce]",
    width: "w-full",
    clipPath: "polygon(0 0, 100% 0, 94% 100%, 6% 100%)",
  },
  {
    key: "Needs Analysis",
    label: "Needs Analysis",
    matchStages: ["Needs Analysis"],
    color: "bg-[#7c3aed] hover:bg-[#8b5cf6]",
    width: "w-[88%]",
    clipPath: "polygon(0 0, 100% 0, 93% 100%, 7% 100%)",
  },
  {
    key: "Negotiation",
    label: "Negotiation",
    matchStages: ["Negotiation"],
    color: "bg-[#d97706] hover:bg-[#f59e0b]",
    width: "w-[76%]",
    clipPath: "polygon(0 0, 100% 0, 92% 100%, 8% 100%)",
  },
  {
    key: "Closed Won",
    label: "Closed Won",
    matchStages: ["Closed Won"],
    color: "bg-[#059669] hover:bg-[#10b981]",
    width: "w-[64%]",
    clipPath: "polygon(0 0, 100% 0, 96% 100%, 4% 100%)",
  },
  {
    key: "Closed Lost",
    label: "Closed Lost",
    matchStages: ["Closed Lost"],
    color: "bg-[#be123c] hover:bg-[#e11d48]",
    width: "w-[59%]",
    clipPath: "polygon(0 0, 100% 0, 100% 100%, 0% 100%)",
  },
];

// Identical tabs to Deals Pipeline
const PIPELINE_TABS = [
  "All Deals",
  "In Pipeline",
  "Qualification",
  "Needs Analysis",
  "Negotiation",
  "Closed Won",
  "Closed Lost",
];

const getStageBadgeStyle = (stage) => {
  switch (stage) {
    case "Qualification":
      return "bg-blue-500/15 text-blue-400 border-blue-500/30";
    case "Needs Analysis":
      return "bg-purple-500/15 text-purple-400 border-purple-500/30";
    case "Negotiation":
      return "bg-amber-500/15 text-amber-400 border-amber-500/30";
    case "Closed Won":
      return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    case "Closed Lost":
      return "bg-rose-500/15 text-rose-400 border-rose-500/30";
    default:
      return "bg-orange-500/15 text-orange-400 border-orange-500/30";
  }
};

const FunnelsView = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState("pipeline"); // "pipeline" | "pages"

  // Deals Pipeline State
  const [deals, setDeals] = useState([]);
  const [loadingDeals, setLoadingDeals] = useState(false);
  const [activeTab, setActiveTab] = useState("All Deals");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortAsc, setSortAsc] = useState(false);

  // Landing Pages State
  const [funnels, setFunnels] = useState([]);
  const [loadingFunnels, setLoadingFunnels] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState(TEMPLATES[0]);
  const [headline, setHeadline] = useState("");
  const [subheadline, setSubheadline] = useState("");
  const [ctaText, setCtaText] = useState("Get Instant Access");
  const [submitting, setSubmitting] = useState(false);

  // Fetch all Deals matching Deals Pipeline
  const fetchDeals = useCallback(async () => {
    setLoadingDeals(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("/api/deals", {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: 1000 },
      });
      const fetched = Array.isArray(res.data)
        ? res.data
        : res.data.deals || res.data.data || [];
      setDeals(fetched);
    } catch (err) {
      console.error("Fetch Deals Error:", err);
    } finally {
      setLoadingDeals(false);
    }
  }, []);

  // Fetch Landing Pages from backend
  const fetchFunnels = useCallback(async () => {
    setLoadingFunnels(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("/api/funnels", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFunnels(res.data.funnels || []);
    } catch (err) {
      console.error("Fetch Funnels Error:", err);
    } finally {
      setLoadingFunnels(false);
    }
  }, []);

  useEffect(() => {
    fetchDeals();
    fetchFunnels();
  }, [fetchDeals, fetchFunnels]);

  // Compute counts & amounts for each visual funnel tier
  const stageStats = useMemo(() => {
    return FUNNEL_STAGES.map((stage) => {
      const matching = deals.filter((d) =>
        stage.matchStages.includes(d.stage)
      );
      const totalAmount = matching.reduce(
        (sum, d) => sum + (Number(d.amount) || 0),
        0
      );
      return {
        ...stage,
        count: matching.length,
        totalAmount,
      };
    });
  }, [deals]);

  // Filter & sort deals identically to Deals Pipeline
  const visibleDeals = useMemo(() => {
    let list = [...deals];

    if (activeTab === "In Pipeline") {
      list = list.filter(
        (d) => d.stage !== "Closed Won" && d.stage !== "Closed Lost"
      );
    } else if (activeTab !== "All Deals") {
      list = list.filter((d) => d.stage === activeTab);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (d) =>
          (d.name || "").toLowerCase().includes(q) ||
          (d.account || "").toLowerCase().includes(q) ||
          (d.customerId?.name || "").toLowerCase().includes(q) ||
          (d.customerId?.email || "").toLowerCase().includes(q)
      );
    }

    if (sortAsc) {
      list.sort((a, b) => (Number(a.amount) || 0) - (Number(b.amount) || 0));
    }

    return list;
  }, [deals, activeTab, searchQuery, sortAsc]);

  // Create Landing Page handler
  const handleCreateFunnel = async (e) => {
    e.preventDefault();
    if (!title.trim() || !headline.trim()) {
      return toast.error("Title and headline are required.");
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        "/api/funnels",
        {
          title: title.trim(),
          template,
          headline: headline.trim(),
          subheadline: subheadline.trim(),
          ctaText: ctaText.trim() || "Get Instant Access",
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success("Landing page created!");
      setIsModalOpen(false);
      setTitle("");
      setTemplate(TEMPLATES[0]);
      setHeadline("");
      setSubheadline("");
      setCtaText("Get Instant Access");
      fetchFunnels();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create funnel.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyLink = async (slug) => {
    const url = `${window.location.origin}/p/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Landing page link copied!");
    } catch {
      toast.error("Failed to copy link.");
    }
  };

  const handleDeleteFunnel = (id) => {
    toast(
      (t) => (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold text-white">
            Delete this funnel page?
          </p>
          <div className="flex gap-2">
            <button
              onClick={async () => {
                toast.dismiss(t.id);
                try {
                  const token = localStorage.getItem("token");
                  await axios.delete(`/api/funnels/${id}`, {
                    headers: { Authorization: `Bearer ${token}` },
                  });
                  toast.success("Funnel deleted.");
                  fetchFunnels();
                } catch (err) {
                  toast.error(
                    err.response?.data?.message || "Failed to delete funnel."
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

  return (
    <div className="flex min-h-screen bg-[#0a051a] text-white">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />

      <div className="flex-1 p-6 md:p-10 overflow-y-auto">
        {/* TOP HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold">Funnels & Sales Pipeline</h1>
            <p className="text-gray-400 text-xs mt-1">
              Classify active pipeline deals by stage and manage lead capture pages.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Section Switcher */}
            <div className="bg-white/5 border border-white/10 p-1 rounded-xl flex items-center text-xs">
              <button
                onClick={() => setActiveSection("pipeline")}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSection === "pipeline"
                    ? "bg-orange-600 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <TrendingUp size={13} />
                Sales Funnel
              </button>
              <button
                onClick={() => setActiveSection("pages")}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSection === "pages"
                    ? "bg-orange-600 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <Layout size={13} />
                Landing Pages ({funnels.length})
              </button>
            </div>

            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-orange-600 hover:bg-orange-500 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-lg shadow-orange-600/20 transition-all"
            >
              <Plus size={14} /> Create Funnel Page
            </button>
          </div>
        </div>

        {activeSection === "pipeline" ? (
          <>
            {/* VISUAL FUNNEL CHART CARD */}
            <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 mb-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                <div>
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                    Sales Pipeline Funnel
                  </h2>
                  <p className="text-[11px] text-gray-400">
                    Click any funnel stage to filter the deals table below.
                  </p>
                </div>
                <span className="text-xs font-mono text-gray-400">
                  Total Pipeline Deals: {deals.length}
                </span>
              </div>

              <div className="max-w-lg mx-auto flex flex-col items-center space-y-1.5 py-2">
                {stageStats.map((stage) => {
                  const isSelected = activeTab === stage.key;
                  return (
                    <button
                      key={stage.key}
                      type="button"
                      onClick={() =>
                        setActiveTab(isSelected ? "All Deals" : stage.key)
                      }
                      style={{ clipPath: stage.clipPath }}
                      className={`${stage.width} ${stage.color} ${
                        isSelected ? "ring-2 ring-white scale-[1.02]" : ""
                      } h-14 flex flex-col items-center justify-center text-white transition-all cursor-pointer shadow-md`}
                    >
                      <span className="text-sm sm:text-base font-bold tracking-wide drop-shadow-sm">
                        {stage.label}
                      </span>
                      <span className="text-[10px] font-mono text-white/90">
                        {stage.count} {stage.count === 1 ? "Deal" : "Deals"} · $
                        {stage.totalAmount.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* DEALS PIPELINE TABS */}
            <div className="flex items-center gap-6 border-b border-white/10 mb-6 overflow-x-auto">
              {PIPELINE_TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`pb-3 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border-b-2 ${
                    activeTab === tab
                      ? "border-orange-500 text-orange-400"
                      : "border-transparent text-gray-400 hover:text-white"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* FILTER, SORT & SEARCH BAR */}
            <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("All Deals")}
                  className="bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-2 rounded-xl text-xs font-medium text-gray-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Filter size={13} />
                  {activeTab === "All Deals" ? "Filter" : `Stage: ${activeTab}`}
                </button>

                <button
                  type="button"
                  onClick={() => setSortAsc((prev) => !prev)}
                  className="bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-2 rounded-xl text-xs font-medium text-gray-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowUpDown size={13} />
                  Sort
                </button>
              </div>

              <div className="relative w-full sm:w-72">
                <Search
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search deals, contacts, accounts..."
                  className="w-full bg-black/30 border border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder-gray-500 outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {/* DEALS PIPELINE TABLE */}
            <div className="bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] font-semibold text-gray-400">
                      <th className="py-4 px-5 w-10">
                        <input
                          type="checkbox"
                          className="rounded border-white/20 bg-transparent"
                          readOnly
                        />
                      </th>
                      <th className="py-4 px-4">Deal Name</th>
                      <th className="py-4 px-4">Client Contact</th>
                      <th className="py-4 px-4">Amount</th>
                      <th className="py-4 px-4">Stage Status</th>
                      <th className="py-4 px-4">Account</th>
                      <th className="py-4 px-5 text-right">
                        Expected Revenue
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-white/5 text-xs">
                    {loadingDeals ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-12 text-center text-gray-400 animate-pulse"
                        >
                          Loading pipeline deals...
                        </td>
                      </tr>
                    ) : visibleDeals.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-12 text-center text-gray-500"
                        >
                          No deals found in {activeTab}.
                        </td>
                      </tr>
                    ) : (
                      visibleDeals.map((deal) => (
                        <tr
                          key={deal._id}
                          className="hover:bg-white/[0.03] transition-colors"
                        >
                          <td className="py-4 px-5">
                            <input
                              type="checkbox"
                              className="rounded border-white/20 bg-transparent"
                            />
                          </td>
                          <td className="py-4 px-4 font-semibold text-white">
                            {deal.name}
                          </td>
                          <td className="py-4 px-4 text-gray-300">
                            <div className="flex items-center gap-1.5">
                              <User size={13} className="text-orange-400 shrink-0" />
                              <span>
                                {deal.customerId?.name || "Contact not linked"}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-4 font-mono text-white">
                            ${(Number(deal.amount) || 0).toLocaleString()}
                          </td>
                          <td className="py-4 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${getStageBadgeStyle(
                                deal.stage
                              )}`}
                            >
                              {deal.stage}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-gray-300">
                            {deal.account || deal.customerId?.company || "—"}
                          </td>
                          <td className="py-4 px-5 text-right font-mono font-semibold text-white">
                            ${(Number(deal.revenue) || 0).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* TABLE FOOTER */}
              <div className="border-t border-white/10 px-5 py-3.5 flex items-center justify-between text-[11px] text-gray-400">
                <span>
                  Total Visible in {activeTab}:{" "}
                  <strong className="text-white">{visibleDeals.length}</strong>
                </span>
                <span>
                  {visibleDeals.length > 0
                    ? `1 to ${visibleDeals.length} of ${visibleDeals.length}`
                    : "1 to 0 of 0"}
                </span>
              </div>
            </div>
          </>
        ) : (
          /* LANDING PAGES LIST */
          <div className="space-y-4">
            {loadingFunnels ? (
              <p className="text-xs text-gray-400 animate-pulse pl-1">
                Loading landing pages...
              </p>
            ) : funnels.length === 0 ? (
              <div className="border border-dashed border-white/10 rounded-2xl p-10 text-center text-gray-500 text-xs bg-white/[0.01]">
                No landing pages created yet. Click{" "}
                <strong>+ Create Funnel Page</strong> to launch your first
                opt-in page.
              </div>
            ) : (
              funnels.map((funnel) => {
                const fullPublicUrl = `${window.location.origin}/p/${funnel.slug}`;

                return (
                  <div
                    key={funnel._id}
                    className="bg-white/[0.03] hover:bg-white/[0.05] border border-white/10 rounded-2xl p-5 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 transition-all"
                  >
                    <div className="flex items-start sm:items-center gap-4">
                      <div className="w-11 h-11 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400 shrink-0">
                        <Layout size={18} />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-white">
                          {funnel.title}
                        </h3>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Template: {funnel.template}
                        </p>
                        <a
                          href={fullPublicUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-orange-400 hover:underline mt-1 inline-block font-mono break-all"
                        >
                          {fullPublicUrl}
                        </a>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto justify-between lg:justify-end border-t lg:border-t-0 border-white/5 pt-3 lg:pt-0">
                      <div className="flex items-center gap-6 mr-2">
                        <div className="text-left lg:text-right">
                          <span className="block text-[11px] text-gray-400">
                            Visits
                          </span>
                          <span className="text-sm font-bold font-mono text-white">
                            {funnel.visits.toLocaleString()}
                          </span>
                        </div>

                        <div className="text-left lg:text-right">
                          <span className="block text-[11px] text-gray-400">
                            Conversions
                          </span>
                          <span className="text-sm font-bold font-mono text-emerald-400">
                            {funnel.conversions.toLocaleString()} Leads
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleCopyLink(funnel.slug)}
                          className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Copy size={13} />
                          <span>Copy Link</span>
                        </button>

                        <a
                          href={fullPublicUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-orange-600/20"
                        >
                          <span>Open Page</span>
                          <ArrowUpRight size={14} />
                        </a>

                        <button
                          onClick={() => handleDeleteFunnel(funnel._id)}
                          className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl border border-red-500/20 transition-all cursor-pointer"
                          title="Delete Funnel"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* CREATE FUNNEL MODAL */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#12092b] border border-white/15 rounded-3xl max-w-md w-full p-6 md:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-5 right-5 text-gray-400 hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>

              <h3 className="text-lg font-bold mb-1">Create Landing Page</h3>
              <p className="text-xs text-gray-400 mb-5">
                Leads submitted on this page will automatically sync to your CRM Panel.
              </p>

              <form onSubmit={handleCreateFunnel} className="space-y-4">
                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Funnel Name
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Summer Sale Opt-In Lead Page"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Layout Template
                  </label>
                  <select
                    value={template}
                    onChange={(e) => setTemplate(e.target.value)}
                    className="w-full bg-[#0a051a] border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white cursor-pointer"
                  >
                    {TEMPLATES.map((tpl) => (
                      <option key={tpl} value={tpl}>
                        {tpl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Hero Headline
                  </label>
                  <input
                    type="text"
                    required
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Scale Your Leads 3x Faster With AI"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Subheadline
                  </label>
                  <textarea
                    rows={3}
                    value={subheadline}
                    onChange={(e) => setSubheadline(e.target.value)}
                    placeholder="Enter your details below to get instant access to our exclusive offer."
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Call-To-Action Button Text
                  </label>
                  <input
                    type="text"
                    value={ctaText}
                    onChange={(e) => setCtaText(e.target.value)}
                    placeholder="Get Instant Access"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 text-xs outline-none focus:border-orange-500 text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs transition-all mt-2 cursor-pointer shadow-lg shadow-orange-600/20"
                >
                  {submitting ? "Publishing..." : "Publish Landing Page"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FunnelsView;