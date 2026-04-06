"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import Link from "next/link";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [sub, setSub] = useState<{ plan: string; status: string; stripeCurrentPeriodEnd: string | null } | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    if (session?.user?.id) {
      fetch("/api/user/subscription")
        .then((r) => r.json())
        .then((data) => setSub(data.subscription ?? null));
    }
  }, [session]);

  if (status === "loading" || !session) {
    return <div className="flex h-screen items-center justify-center text-white">Loading…</div>;
  }

  const isPro = sub?.plan === "pro" && sub?.status === "active";

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        userName={session.user.name ?? "User"}
        userEmail={session.user.email ?? ""}
        isPro={isPro}
      />
      <main className="flex-1 p-8 overflow-y-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-1">
            Welcome back, {session.user.name?.split(" ")[0]} 👋
          </h1>
          <p className="text-gray-400">Your account overview and billing.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl">
          {/* Plan card */}
          <div className="p-6 rounded-2xl bg-[#111118] border border-white/8">
            <p className="text-xs text-gray-500 font-medium mb-1 uppercase tracking-wider">
              Current Plan
            </p>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-2xl font-bold text-white">
                {isPro ? "Pro" : "Free"}
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  isPro
                    ? "bg-yellow-400/20 text-yellow-400"
                    : "bg-gray-700 text-gray-400"
                }`}
              >
                {isPro ? "Active" : "Read-only"}
              </span>
            </div>
            {isPro && sub?.stripeCurrentPeriodEnd && (
              <p className="text-xs text-gray-500 mb-4">
                Renews{" "}
                {new Date(sub.stripeCurrentPeriodEnd).toLocaleDateString("en-US", {
                  month: "long", day: "numeric", year: "numeric",
                })}
              </p>
            )}
            {!isPro && <p className="text-xs text-gray-500 mb-4">Free tier — view only</p>}
            {isPro ? <ManageBillingButton /> : (
              <Link
                href="/upgrade"
                className="inline-block px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition"
              >
                Upgrade to Pro →
              </Link>
            )}
          </div>

          {/* Chat CTA */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-600/20 to-purple-600/20 border border-indigo-500/30">
            <p className="text-xs text-indigo-400 font-medium mb-1 uppercase tracking-wider">
              Chat Room
            </p>
            <p className="text-2xl font-bold text-white mb-2"># global</p>
            <p className="text-sm text-gray-400 mb-4">
              {isPro ? "Send and receive messages in real time." : "View the last 50 messages (read-only)."}
            </p>
            <Link
              href="/chat"
              className="inline-block px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition"
            >
              Open Chat →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

function ManageBillingButton() {
  async function handleManage() {
    const res = await fetch("/api/stripe/create-portal-session", { method: "POST" });
    const { url } = await res.json();
    window.location.href = url;
  }
  return (
    <button
      onClick={handleManage}
      className="px-4 py-2 rounded-lg bg-white/8 hover:bg-white/12 text-white text-sm font-semibold transition"
    >
      Manage Billing
    </button>
  );
}
