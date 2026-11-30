"use client";

import { useMutation, useQuery } from "convex/react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { COMMITMENT_META, CONDITION_META, SPECIES_META, URGENCY_META } from "@karuna/shared";
import { statusColor, urgencyColor } from "@karuna/ui";

const COMMITMENT_OPTIONS = ["rescue", "foster", "transport", "funding", "medical", "feeding"] as const;

export default function CasePage() {
  const params = useParams<{ id: string }>();
  const caseId = params.id as Id<"cases">;

  const caseData = useQuery(api.cases.getById, { caseId });
  const commitments = useQuery(api.caseCommitments.listForCase, { caseId });
  const updates = useQuery(api.caseUpdates.listForCase, { caseId });
  const offer = useMutation(api.caseCommitments.offer);

  const [showCommit, setShowCommit] = useState(false);
  const [note, setNote] = useState("");
  const [notSignedIn, setNotSignedIn] = useState(false);

  if (caseData === undefined) {
    return <p className="mx-auto max-w-3xl px-6 py-24 text-[#5C5A54]">Loading case…</p>;
  }

  if (caseData === null) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24">
        <h1 className="text-2xl font-bold text-[#1B4332]">Case not found</h1>
        <Link href="/map" className="mt-4 inline-block text-[#1B4332] underline">
          Back to the map
        </Link>
      </main>
    );
  }

  const species = SPECIES_META[caseData.species];
  const condition = CONDITION_META[caseData.condition];
  const urgency = URGENCY_META[caseData.urgency];
  const statusLabel = caseData.status.replace(/_/g, " ");

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link href="/map" className="text-sm font-medium text-[#5C5A54] hover:text-[#1B4332]">
        ← Back to the map
      </Link>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full px-3 py-1 text-xs font-bold text-white"
            style={{ backgroundColor: urgencyColor(caseData.urgency) }}
          >
            {urgency.label}
          </span>
          <span
            className="rounded-full px-3 py-1 text-xs font-bold text-white"
            style={{ backgroundColor: statusColor(caseData.status as never) }}
          >
            {statusLabel}
          </span>
          {!caseData.exactLocation && (
            <span className="rounded-full border border-[#E3DFD6] bg-white px-3 py-1 text-xs font-medium text-[#5C5A54]">
              Approximate location
            </span>
          )}
        </div>

        <h1 className="mt-3 text-3xl font-bold leading-tight text-[#1B4332]">
          {caseData.title}
        </h1>
        <p className="mt-2 text-sm text-[#5C5A54]">
          {species.label} · {condition.label} · {caseData.landmark ?? caseData.address}
        </p>
      </header>

      <p className="mt-6 whitespace-pre-line text-[#2B2A26]">{caseData.description}</p>

      {caseData.photoIds.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {caseData.photoIds.map((photoId: string) => (
            <PhotoTile key={photoId} storageId={photoId} alt={caseData.title} />
          ))}
        </div>
      )}

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1B4332]">
            Helping ({commitments?.length ?? 0})
          </h2>
          <button
            type="button"
            onClick={() => setShowCommit((open) => !open)}
            className="rounded-full bg-[#D98324] px-5 py-2 text-sm font-bold text-[#1A1A18]"
          >
            I can help
          </button>
        </div>

        {showCommit && (
          <div className="mt-4 rounded-2xl border border-[#E3DFD6] bg-white p-4">
            <p className="text-sm font-semibold text-[#1B4332]">How can you help?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {COMMITMENT_OPTIONS.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={async () => {
                    setNotSignedIn(false);
                    try {
                      await offer({ caseId, kind, note: note.trim() || undefined });
                      setShowCommit(false);
                      setNote("");
                    } catch {
                      setNotSignedIn(true);
                    }
                  }}
                  className="rounded-full border border-[#E3DFD6] px-4 py-2 text-sm font-medium text-[#1B4332] hover:border-[#1B4332]"
                >
                  {COMMITMENT_META[kind].label}
                </button>
              ))}
            </div>
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add a short note (optional)"
              className="mt-3 w-full rounded-xl border border-[#E3DFD6] px-4 py-2.5 text-sm outline-none focus:border-[#1B4332]"
            />
            {notSignedIn && (
              <p className="mt-2 text-sm text-[#D7263D]">
                Sign in first to offer help.
              </p>
            )}
          </div>
        )}

        <ul className="mt-4 space-y-2">
          {(commitments ?? []).map((commitment) => (
            <li
              key={commitment._id}
              className="flex items-center justify-between rounded-xl border border-[#E3DFD6] bg-white px-4 py-3 text-sm"
            >
              <span className="font-medium text-[#1A1A18]">
                {COMMITMENT_META[commitment.kind].label}
                {commitment.note ? ` — ${commitment.note}` : ""}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wide text-[#8A877E]">
                {commitment.status}
              </span>
            </li>
          ))}
          {commitments?.length === 0 && (
            <li className="text-sm text-[#8A877E]">
              Nobody has offered yet. You could be the first.
            </li>
          )}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-[#1B4332]">Updates</h2>
        <ol className="mt-4 space-y-3 border-l-2 border-[#E3DFD6] pl-4">
          {(updates ?? []).map((update) => (
            <li key={update._id} className="relative">
              <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#D98324]" />
              <p className="text-sm text-[#1A1A18]">
                {update.body ??
                  `Status changed${update.statusTo ? ` to ${update.statusTo.replace(/_/g, " ")}` : ""}`}
              </p>
              <p className="text-xs text-[#8A877E]">
                {update.author?.name ?? "Someone"} · {new Date(update._creationTime).toLocaleString()}
              </p>
            </li>
          ))}
          {updates?.length === 0 && (
            <li className="text-sm text-[#8A877E]">No updates yet.</li>
          )}
        </ol>
      </section>
    </main>
  );
}

function PhotoTile({ storageId, alt }: { storageId: string; alt: string }) {
  const url = useQuery(api.community.photoUrl, { storageId: storageId as never });
  return (
    <div className="relative aspect-square overflow-hidden rounded-xl bg-[#F2F0EB]">
      {url ? (
        <Image src={url} alt={alt} fill sizes="(max-width: 640px) 50vw, 33vw" className="object-cover" />
      ) : null}
    </div>
  );
}
