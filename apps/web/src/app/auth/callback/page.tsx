"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

/**
 * Landing page for the mobile OAuth redirect.
 *
 * The OAuth state that finishes the flow lives in the app's secure storage, not
 * here, so this page cannot sign anyone in. Its job is to hand the user back to
 * the app: with universal links configured the OS opens the app before this
 * page ever renders, and this is the fallback for when it does not.
 */
function CallbackInner() {
  const params = useSearchParams();
  const code = params.get("code");
  const error = params.get("error");

  const appLink =
    code !== null
      ? `karuna://auth/callback?code=${encodeURIComponent(code)}`
      : "karuna://auth/callback";

  return (
    <main className="mx-auto max-w-md px-6 py-24">
      <h1 className="text-2xl font-bold text-[#1B4332]">
        {error !== null ? "Sign-in did not finish" : "Return to Karuna"}
      </h1>
      <p className="mt-3 text-[#5C5A54]">
        {error !== null
          ? "Google reported that the sign-in was cancelled. Open the app to try again."
          : "Sign-in continues in the Karuna app. Open it to finish."}
      </p>

      <a
        href={appLink}
        className="mt-8 inline-block rounded-full bg-[#1B4332] px-6 py-3 font-semibold text-white"
      >
        Open Karuna
      </a>

      <p className="mt-6 text-sm text-[#8A877E]">
        On a desktop? Sign in on the web instead —{" "}
        <Link href="/signin" className="underline">
          go to sign-in
        </Link>
        .
      </p>
    </main>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense>
      <CallbackInner />
    </Suspense>
  );
}
