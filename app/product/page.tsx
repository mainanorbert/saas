"use client";

import { fetchEventSource } from "@microsoft/fetch-event-source";
import { Protect, PricingTable, UserButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

const DEFAULT_API_URL = "http://localhost:8000/api";

/**
 * Thrown from SSE onopen for failed HTTP responses so the client stops without retries.
 * onerror rethrows this without logging to avoid noisy console errors for handled cases.
 */
class Stream_fatal_error extends Error {
  constructor(message?: string) {
    super(message);
    this.name = "Stream_fatal_error";
  }
}

/**
 * Maps markdown elements to styled components for light/dark UI.
 */
function build_markdown_components(): Components {
  return {
    h1: ({ children }) => (
      <h1 className="mb-3 mt-6 text-2xl font-semibold tracking-tight text-gray-900 first:mt-0 dark:text-gray-50">
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2 className="mb-2 mt-5 text-xl font-semibold text-gray-900 first:mt-0 dark:text-gray-50">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="mb-2 mt-4 text-lg font-semibold text-gray-900 dark:text-gray-100">
        {children}
      </h3>
    ),
    p: ({ children }) => (
      <p className="mb-3 last:mb-0 leading-relaxed text-gray-700 dark:text-gray-300">
        {children}
      </p>
    ),
    ul: ({ children }) => (
      <ul className="mb-3 list-disc space-y-1 pl-6 text-gray-700 dark:text-gray-300">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="mb-3 list-decimal space-y-1 pl-6 text-gray-700 dark:text-gray-300">
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
    strong: ({ children }) => (
      <strong className="font-semibold text-gray-900 dark:text-gray-50">
        {children}
      </strong>
    ),
    em: ({ children }) => <em className="italic">{children}</em>,
    a: ({ href, children }) => (
      <a
        href={href}
        className="font-medium text-blue-600 underline underline-offset-2 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        target="_blank"
        rel="noopener noreferrer"
      >
        {children}
      </a>
    ),
    blockquote: ({ children }) => (
      <blockquote className="mb-3 border-l-2 border-gray-300 pl-4 italic text-gray-600 dark:border-gray-600 dark:text-gray-400">
        {children}
      </blockquote>
    ),
    code: ({ className, children, ...props }) => {
      const is_inline = !className;
      if (is_inline) {
        return (
          <code
            className="rounded bg-gray-200 px-1.5 py-0.5 font-mono text-[0.9em] text-gray-900 dark:bg-gray-700 dark:text-gray-100"
            {...props}
          >
            {children}
          </code>
        );
      }
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    },
    pre: ({ children }) => (
      <pre className="mb-3 overflow-x-auto rounded-lg border border-gray-200 bg-gray-100 p-4 font-mono text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
        {children}
      </pre>
    ),
    hr: () => <hr className="my-6 border-gray-200 dark:border-gray-700" />,
    table: ({ children }) => (
      <div className="mb-3 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm text-gray-700 dark:text-gray-300">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="border-b border-gray-200 dark:border-gray-700">{children}</thead>
    ),
    tbody: ({ children }) => <tbody>{children}</tbody>,
    tr: ({ children }) => (
      <tr className="border-b border-gray-100 dark:border-gray-800">{children}</tr>
    ),
    th: ({ children }) => (
      <th className="px-3 py-2 font-semibold text-gray-900 dark:text-gray-50">
        {children}
      </th>
    ),
    td: ({ children }) => <td className="px-3 py-2">{children}</td>,
  };
}

const markdown_components = build_markdown_components();

type Idea_quota_error = {
  kind: "quota";
  title: string;
  message: string;
  upgrade_prompt: string;
};

type Idea_generic_error = {
  kind: "generic";
  text: string;
};

type Idea_error = Idea_quota_error | Idea_generic_error;

/**
 * Parses FastAPI JSON error bodies from a failed SSE open response.
 */
function parse_fastapi_stream_error(body: string): Idea_quota_error | null {
  try {
    const j = JSON.parse(body) as { detail?: unknown };
    const d = j.detail;
    if (d && typeof d === "object" && !Array.isArray(d)) {
      const o = d as Record<string, unknown>;
      if (o.code === "daily_limit_exceeded") {
        return {
          kind: "quota",
          title: String(o.title ?? "You've reached today's limit"),
          message: String(
            o.message ??
              "Your plan has a daily limit for generations. Try again tomorrow or upgrade.",
          ),
          upgrade_prompt: String(
            o.upgrade_prompt ??
              "Upgrade to Gold or another paid plan for more daily access.",
          ),
        };
      }
    }
  } catch {
    /* not JSON */
  }
  return null;
}

/**
 * Streams ideas from the FastAPI SSE endpoint after the user starts generation.
 */
function IdeaGenerator() {
  const { getToken } = useAuth();
  const [idea, setIdea] = useState("");
  const [idea_error, setIdeaError] = useState<Idea_error | null>(null);
  const [is_generating, setIsGenerating] = useState(false);
  const abort_ref = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abort_ref.current?.abort();
    };
  }, []);

  /**
   * Opens the SSE stream and appends tokens into markdown state until completion.
   */
  async function start_generation() {
    abort_ref.current?.abort();
    const abort = new AbortController();
    abort_ref.current = abort;

    setIdeaError(null);
    setIdea("");
    setIsGenerating(true);

    let buffer = "";
    const jwt = await getToken();
    if (!jwt) {
      setIdeaError({ kind: "generic", text: "Authentication required" });
      setIsGenerating(false);
      return;
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL;

    try {
      await fetchEventSource(apiUrl, {
        signal: abort.signal,
        headers: { Authorization: `Bearer ${jwt}` },
        async onopen(response) {
          if (response.ok) return;
          const body = await response.text().catch(() => "");
          const quota = parse_fastapi_stream_error(body);
          if (quota) {
            setIdeaError(quota);
          } else {
            setIdeaError({
              kind: "generic",
              text:
                body.trim() ||
                `Request failed (${response.status} ${response.statusText})`,
            });
          }
          throw new Stream_fatal_error(String(response.status));
        },
        onmessage(ev) {
          if (!ev.data) return;
          try {
            buffer += JSON.parse(ev.data) as string;
          } catch {
            buffer += ev.data;
          }
          setIdea(buffer);
        },
        onerror(err) {
          if (err instanceof Stream_fatal_error) {
            throw err;
          }
          console.error("SSE error:", err);
          throw err;
        },
      });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      if (e instanceof Stream_fatal_error) return;
      setIdeaError((prev) =>
        prev ?? {
          kind: "generic",
          text: "Stream interrupted. Refresh the page to try again.",
        },
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <header className="mb-12 text-center">
        <h1 className="mb-4 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-5xl font-bold text-transparent">
          Business Idea Generator
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400">
          AI-powered innovation at your fingertips
        </p>
      </header>

      <div className="mx-auto max-w-3xl">
        <div className="rounded-2xl bg-white/95 p-8 shadow-xl backdrop-blur-lg dark:bg-gray-800/95">
          {idea_error?.kind === "quota" ? (
            <div className="space-y-4 rounded-xl border border-amber-200 bg-amber-50/90 p-6 text-left dark:border-amber-900/60 dark:bg-amber-950/40">
              <h2 className="text-xl font-semibold text-amber-950 dark:text-amber-100">
                {idea_error.title}
              </h2>
              <p className="leading-relaxed text-amber-900/90 dark:text-amber-100/90">
                {idea_error.message}
              </p>
              <p className="text-sm leading-relaxed text-amber-800/85 dark:text-amber-200/80">
                {idea_error.upgrade_prompt}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/"
                  className="inline-flex items-center justify-center rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400"
                >
                  View plans & pricing
                </Link>
                <p className="self-center text-xs text-amber-800/80 dark:text-amber-300/80">
                  Or open your profile → Manage account to change your subscription.
                </p>
              </div>
            </div>
          ) : idea_error?.kind === "generic" ? (
            <p className="py-8 text-center text-lg text-red-600 dark:text-red-400">
              {idea_error.text}
            </p>
          ) : is_generating && idea === "" ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-pulse text-gray-400">
                Generating your business idea...
              </div>
            </div>
          ) : idea ? (
            <div className="markdown-content text-gray-700 dark:text-gray-300">
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkBreaks]}
                components={markdown_components}
              >
                {idea}
              </ReactMarkdown>
              {is_generating && (
                <span className="ml-1 inline-block animate-pulse align-baseline text-gray-400">
                  ▍
                </span>
              )}
            </div>
          ) : (
            <p className="py-8 text-center text-gray-500 dark:text-gray-400">
              Click the button below to generate a business idea.
            </p>
          )}

          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => {
                void start_generation();
              }}
              disabled={is_generating}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-4 text-lg font-bold text-white shadow-md transition hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {is_generating
                ? "Generating..."
                : idea
                  ? "Generate another idea"
                  : "Generate idea"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Product route: subscription gate and streaming idea generator.
 */
export default function Product() {
  return (
    <main className="relative min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="absolute right-4 top-4">
        <UserButton showName afterSignOutUrl="/" />
      </div>

      <Protect
        plan="silver_subscription"
        fallback={
          <div className="container mx-auto px-4 py-12">
            <header className="mb-12 text-center">
              <h1 className="mb-4 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-5xl font-bold text-transparent">
                Choose Your Plan
              </h1>
              <p className="mb-8 text-lg text-gray-600 dark:text-gray-400">
                Unlock unlimited AI-powered business ideas
              </p>
            </header>
            <div className="mx-auto max-w-4xl">
              <PricingTable />
            </div>
          </div>
        }
      >
        <IdeaGenerator />
      </Protect>
    </main>
  );
}
