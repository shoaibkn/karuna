"use client";

import { useSignInWithEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";

import { api } from "@/convex/_generated/api";

/**
 * Landing page for the emailed sign-in link. The link carries a `code`; the
 * browser must also hold the secret created when the link was requested, which
 * is why this page cannot be opened somewhere else.
 */
function VerifyInner() {
  const params = useSearchParams();
  const emailCode = params.get("code");

  if (emailCode === null) {
    return (
      <p className="text-[#5C5A54]">
        This link is incomplete. Request a new one from the{" "}
        <Link href="/signin" className="font-semibold text-[#1B4332] underline">
          sign-in page
        </Link>
        .
      </p>
    );
  }

  return <VerifyWithCode emailCode={emailCode} />;
}

function VerifyWithCode({ emailCode }: { emailCode: string }) {
  const state = useSignInWithEmailMagicLink(api.auth, { emailCode });

  if (state.status === "loading") {
    return <p className="text-[#5C5A54]">Signing you in…</p>;
  }

  if (state.status === "complete") {
    return (
      <div>
        <h1 className="text-2xl font-bold text-[#1B4332]">You are signed in</h1>
        <Link
          href="/map"
          className="mt-6 inline-block rounded-full bg-[#1B4332] px-5 py-2.5 font-semibold text-white"
        >
          Go to the map
        </Link>
      </div>
    );
  }

  const message =
    state.userError.error === "MISSING_SECRET"
      ? "Open this link in the browser where you asked for it."
      : state.userError.error === "INCORRECT_CODE"
        ? "This is not the newest link. Use the latest email we sent."
        : "This link is no longer valid. Request a new one.";

  return (
    <div>
      <h1 className="text-2xl font-bold text-[#1B4332]">Could not sign you in</h1>
      <p role="alert" className="mt-3 text-[#D7263D]">
        {message}
      </p>
      <Link href="/signin" className="mt-6 inline-block font-semibold text-[#1B4332] underline">
        Request a new link
      </Link>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <main className="mx-auto max-w-md px-6 py-24">
      <Suspense>
        <VerifyInner />
      </Suspense>
    </main>
  );
}
