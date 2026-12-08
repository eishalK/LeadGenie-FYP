import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import axios from "axios";

const PublicLandingView = () => {
  const { slug } = useParams();
  const [funnel, setFunnel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Lead Opt-In Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Prevent React StrictMode double-mounting from counting 2 visits per page load
  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;

    const loadFunnel = async () => {
      try {
        const res = await axios.get(`/api/funnels/public/${slug}`);
        setFunnel(res.data.funnel);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    loadFunnel();
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      return toast.error("Please enter your name and email.");
    }

    setSubmitting(true);
    try {
      await axios.post(`/api/funnels/public/${slug}/lead`, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        company: company.trim(),
      });
      setSubmitted(true);
      toast.success("Thank you! Your request has been received.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070314] text-white flex items-center justify-center">
        <p className="text-xs text-gray-400 animate-pulse">Loading page...</p>
      </div>
    );
  }

  if (notFound || !funnel) {
    return (
      <div className="min-h-screen bg-[#070314] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold">Page Not Found</h1>
          <p className="text-xs text-gray-400">
            This landing page may have been unpublished or removed.
          </p>
        </div>
      </div>
    );
  }

  const isSplitLayout =
    funnel.template === "Product Launch Split Screen" ||
    funnel.template === "Modern Hero Matrix Layout";

  return (
    <div className="min-h-screen bg-[#070314] text-white flex flex-col justify-center items-center p-6 md:p-12 relative overflow-hidden">
      {/* Subtle Ambient Glow */}
      <div className="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-orange-600/15 blur-[140px] rounded-full pointer-events-none" />

      <div
        className={`max-w-5xl w-full z-10 ${
          isSplitLayout
            ? "grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
            : "max-w-xl mx-auto text-center space-y-8"
        }`}
      >
        {/* HERO COPY */}
        <div className={isSplitLayout ? "lg:col-span-7 space-y-5" : "space-y-4"}>
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-medium ${
              !isSplitLayout ? "mx-auto" : ""
            }`}
          >
            <Sparkles size={13} />
            <span>{funnel.title}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            {funnel.headline}
          </h1>

          {funnel.subheadline && (
            <p className="text-sm sm:text-base text-gray-400 leading-relaxed max-w-xl mx-auto lg:mx-0">
              {funnel.subheadline}
            </p>
          )}

          {isSplitLayout && (
            <div className="pt-2 flex items-center gap-2 text-xs text-gray-500">
              <ShieldCheck size={15} className="text-emerald-400" />
              <span>Instant access · No spam · Unsubscribe anytime</span>
            </div>
          )}
        </div>

        {/* OPT-IN FORM CARD */}
        <div className={isSplitLayout ? "lg:col-span-5" : "w-full text-left"}>
          <div className="bg-gradient-to-b from-white/[0.08] to-white/[0.02] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl backdrop-blur-xl">
            {submitted ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 size={28} />
                </div>
                <h3 className="text-lg font-bold">You're In!</h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  We've received your information and will be in touch shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full bg-[#12092b]/90 border border-white/10 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-300 font-medium mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="w-full bg-[#12092b]/90 border border-white/10 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-orange-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-300 font-medium mb-1">
                      Phone (Optional)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 555 0192"
                      className="w-full bg-[#12092b]/90 border border-white/10 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-300 font-medium mb-1">
                      Company (Optional)
                    </label>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Acme Inc."
                      className="w-full bg-[#12092b]/90 border border-white/10 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl text-xs transition-all shadow-lg shadow-orange-600/25 flex items-center justify-center gap-2 cursor-pointer mt-2"
                >
                  <span>
                    {submitting ? "Submitting..." : funnel.ctaText || "Get Instant Access"}
                  </span>
                  <ArrowRight size={14} />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicLandingView;