"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export default function OrgDashboardPage() {
  const params = useParams<{ slug: string }>();
  const org = useQuery(api.organizations.getBySlug, { slug: params.slug });

  if (org === undefined) {
    return <p className="mx-auto max-w-4xl px-6 py-24 text-[#5C5A54]">Loading…</p>;
  }

  if (org === null) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-24">
        <h1 className="text-2xl font-bold text-[#1B4332]">Organisation not found</h1>
        <Link href="/orgs" className="mt-4 inline-block underline">
          All organisations
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-12">
      <Link href="/orgs" className="text-sm text-[#5C5A54] hover:text-[#1B4332]">
        ← Organisations
      </Link>

      <header className="mt-4">
        <div className="flex items-center gap-2">
          {org.verified && (
            <span className="rounded-full bg-[#D9E5DE] px-3 py-1 text-xs font-semibold text-[#1B4332]">
              Verified
            </span>
          )}
          <span className="text-xs uppercase tracking-wide text-[#8A877E]">{org.kind}</span>
        </div>
        <h1 className="mt-2 text-3xl font-bold text-[#1B4332]">{org.name}</h1>
        <p className="mt-3 max-w-2xl text-[#5C5A54]">{org.about}</p>
        <p className="mt-2 text-sm text-[#8A877E]">
          {org.cities.map((city) => city.name).join(", ")} · {org.memberCount} members
        </p>
      </header>

      <OrgQueue orgId={org._id} />
    </main>
  );
}

function OrgQueue({ orgId }: { orgId: Id<"organizations"> }) {
  const queue = useQuery(api.organizations.openCases, { orgId });
  const assign = useMutation(api.cases.assignToOrg);

  if (queue === undefined) {
    return <p className="mt-8 text-sm text-[#5C5A54]">Loading the case queue…</p>;
  }

  return (
    <section className="mt-10">
      <h2 className="text-lg font-bold text-[#1B4332]">Case queue</h2>
      <p className="mt-1 text-sm text-[#5C5A54]">
        Open cases in your service areas. Taking one assigns it to your organisation.
      </p>

      <ul className="mt-4 space-y-3">
        {queue.unassigned.slice(0, 20).map((caseItem) => (
          <li
            key={caseItem._id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3DFD6] bg-white px-4 py-3"
          >
            <div>
              <p className="font-medium text-[#1A1A18]">{caseItem.title}</p>
              <p className="text-xs text-[#8A877E]">
                {caseItem.urgency.toUpperCase()} · {caseItem.landmark ?? caseItem.address}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await assign({ caseId: caseItem._id, orgId });
                } catch {
                  // The server rejects callers without responder rights; the
                  // button stays visible so the rule is discoverable.
                }
              }}
              className="rounded-full bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white"
            >
              Take this case
            </button>
          </li>
        ))}
        {queue.unassigned.length === 0 && (
          <li className="text-sm text-[#8A877E]">Nothing open in your areas right now.</li>
        )}
      </ul>

      <h2 className="mt-10 text-lg font-bold text-[#1B4332]">
        Your cases ({queue.assigned.length})
      </h2>
      <ul className="mt-4 space-y-3">
        {queue.assigned.map((caseItem) => (
          <li
            key={caseItem._id}
            className="rounded-xl border border-[#E3DFD6] bg-white px-4 py-3"
          >
            <Link
              href={`/cases/${caseItem._id}`}
              className="font-medium text-[#1A1A18] hover:underline"
            >
              {caseItem.title}
            </Link>
            <p className="text-xs uppercase tracking-wide text-[#8A877E]">
              {caseItem.status.replace(/_/g, " ")}
            </p>
          </li>
        ))}
        {queue.assigned.length === 0 && (
          <li className="text-sm text-[#8A877E]">No cases assigned yet.</li>
        )}
      </ul>
    </section>
  );
}
