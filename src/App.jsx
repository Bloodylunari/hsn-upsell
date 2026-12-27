import React, { useState, useEffect } from "react";
import {
  Search,
  Sparkles,
  CheckCircle2,
  XCircle,
  MessageSquareQuote,
  ShieldAlert,
  RotateCcw,
  Check,
  Loader2,
  Globe,
  ExternalLink,
} from "lucide-react";

const STATS_KEY = "hsn-live-stats-v1";

// Two starter examples so the screen is immediately usable before the first live search.
const STARTER_ITEMS = [
  {
    itemNumber: "931-535",
    mainItem: "Tech Impressions Detachable Surge Protector Tower",
    category: "Electronics",
    badge: "Sample",
    upsellName: "2-Year Electronics Protection Plan",
    upsellPrice: "$9.95",
    benefits: [
      "Covers power surges, accidental drops, and electrical failure",
      "Zero deductible with free two-way replacement shipping",
    ],
    script:
      "You made a fantastic pick with the Tech Impressions Surge Protector Tower! Since it's going to power your everyday devices, let's bundle it with the 2-Year Protection Plan for just $9.95—it covers surges and accidental drops, and it has zero deductible with free replacement shipping. Keep in mind this protection can only be added right now during your purchase, so should I include it before we wrap up?",
    objections: {
      expensive:
        "I completely understand! At $9.95 for two full years, it's under 50 cents a month—and remember, it can only be added today at checkout.",
      notNow:
        "No problem at all—just a quick heads-up that protection coverage can't be added after today's order closes.",
      alreadyHave:
        "Got it! The manufacturer covers basic defects, while bundling this plan covers surges and drops too.",
    },
  },
  {
    itemNumber: "859-687",
    mainItem: "Kitchen HQ 3-in-1 Electric Spiralizer",
    category: "Kitchen",
    badge: "Sample",
    upsellName: "Kitchen HQ Prep & Storage Container Set",
    upsellPrice: "$16.95",
    benefits: [
      "Keeps pre-cut zoodles and fresh veggies crisp for days",
      "BPA-free, stackable, and top-rack dishwasher safe",
    ],
    script:
      "You're going to love cooking with the Kitchen HQ 3-in-1 Spiralizer—such a smart pick! While we have your order open, many shoppers bundle the Prep & Storage Container Set for $16.95 because it keeps your zoodles crisp for days and is BPA-free and dishwasher safe. We only have limited stock left at this bundle price today, so would you like me to add it to your box?",
    objections: {
      expensive:
        "I hear you—and since you're already saving on the spiralizer today, bundling the containers now saves you an extra shipping fee later.",
      notNow:
        "Totally fine! Just keep in mind this special bundle pricing ends tonight.",
      alreadyHave:
        "Love that you're already organized in the kitchen! I'll keep your order as is.",
    },
  },
];

