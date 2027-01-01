import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { setFeatures } from "../redux/featuresSlice";
import {
  Users,
  Layers,
  Calendar,
  Mail,
  Sparkles,
  BarChart3,
  TrendingUp,
  ArrowRight,
  CheckSquare,
  Square,
  Link2,
} from "lucide-react";
import toast from "react-hot-toast";

// Direct dependencies between LeadGenie modules
const FEATURE_DEPENDENCIES = {
  crm: [],
  funnels: ["crm"],
  appointments: [], // standalone
  email_marketing: ["crm"],
  ai_writer: [],
  analytics: ["funnels"], // transitively pulls in crm
  suggestions: [], // standalone
};

const AVAILABLE_FEATURES = [
  {
    id: "crm",
    title: "1. Customer Relationship Management (CRM)",
    desc: "Store customer information like name, contact details, and interaction history to easily track leads and follow up.",
    icon: Users,
  },
  {
    id: "funnels",
    title: "2. Landing Page & Funnel Builder",
    desc: "Create simple landing pages with forms to promote products. Form submissions are automatically saved to the CRM.",
    icon: Layers,
  },
  {
    id: "appointments",
    title: "3. Appointment Booking System",
    desc: "Set available meeting times so customers can schedule slots using a booking link, preventing double booking.",
    icon: Calendar,
  },
  {
    id: "email_marketing",
    title: "4. Email Communication",
    desc: "Send automated or broadcast emails directly from the platform for promotions, updates, and reminders.",
    icon: Mail,
  },
  {
    id: "ai_writer",
    title: "5. AI Content Generator",
    desc: "Generate high-converting marketing texts and copy templates for emails, advertisements, or social posts.",
    icon: Sparkles,
  },
  {
    id: "analytics",
    title: "6. Smart Funnel Analyzer",
    desc: "Analyze performance metrics on visitors versus form signups to see if campaigns are truly effective.",
    icon: BarChart3,
  },
  {
    id: "suggestions",
    title: "7. Self-Optimizing Campaign Suggestions",
    desc: "Compare different marketing campaigns to provide clear, proactive automated improvement tips.",
    icon: TrendingUp,
  },
];

// Recursively collect all dependencies required by a feature
const getAllDependencies = (id, visited = new Set()) => {
  const deps = FEATURE_DEPENDENCIES[id] || [];
  for (const dep of deps) {
    if (!visited.has(dep)) {
      visited.add(dep);
      getAllDependencies(dep, visited);
    }
  }
  return Array.from(visited);
};

// Find which currently selected features depend on a given feature
const getActiveDependents = (id, currentSelected) => {
  return currentSelected.filter((selectedId) => {
    if (selectedId === id) return false;
    return getAllDependencies(selectedId).includes(id);
  });
};

const getShortName = (id) => {
  const feature = AVAILABLE_FEATURES.find((f) => f.id === id);
  return feature ? feature.title.replace(/^\d+\.\s*/, "") : id;
};

const Onboarding = () => {
  const [selectedIds, setSelectedIds] = useState([]);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const toggleFeature = (id) => {
    if (selectedIds.includes(id)) {
      // Prevent unchecking if another active feature depends on it
      const dependents = getActiveDependents(id, selectedIds);
      if (dependents.length > 0) {
        const names = dependents.map(getShortName).join(", ");
        toast.error(`Required by: ${names}. Unselect those first.`, {
          id: `dep-lock-${id}`,
        });
        return;
      }
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      // Auto-select this feature and all connected dependencies
      const deps = getAllDependencies(id);
      const newlyAdded = deps.filter((dep) => !selectedIds.includes(dep));
      const updated = Array.from(new Set([...selectedIds, id, ...deps]));
      setSelectedIds(updated);

      if (newlyAdded.length > 0) {
        const addedNames = newlyAdded.map(getShortName).join(", ");
        toast.success(`Auto-selected connected features: ${addedNames}`, {
          id: `dep-add-${id}`,
        });
      }
    }
  };

  const isAllSelected = selectedIds.length === AVAILABLE_FEATURES.length;

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(AVAILABLE_FEATURES.map((f) => f.id));
    }
  };

  const handleContinue = () => {
    if (selectedIds.length === 0) {
      toast.error("Please pick at least one feature to customize your space!");
      return;
    }

    dispatch(setFeatures(selectedIds));
    toast.success("Workspace configured successfully!");
    navigate("/landing");
  };

  return (
    <div className="min-h-screen bg-[#0a051a] flex items-center justify-center p-6 md:p-12 text-white">
      <div className="max-w-5xl w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 md:p-10 shadow-2xl">
        {/* Header */}
        <div className="text-center mb-8 space-y-3">
          <span className="text-xs font-mono uppercase tracking-widest text-orange-500 bg-orange-500/10 px-3 py-1 rounded-full inline-block">
            Step 1 of 2: Select Features
          </span>

          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Customize Your{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-pink-500">
              LeadGenie
            </span>{" "}
            Workspace
          </h1>
          <p className="text-gray-400 text-sm max-w-xl mx-auto">
            Select the core functionalities you want active. Connected features
            are selected automatically to keep your workflow integrated.
          </p>
        </div>

        {/* Select All Toggle */}
        <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
          <button
            type="button"
            onClick={handleSelectAll}
            className="flex items-center gap-2.5 text-sm font-medium text-orange-400 hover:text-orange-300 transition-colors cursor-pointer"
          >
            {isAllSelected ? (
              <CheckSquare size={18} className="text-orange-500" />
            ) : (
              <Square size={18} />
            )}
            {isAllSelected
              ? "Deselect All Functionalities"
              : "Select All Functionalities"}
          </button>
          <span className="text-xs bg-white/10 px-3 py-1 rounded-full text-gray-300 font-mono">
            {selectedIds.length} / {AVAILABLE_FEATURES.length} Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {AVAILABLE_FEATURES.map((feature) => {
            const IconComponent = feature.icon;
            const isSelected = selectedIds.includes(feature.id);
            const activeDependents = isSelected
              ? getActiveDependents(feature.id, selectedIds)
              : [];
            const directDeps = FEATURE_DEPENDENCIES[feature.id] || [];

            return (
              <div
                key={feature.id}
                onClick={() => toggleFeature(feature.id)}
                className={`group relative p-5 rounded-2xl border cursor-pointer transition-all duration-300 flex items-start gap-4 ${
                  isSelected
                    ? "bg-gradient-to-br from-purple-900/40 to-orange-900/10 border-orange-500/80 shadow-lg shadow-orange-500/5"
                    : "bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/10"
                }`}
              >
                <div
                  className={`p-3 rounded-xl transition-colors duration-300 shrink-0 ${
                    isSelected
                      ? "bg-orange-600 text-white"
                      : "bg-white/5 text-gray-400 group-hover:text-white"
                  }`}
                >
                  <IconComponent size={20} />
                </div>

                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3
                      className={`font-semibold text-base transition-colors ${
                        isSelected
                          ? "text-orange-400"
                          : "text-white group-hover:text-orange-400"
                      }`}
                    >
                      {feature.title}
                    </h3>
                  </div>

                  <p className="text-gray-400 text-xs leading-relaxed">
                    {feature.desc}
                  </p>

                  {/* Dependency Indicators */}
                  {(directDeps.length > 0 || activeDependents.length > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                      {directDeps.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-gray-400 border border-white/10">
                          <Link2 size={10} />
                          Auto-selects:{" "}
                          {directDeps.map(getShortName).join(", ")}
                        </span>
                      )}
                      {activeDependents.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/30">
                          Required by active module
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* CTA Submit Button */}
        <div className="mt-8 flex justify-end">
          <button
            onClick={handleContinue}
            className="w-full sm:w-auto bg-orange-600 hover:bg-orange-500 text-white font-bold px-8 py-3.5 rounded-xl flex items-center justify-center gap-3 text-base shadow-xl shadow-orange-600/20 transition-all active:scale-[0.98] cursor-pointer"
          >
            Continue
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;