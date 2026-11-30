"use client";

import { useQuery } from "convex/react";
import { useMemo, useState } from "react";

import { api } from "@/convex/_generated/api";
import { CaseCard } from "@/components/case-card";
import { MapCanvas } from "@/components/map-canvas";
import type { Urgency } from "@karuna/shared";

const URGENCIES: Array<{ value: Urgency | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

// Bengaluru city centre as the default view until geolocation resolves.
const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 };
const DEFAULT_ZOOM_BOUNDS = {
  ne: { lat: 13.05, lng: 77.68 },
  sw: { lat: 12.89, lng: 77.51 },
};

export default function MapPage() {
  const [urgency, setUrgency] = useState<Urgency | "all">("all");
  const [bounds, setBounds] = useState(DEFAULT_ZOOM_BOUNDS);

  const result = useQuery(api.cases.inViewport, {
    ne: bounds.ne,
    sw: bounds.sw,
    ...(urgency === "all" ? {} : { urgency }),
  });

  const cases = useMemo(() => result?.cases ?? [], [result]);

  const counts = useMemo(() => {
    const byUrgency: Record<string, number> = {};
    for (const c of cases) byUrgency[c.urgency] = (byUrgency[c.urgency] ?? 0) + 1;
    return byUrgency;
  }, [cases]);

  return (
    <main className="flex min-h-screen flex-col">
      <header className="border-b border-[#E3DFD6] bg-white px-6 py-4">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D98324]">
              Live map
            </p>
            <h1 className="text-xl font-bold text-[#1B4332]">
              Animals reported nearby
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {URGENCIES.map((option) => {
              const active = urgency === option.value;
              const count =
                option.value === "all"
                  ? cases.length
                  : (counts[option.value] ?? 0);
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setUrgency(option.value)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                    active
                      ? "border-[#1B4332] bg-[#1B4332] text-white"
                      : "border-[#E3DFD6] bg-white text-[#5C5A54] hover:border-[#1B4332]"
                  }`}
                >
                  {option.label}
                  <span className="ml-1.5 opacity-60">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-6 py-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-h-[420px] overflow-hidden rounded-2xl border border-[#E3DFD6]">
          <MapCanvas
            cases={cases}
            center={DEFAULT_CENTER}
            onBoundsChange={setBounds}
          />
        </div>

        <section className="flex flex-col gap-3">
          {result === undefined && (
            <p className="text-sm text-[#5C5A54]">Loading cases…</p>
          )}

          {result?.truncated === true && (
            <p className="rounded-xl border border-[#E0A800] bg-[#FFF8E1] px-4 py-2 text-sm text-[#7A5C00]">
              Showing the first {cases.length} cases. Zoom in to see the rest.
            </p>
          )}

          {result !== undefined && cases.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#E3DFD6] bg-white p-8 text-center">
              <p className="font-semibold text-[#1B4332]">Nothing reported here yet</p>
              <p className="mt-1 text-sm text-[#5C5A54]">
                If you have seen an animal in distress, post the first report.
              </p>
            </div>
          )}

          <div className="flex max-h-[65vh] flex-col gap-3 overflow-y-auto pr-1">
            {cases.map((caseItem) => (
              <CaseCard key={caseItem._id} caseItem={caseItem} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