export default function App() {
  const [query, setQuery] = useState("931-535");
  const [selectedItem, setSelectedItem] = useState(STARTER_ITEMS[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [activeObjection, setActiveObjection] = useState(null);
  const [callFeedback, setCallFeedback] = useState("");

  const [stats, setStats] = useState(() => {
    try {
      const saved = localStorage.getItem(STATS_KEY);
      return saved ? JSON.parse(saved) : { accepted: 0, declined: 0 };
    } catch {
      return { accepted: 0, declined: 0 };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage errors
    }
  }, [stats]);

  async function handleSearch(e) {
    if (e) e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;

    setIsLoading(true);
    setErrorMsg("");
    setActiveObjection(null);
    setCallFeedback("");

    try {
      const res = await fetch(`/api/lookup?item=${encodeURIComponent(cleaned)}`);
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Could not look up that item right now.");
        setSelectedItem(null);
      } else {
        setSelectedItem(data);
      }
    } catch {
      setErrorMsg(
        "Live lookup couldn't connect. Make sure the app is deployed on Vercel with GEMINI_API_KEY set."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSelectStarter(item) {
    setQuery(item.itemNumber);
    setSelectedItem(item);
    setErrorMsg("");
    setActiveObjection(null);
    setCallFeedback("");
  }

  function handleLogCompliance(outcome) {
    setStats((prev) => ({
      ...prev,
      [outcome]: prev[outcome] + 1,
    }));
    setCallFeedback(
      outcome === "accepted"
        ? "Logged: Upsell Accepted!"
        : "Logged: Offered (Customer Declined)"
    );
    setActiveObjection(null);
  }

  function handleNextCall() {
    setQuery("");
    setSelectedItem(null);
    setErrorMsg("");
    setActiveObjection(null);
    setCallFeedback("");
  }

  const totalCalls = stats.accepted + stats.declined;
  const acceptRate =
    totalCalls > 0 ? Math.round((stats.accepted / totalCalls) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#F4F7FA] pb-28 text-slate-900">
      {/* HSN-Inspired Sticky Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 pb-3 pt-3 shadow-sm">
        <div className="mx-auto max-w-md space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0077C8] text-[11px] font-black tracking-tight text-white shadow-sm">
                HSN
              </div>
              <div>
                <h1 className="text-sm font-bold leading-tight text-[#004B87]">
                  Upsell Assist Live
                </h1>
                <p className="text-[11px] font-medium text-slate-500">
                  {totalCalls} calls • {stats.accepted} accepted ({acceptRate}%)
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF5FC] px-2.5 py-1 text-[11px] font-bold text-[#0077C8]">
              <Globe className="h-3 w-3" />
              Live Web
            </span>
          </div>

          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0077C8]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type any HSN item #..."
                aria-label="HSN item number"
                className="w-full rounded-full border-2 border-[#0077C8]/30 bg-[#F8FBFE] py-2.5 pl-10 pr-4 text-base font-semibold text-slate-900 placeholder-slate-400 focus:border-[#0077C8] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full bg-[#0077C8] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#005FA3] disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Find"
              )}
            </button>
          </form>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-[11px] font-semibold text-slate-400">Try:</span>
            {STARTER_ITEMS.map((item) => {
              const isSelected =
                selectedItem?.itemNumber === item.itemNumber;
              return (
                <button
                  key={item.itemNumber}
                  type="button"
                  onClick={() => handleSelectStarter(item)}
                  className={`flex-shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                    isSelected
                      ? "bg-[#0077C8] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-[#EBF5FC] hover:text-[#0077C8]"
                  }`}
                >
                  #{item.itemNumber}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-md px-4 pt-4">
        {isLoading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#0077C8]" />
            <p className="mt-3 text-sm font-bold text-[#004B87]">
              Searching online for #{query.trim()}...
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Building your 4-pillar upsell script (takes 2–4 seconds).
            </p>
          </div>
        )}

        {!isLoading && errorMsg && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center">
            <p className="text-sm font-bold text-rose-800">{errorMsg}</p>
            {query.trim() && (
              <a
                href={`https://www.hsn.com/search?query=${encodeURIComponent(
                  query.trim()
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0077C8] px-4 py-2 text-xs font-bold text-white"
              >
                <span>Open #{query.trim()} on HSN.com</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        {!isLoading && !errorMsg && selectedItem && (
          <div className="space-y-3.5">
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-[#004B87] px-2.5 py-0.5 text-xs font-bold text-white">
                    #{selectedItem.itemNumber}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {selectedItem.category}
                  </span>
                  <span className="rounded-full bg-[#D81B60] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    {selectedItem.badge || "Live"}
                  </span>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                  Bundle {selectedItem.upsellPrice}
                </span>
              </div>

              <p className="mt-2 text-xs font-medium text-slate-500">
                Main Order:{" "}
                <span className="font-semibold text-slate-800">
                  {selectedItem.mainItem}
                </span>
              </p>

              <h2 className="mt-2 flex items-center gap-1.5 text-lg font-bold text-[#0077C8]">
                <Sparkles className="h-5 w-5 flex-shrink-0" />
                <span>{selectedItem.upsellName}</span>
              </h2>

              <div className="mt-3 border-t border-slate-100 pt-3">
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  2 Key Benefits to Mention
                </p>
                <ul className="space-y-1.5">
                  {(selectedItem.benefits || []).slice(0, 2).map((benefit, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-sm font-medium text-slate-700"
                    >
                      <span className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-[#0077C8] text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="rounded-2xl border-2 border-[#0077C8]/30 bg-[#EBF5FC] p-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#004B87]">
                <MessageSquareQuote className="h-4 w-4 text-[#0077C8]" />
                <span>Read This Script</span>
              </div>

              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {["Compliment", "Bundle", "2 Benefits", "Urgency"].map((pillar) => (
                  <span
                    key={pillar}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#004B87] shadow-sm"
                  >
                    <Check className="h-3 w-3 text-emerald-600" />
                    {pillar}
                  </span>
                ))}
              </div>

              <p className="text-base font-medium leading-relaxed text-slate-900">
                "{selectedItem.script}"
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <ShieldAlert className="h-4 w-4 text-[#D81B60]" />
                <span>If Customer Says...</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "expensive", label: "Too expensive" },
                  { id: "notNow", label: "Not right now" },
                  { id: "alreadyHave", label: "Already have" },
                ].map((tab) => {
                  const isActive = activeObjection === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        setActiveObjection(isActive ? null : tab.id)
                      }
                      className={`rounded-xl px-2 py-2 text-xs font-bold transition ${
                        isActive
                          ? "bg-[#D81B60] text-white shadow-sm"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {activeObjection && selectedItem.objections?.[activeObjection] && (
                <div className="mt-3 rounded-xl border border-pink-200 bg-pink-50/70 p-3 text-sm font-medium leading-relaxed text-slate-800">
                  "{selectedItem.objections[activeObjection]}"
                </div>
              )}
            </section>

            {callFeedback && (
              <div className="rounded-xl bg-emerald-600 px-4 py-2.5 text-center text-sm font-bold text-white shadow-sm">
                {callFeedback}
              </div>
            )}
          </div>
        )}

        {!isLoading && !errorMsg && !selectedItem && (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-bold text-slate-800">
              Type any HSN item number and tap Find
            </p>
            <p className="mt-1 text-xs text-slate-500">
              The backend will look it up online and build your 4-pillar script automatically.
            </p>
          </div>
        )}
      </main>

      {/* Thumb-Friendly Bottom Compliance Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-2">
          <button
            type="button"
            disabled={!selectedItem}
            onClick={() => handleLogCompliance("accepted")}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-600 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-40"
          >
            <CheckCircle2 className="h-4 w-4" />
            Accepted
          </button>

          <button
            type="button"
            disabled={!selectedItem}
            onClick={() => handleLogCompliance("declined")}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0077C8] py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#005FA3] disabled:opacity-40"
          >
            <XCircle className="h-4 w-4" />
            Offered (No)
          </button>

          <button
            type="button"
            onClick={handleNextCall}
            aria-label="Clear for next call"
            className="flex items-center justify-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-3.5 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
          >
            <RotateCcw className="h-4 w-4" />
            Next
          </button>
        </div>
      </footer>
    </div>
  );
}
