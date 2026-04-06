import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-[#0a0a0f] flex flex-col items-center justify-center px-6 text-center overflow-hidden relative">
      {/* Background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-3xl" />
        <div className="absolute top-2/3 left-1/4 w-[300px] h-[300px] bg-purple-600/8 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-3xl mx-auto">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-600/20 border border-indigo-600/40 text-indigo-400 text-sm mb-8 animate-pulse">
          ⚡ Stripe-powered SaaS Chat
        </div>

        {/* Headline */}
        <h1 className="text-5xl md:text-7xl font-extrabold text-white mb-6 leading-tight tracking-tight">
          Chat in real time.
          <br />
          <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Upgrade to send.
          </span>
        </h1>

        <p className="text-xl text-gray-400 mb-10 max-w-lg mx-auto leading-relaxed">
          Sign up free. Browse the global chat. Upgrade to Pro for real-time
          messaging, typing indicators, and online presence.
        </p>

        {/* CTAs */}
        <div className="flex gap-4 flex-wrap justify-center mb-20">
          <Link
            href="/register"
            className="px-8 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-lg transition shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transform"
          >
            Get Started Free
          </Link>
          <Link
            href="/login"
            className="px-8 py-4 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 text-white font-semibold text-lg transition hover:-translate-y-0.5 transform"
          >
            Log In
          </Link>
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-3 gap-6 text-center max-w-lg mx-auto">
          {[
            { icon: "🔐", label: "Secure Auth", desc: "JWT sessions" },
            { icon: "💳", label: "Stripe Billing", desc: "Test mode ready" },
            { icon: "⚡", label: "Realtime", desc: "Supabase powered" },
          ].map((item) => (
            <div
              key={item.label}
              className="p-4 rounded-2xl bg-white/3 border border-white/6 hover:border-white/12 transition"
            >
              <div className="text-3xl mb-2">{item.icon}</div>
              <p className="text-white font-semibold text-sm">{item.label}</p>
              <p className="text-gray-500 text-xs mt-0.5">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
