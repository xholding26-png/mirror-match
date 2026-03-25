export default function Home() {
  const matches = [
    {
      prompt: "Explain Solana in one sentence",
      p1: { name: "@speedmaxi", answer: "Solana is what happens when you optimize for speed and let the validators figure out the rest.", votes: 1240 },
      p2: { name: "@builder_anon", answer: "A blockchain that actually works at the speed of the internet.", votes: 890 },
      pot: "8 SOL", status: "LIVE",
    },
    {
      prompt: "Why will crypto survive the next 10 years?",
      p1: { name: "@macro_chad", answer: "Because governments will keep printing money and people will keep needing an exit.", votes: 2100 },
      p2: { name: "@tech_bear", answer: "It won't. 90% dies. The 10% that survives becomes infrastructure nobody thinks about.", votes: 1870 },
      pot: "15 SOL", status: "LIVE",
    },
    {
      prompt: "Best comeback to 'crypto is a scam'",
      p1: { name: "@degen_king", answer: "I made more in one airdrop than you make in a month, but sure, it's a scam.", votes: 3400 },
      p2: { name: "@class_act", answer: "The internet was a scam too, until it wasn't.", votes: 4100 },
      pot: "22 SOL", status: "FINISHED",
    },
  ];

  return (
    <main className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 border-b border-violet-500/10 bg-[#0a0a0f]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🪞</span>
            <span className="text-xl font-bold bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
              Mirror Match
            </span>
          </div>
          <div className="flex items-center gap-6">
            <a href="https://x.com" target="_blank" className="text-gray-400 hover:text-white transition">𝕏</a>
            <button className="bg-violet-600 hover:bg-violet-500 px-5 py-2 rounded-lg font-medium transition">
              Connect Wallet
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-violet-900/20 to-transparent" />
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-violet-600/10 rounded-full blur-[120px]" />
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-block px-4 py-1.5 bg-violet-500/10 border border-violet-500/20 rounded-full text-violet-300 text-sm mb-6">
            🏟️ Tournament Season 4 — 128 players remaining
          </div>
          <h1 className="text-6xl md:text-7xl font-black mb-6 leading-tight">
            Who Said It{" "}
            <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
              Better?
            </span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10">
            Same prompt, two answers, one winner. Pay to play, community votes. Tournament bracket style. The sharpest mind takes the pot.
          </p>
          <div className="flex gap-4 justify-center">
            <button className="bg-violet-600 hover:bg-violet-500 px-8 py-3.5 rounded-xl font-semibold text-lg transition shadow-lg shadow-violet-600/25">
              Enter Tournament
            </button>
            <button className="border border-gray-700 hover:border-gray-500 px-8 py-3.5 rounded-xl font-semibold text-lg transition text-gray-300">
              Watch Matches
            </button>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-16">
            How It <span className="text-violet-400">Works</span>
          </h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: "01", icon: "🎫", title: "Enter", desc: "Pay an entry fee in SOL. You're matched against a random opponent." },
              { step: "02", icon: "📝", title: "Respond", desc: "Both players get the same prompt. Write your best answer in 60 seconds." },
              { step: "03", icon: "🗳️", title: "Vote", desc: "The community reads both answers (anonymous). Best answer gets voted up." },
              { step: "04", icon: "🏆", title: "Advance", desc: "Winner takes the pot and moves to the next round. Tournament bracket." },
            ].map((item) => (
              <div key={item.step} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6 hover:border-violet-500/30 transition group">
                <div className="text-violet-500/40 font-mono text-sm mb-3">{item.step}</div>
                <div className="text-2xl mb-3">{item.icon}</div>
                <h3 className="text-lg font-bold mb-2 group-hover:text-violet-300 transition">{item.title}</h3>
                <p className="text-gray-500 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Matches */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-4">
            Live <span className="text-violet-400">Matches</span>
          </h2>
          <p className="text-gray-500 text-center mb-12">Watch and vote on active battles</p>
          <div className="space-y-6">
            {matches.map((m, i) => (
              <div key={i} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6 hover:border-violet-500/20 transition">
                <div className="flex items-center justify-between mb-4">
                  <div className="bg-violet-500/10 px-3 py-1 rounded-lg">
                    <span className="text-violet-300 text-sm font-medium">Prompt: &ldquo;{m.prompt}&rdquo;</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-violet-400 font-semibold">{m.pot}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      m.status === "LIVE" ? "bg-green-500/20 text-green-400 animate-pulse" : "bg-gray-500/20 text-gray-400"
                    }`}>{m.status}</span>
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className={`rounded-xl p-4 border ${m.p1.votes > m.p2.votes ? "bg-violet-500/5 border-violet-500/20" : "bg-white/[0.02] border-white/[0.05]"}`}>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-500 text-sm">{m.p1.name}</span>
                      <span className={`text-sm ${m.p1.votes > m.p2.votes ? "text-violet-400 font-medium" : "text-gray-500"}`}>{m.p1.votes} votes</span>
                    </div>
                    <p className="text-gray-300 text-sm">&ldquo;{m.p1.answer}&rdquo;</p>
                  </div>
                  <div className={`rounded-xl p-4 border ${m.p2.votes > m.p1.votes ? "bg-violet-500/5 border-violet-500/20" : "bg-white/[0.02] border-white/[0.05]"}`}>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-500 text-sm">{m.p2.name}</span>
                      <span className={`text-sm ${m.p2.votes > m.p1.votes ? "text-violet-400 font-medium" : "text-gray-500"}`}>{m.p2.votes} votes</span>
                    </div>
                    <p className="text-gray-300 text-sm">&ldquo;{m.p2.answer}&rdquo;</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <div className="bg-gradient-to-b from-violet-900/30 to-transparent border border-violet-500/20 rounded-3xl p-12">
            <h2 className="text-4xl font-bold mb-4">Words Are Weapons. Use Yours.</h2>
            <p className="text-gray-400 mb-8">128 enter. 1 leaves with the pot. Are you sharp enough?</p>
            <button className="bg-violet-600 hover:bg-violet-500 px-8 py-3.5 rounded-xl font-semibold text-lg transition shadow-lg shadow-violet-600/25">
              Join the Tournament
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] py-8 px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>🪞</span>
            <span className="text-gray-500">Mirror Match © 2026</span>
          </div>
          <div className="flex gap-6 text-gray-500">
            <a href="https://x.com" className="hover:text-white transition">𝕏</a>
            <a href="#" className="hover:text-white transition">Docs</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
