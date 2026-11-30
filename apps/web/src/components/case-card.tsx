"use client";

import Link from "next/link";

import { CONDITION_META, SPECIES_META, URGENCY_META } from "@karuna/shared";
import { urgencyColor } from "@karuna/ui";

type CaseItem = {
  _id: string;
  title: string;
  description: string;
  species: keyof typeof SPECIES_META;
  condition: keyof typeof CONDITION_META;
  urgency: keyof typeof URGENCY_META;
  status: string;
  address: string;
  landmark?: string | null;
  exactLocation: boolean;
  _creationTime: number;
};

export function CaseCard({ caseItem }: { caseItem: CaseItem }) {
  const species = SPECIES_META[caseItem.species];
  const condition = CONDITION_META[caseItem.condition];
  const urgency = URGENCY_META[caseItem.urgency];

  return (
    <Link
      href={`/cases/${caseItem._id}`}
      className="block rounded-2xl border border-[#E3DFD6] bg-white p-4 transition-colors hover:border-[#1B4332]"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold leading-snug text-[#1A1A18]">{caseItem.title}</h2>
        <span
          className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
          style={{ backgroundColor: urgencyColor(caseItem.urgency) }}
        >
          {urgency.label}
        </span>
      </div>

      <p className="mt-1.5 line-clamp-2 text-sm text-[#5C5A54]">{caseItem.description}</p>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8A877E]">
        <span>{species.label}</span>
        <span aria-hidden>·</span>
        <span>{condition.label}</span>
        <span aria-hidden>·</span>
        <span>{caseItem.landmark ?? caseItem.address}</span>
        {!caseItem.exactLocation && (
          <>
            <span aria-hidden>·</span>
            <span>approximate pin</span>
          </>
        )}
      </div>
    </Link>
  );
}
