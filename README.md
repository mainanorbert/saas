# Agent Ideas

Agent Ideas is an AI-powered business idea generator. It helps users quickly generate and explore new business ideas in an interactive, markdown-friendly interface. The app leverages a streaming FastAPI backend and a modern Next.js frontend with secure authentication and subscription-based access.

---

## 🚀 Features

- **AI-Powered Streaming Generation:** Get business ideas streamed to you as they're created, for a fast and interactive experience.
- **Markdown Rendering:** Ideas are displayed with rich formatting (headings, lists, emphasis) for readability.
- **Authentication:** User sign-in, sign-up, and sessions managed by [Clerk](https://clerk.dev/).
- **Subscription Gating:** Full access to the generator requires an active `gold_subscription` plan.
- **User Profiles:** Manage your account and subscription from the in-app menu.
- **Modern UI:** Fully responsive, with dark and light modes.

---

## 🌐 Live Demo

👉 Try it now: [https://saas-sand-nine.vercel.app/](https://saas-sand-nine.vercel.app/)

---

## 🛠️ Tech Stack

- **Frontend:** Next.js + React (App Router, TypeScript)
- **Backend:** FastAPI (streaming AI responses)
- **Authentication & Subscription:** Clerk
- **Markdown Rendering:** ReactMarkdown
- **Streaming:** @microsoft/fetch-event-source

---

## 🔒 Authentication & Subscription

- Sign up or sign in with Clerk to start using the app.
- The business idea generator on `/product` is gated behind a `gold_subscription` plan.
- Non-subscribed users are prompted with a pricing table to upgrade.

---

## Getting Started Locally

1. **Clone the repository**
2. **Install Node.js and Python dependencies**
3. **Set up Clerk** with your own dev API keys ([see Clerk docs](https://clerk.com/docs/))
4. **Run the Next.js frontend:**  
   `npm install && npm run dev`
5. **Run the FastAPI backend** (see backend documentation)
6. Visit [http://localhost:3000](http://localhost:3000) (frontend) and [http://localhost:8000](http://localhost:8000) (API)

---

## 📄 License

MIT

---
