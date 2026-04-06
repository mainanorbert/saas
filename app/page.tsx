"use client";

import Link from "next/link";
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from "@clerk/nextjs";

type Feature = {
  title: string;
  description: string;
  icon: string;
};

const features: Feature[] = [
  {
    title: "Streamed ideas",
    description:
      "Token-by-token output from your FastAPI backend so users see results as they arrive.",
    icon: "◇",
  },
  {
    title: "Markdown-native",
    description:
      "Headings, lists, and emphasis render cleanly in the generator for readable briefs.",
    icon: "¶",
  },
  {
    title: "Accounts with Clerk",
    description:
      "Sign-in, profiles, and session handling without rebuilding auth yourself.",
    icon: "◆",
  },
];

/**
 * Renders the marketing home page with navigation and CTAs into the product.
 */
export default function Home() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-zinc-50 font-sans dark:bg-zinc-950">
      <div
        className="pointer-events-none absolute inset-0 opacity-80 dark:opacity-50"
        aria-hidden
      >
        <div className="absolute -left-40 -top-40 h-[22rem] w-[22rem] rounded-full bg-violet-300/40 blur-3xl dark:bg-violet-600/20" />
        <div className="absolute -bottom-48 left-1/3 h-[26rem] w-[26rem] rounded-full bg-sky-300/35 blur-3xl dark:bg-sky-600/15" />
        <div className="absolute -right-32 top-1/3 h-72 w-72 rounded-full bg-amber-200/30 blur-3xl dark:bg-amber-500/10" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col px-5 pb-16 pt-6 sm:px-8">
        <header className="flex items-center justify-between gap-4 border-b border-zinc-200/80 pb-6 dark:border-zinc-800/80">
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
          >
            Agent Ideas
          </Link>

          <nav
            className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-10 text-sm font-medium text-zinc-600 md:flex dark:text-zinc-400"
            aria-label="Main"
          >
            <Link
              href="/product"
              className="transition hover:text-zinc-950 dark:hover:text-zinc-100"
            >
              Generator
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <SignedOut>
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="rounded-full px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-200/90 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  Sign in
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button
                  type="button"
                  className="rounded-full bg-zinc-950 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  Sign up
                </button>
              </SignUpButton>
            </SignedOut>
            <SignedIn>
              <Link
                href="/product"
                className="hidden rounded-full px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-200/90 sm:inline dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Generator
              </Link>
              <UserButton
                afterSignOutUrl="/"
                appearance={{
                  elements: {
                    avatarBox: "h-9 w-9 ring-2 ring-zinc-200 dark:ring-zinc-700",
                  },
                }}
              />
            </SignedIn>
          </div>
        </header>

        <main className="flex flex-1 flex-col">
          <section className="mx-auto flex max-w-3xl flex-col items-center pt-16 text-center sm:pt-20">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
              FastAPI · Next.js · Clerk
            </p>
            <h1 className="text-balance text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50">
              Turn AI agents into{" "}
              <span className="bg-gradient-to-r from-violet-600 to-sky-600 bg-clip-text text-transparent dark:from-violet-400 dark:to-sky-400">
                business ideas
              </span>{" "}
              your users can ship
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
              A minimal stack for streaming LLM output through a Python API,
              rendering rich markdown in the browser, and gating access with
              Clerk.
            </p>

            <div className="bg-white/80 backdrop-blur-lg dark:bg-gray-800/80 mx-auto mb-8 mt-10 max-w-sm rounded-xl p-6">
              <h3 className="mb-2 text-2xl font-bold text-zinc-950 dark:text-zinc-50">
                Premium Subscription
              </h3>
              <p className="mb-2 text-4xl font-bold text-blue-600 dark:text-blue-400">
                $10
                <span className="text-lg font-normal text-gray-600 dark:text-gray-400">
                  /month
                </span>
              </p>
              <ul className="mb-6 text-left text-gray-600 dark:text-gray-400">
                <li className="mb-2">✓ Unlimited idea generation</li>
                <li className="mb-2">✓ Advanced AI models</li>
                <li className="mb-2">✓ Priority support</li>
              </ul>
            </div>

            <SignedOut>
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="transform rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-4 text-lg font-bold text-white transition-all hover:scale-105 hover:from-blue-700 hover:to-indigo-700"
                >
                  Start Your Free Trial
                </button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <Link
                href="/product"
                className="inline-flex transform items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-4 text-lg font-bold text-white transition-all hover:scale-105 hover:from-blue-700 hover:to-indigo-700"
              >
                Access Premium Features
              </Link>
            </SignedIn>
          </section>

          <section
            className="mx-auto mt-20 grid max-w-4xl gap-5 sm:grid-cols-3 sm:gap-6"
            aria-labelledby="features-heading"
          >
            <h2 id="features-heading" className="sr-only">
              Features
            </h2>
            {features.map((feature) => (
              <article
                key={feature.title}
                className="rounded-2xl border border-zinc-200/90 bg-white/70 p-6 text-left shadow-sm backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900/60"
              >
                <span
                  className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 text-lg text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  aria-hidden
                >
                  {feature.icon}
                </span>
                <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {feature.description}
                </p>
              </article>
            ))}
          </section>

          <section className="mx-auto mt-16 w-full max-w-3xl">
            <div className="rounded-3xl border border-zinc-200/90 bg-gradient-to-br from-white to-zinc-50 p-8 text-center shadow-sm dark:border-zinc-800 dark:from-zinc-900 dark:to-zinc-950 sm:p-10">
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
                Ready when you are
              </p>
              <p className="mt-3 text-lg text-zinc-700 dark:text-zinc-300">
                Subscribers get full access to the streaming generator on the
                product page.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <SignedIn>
                  <Link
                    href="/product"
                    className="inline-flex items-center justify-center rounded-full bg-zinc-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                  >
                    Go to generator
                  </Link>
                </SignedIn>
                <SignedOut>
                  <SignUpButton mode="modal">
                    <button
                      type="button"
                      className="inline-flex items-center justify-center rounded-full bg-zinc-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                    >
                      Create free account
                    </button>
                  </SignUpButton>
                </SignedOut>
              </div>
            </div>
          </section>
        </main>

        <footer className="mt-auto border-t border-zinc-200/80 pt-8 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-500">
          <p>Agent Ideas — Next.js frontend, FastAPI streaming API.</p>
        </footer>
      </div>
    </div>
  );
}