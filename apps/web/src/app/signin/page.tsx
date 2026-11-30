"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useSendEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/react";
import { useSignInWithGoogle } from "@convex-dev/auth/methods/google/react";
import { useConvexAuth } from "convex/react";
import Link from "next/link";
import { useState } from "react";

import { api } from "@/convex/_generated/api";

export default function SignInPage() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signOut } = useAuthActions();
  const { signIn: signInWithGoogle } = useSignInWithGoogle(api.auth);
  const { sendMagicLink, pending: emailPending } = useSendEmailMagicLink(api.auth);

  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [googlePending, setGooglePending] = useState(false);

  if (isLoading) {
    return <p className="mx-auto max-w-md px-6 py-24 text-[#5C5A54]">Loading…</p>;
  }

  if (isAuthenticated) {
    return (
      <main className="mx-auto max-w-md px-6 py-24">
        <h1 className="text-2xl font-bold text-[#1B4332]">You are signed in</h1>
        <p className="mt-2 text-[#5C5A54]">
          Continue to the map, or switch accounts.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/map"
            className="rounded-full bg-[#1B4332] px-5 py-2.5 font-semibold text-white"
          >
            Go to the map
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="rounded-full border border-[#E3DFD6] bg-white px-5 py-2.5 font-semibold text-[#1B4332]"
          >
            Sign out
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-6 py-24">
      <h1 className="text-2xl font-bold text-[#1B4332]">Join Karuna</h1>
      <p className="mt-2 text-[#5C5A54]">
        Sign in to report an animal, follow a case, or offer to help.
      </p>

      <button
        type="button"
        disabled={googlePending}
        onClick={async () => {
          setGooglePending(true);
          try {
            await signInWithGoogle();
          } finally {
            setGooglePending(false);
          }
        }}
        className="mt-8 w-full rounded-full bg-[#1B4332] px-5 py-3 font-semibold text-white disabled:opacity-60"
      >
        {googlePending ? "Opening Google…" : "Continue with Google"}
      </button>

      <div className="my-6 flex items-center gap-3 text-sm text-[#8A877E]">
        <span className="h-px flex-1 bg-[#E3DFD6]" />
        or
        <span className="h-px flex-1 bg-[#E3DFD6]" />
      </div>

      {sentTo === null ? (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setError(null);
            const result = await sendMagicLink({ email });
            if (result.success) {
              setSentTo(email);
              return;
            }
            setError(
              result.userError.error === "INVALID_EMAIL"
                ? "That email address does not look valid."
                : "Too many attempts. Please wait a little and try again.",
            );
          }}
        >
          <label htmlFor="email" className="text-sm font-medium text-[#5C5A54]">
            Email address
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 w-full rounded-xl border border-[#E3DFD6] bg-white px-4 py-3 outline-none focus:border-[#1B4332]"
            placeholder="you@example.com"
          />
          {error !== null && (
            <p role="alert" className="mt-2 text-sm font-medium text-[#D7263D]">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={emailPending}
            className="mt-4 w-full rounded-full border border-[#1B4332] px-5 py-3 font-semibold text-[#1B4332] disabled:opacity-60"
          >
            {emailPending ? "Sending…" : "Email me a sign-in link"}
          </button>
        </form>
      ) : (
        <div className="rounded-xl border border-[#E3DFD6] bg-white p-5">
          <h2 className="font-semibold text-[#1B4332]">Check your inbox</h2>
          <p className="mt-2 text-sm text-[#5C5A54]">
            We sent a sign-in link to <strong>{sentTo}</strong>.
          </p>
          <p className="mt-2 text-sm text-[#5C5A54]">
            Open it in this browser — the link only works where you requested it.
          </p>
        </div>
      )}
    </main>
  );
}
