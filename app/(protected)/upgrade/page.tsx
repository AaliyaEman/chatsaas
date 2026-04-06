"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";

const FREE_FEATURES = ["View last 50 messages", "Basic profile", "Join the community"];
const PRO_FEATURES = ["Everything in Free", "Send real-time messages", "Typing indicators", "Online presence", "Cancel anytime"];

export default function UpgradePage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [isPro, setIsPro] = useState(false);

  useEffect(() => {
    fetch("/api/user/subscription")
      .then((r) => r.json())
      .then((data) => {
        if (data.subscription?.plan === "pro" && data.subscription?.status === "active") {
          setIsPro(true);
        }
      });
  }, []);

  async function handleUpgrade() {
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/create-checkout-session", { method: "POST" });
      const { url, error } = await res.json();
      if (error) throw new Error(error);
      window.location.href = url;
    } catch {
      toast.error("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        userName={session?.user?.name ?? "User"}
        userEmail={session?.user?.email ?? ""}
        isPro={isPro}
      />
      <main className="flex-1 p-8 overflow-y-auto flex items-center justify-center">
        <div className="max-w-2xl w-full">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold text-white mb-2">Choose Your Plan</h1>
            <p className="text-gray-400">Upgrade to unlock real-time messaging.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Free */}
            <div className="p-6 rounded-2xl bg-[#111118] border border-white/8">
              <p className="text-gray-400 text-sm font-medium mb-1">Free</p>
              <p className="text-4xl font-bold text-white mb-1">$0</p>
              <p className="text-gray-500 text-sm mb-6">Forever free</p>
              <ul className="space-y-3 mb-6">
                {FREE_FEATURES.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-gray-300">
                    <span className="text-green-400">✓</span> {f}
                  </li>
                ))}
                <li className="flex items-center gap-2 text-sm text-gray-500">
                  <span className="text-red-400">✗</span> Send messages
                </li>
              </ul>
              <span className="block text-center py-2.5 rounded-lg bg-white/5 text-gray-500 text-sm">
                {isPro ? "Previous Plan" : "Current Plan"}
              </span>
            </div>

            {/* Pro */}
            <div className="p-6 rounded-2xl bg-gradient-to-b from-indigo-600/30 to-purple-600/20 border border-indigo-500/50 relative">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-bold shadow-lg shadow-indigo-500/30">
                RECOMMENDED
              </span>
              <p className="text-indigo-300 text-sm font-medium mb-1">Pro</p>
              <div className="flex items-baseline gap-1 mb-1">
                <p className="text-4xl font-bold text-white">$9</p>
                <span className="text-gray-400 text-sm">/mo</span>
              </div>
              <p className="text-gray-400 text-sm mb-6">Billed monthly</p>
              <ul className="space-y-3 mb-6">
                {PRO_FEATURES.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-gray-200">
                    <span className="text-green-400">✓</span> {f}
                  </li>
                ))}
              </ul>
              {isPro ? (
                <button
                  onClick={() => router.push("/chat")}
                  className="w-full py-3 rounded-lg bg-green-600 hover:bg-green-500 text-white font-bold transition shadow-lg"
                >
                  ✓ You&apos;re Pro — Go to Chat →
                </button>
              ) : (
                <button
                  onClick={handleUpgrade}
                  disabled={loading}
                  className="w-full py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition disabled:opacity-50 shadow-lg shadow-indigo-500/20"
                >
                  {loading ? "Redirecting to Stripe..." : "Upgrade to Pro →"}
                </button>
              )}
            </div>
          </div>

          {!isPro && (
            <p className="text-center text-gray-600 text-xs mt-6">
              Test card: <code className="text-gray-400">4242 4242 4242 4242</code> · Any future date · Any CVC
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
