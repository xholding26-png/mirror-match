"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import Link from "next/link";
import type { Match } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

export default function Home() {
  const supabase = createClient();
  const [user, setUser] = useState<User | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [inQueue, setInQueue] = useState(false);
  const [loading, setLoading] = useState(false);
  const [queueCount, setQueueCount] = useState(0);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  const fetchMatches = useCallback(async () => {
    const { data } = await supabase
      .from("matches")
      .select("*")
      .in("status", ["active", "voting"])
      .order("created_at", { ascending: false })
      .limit(20);
    if (data) setMatches(data);
  }, []);

  const checkQueue = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("queue").select("id").eq("user_id", user.id);
    setInQueue(!!(data && data.length > 0));
    const { count } = await supabase.from("queue").select("*", { count: "exact", head: true });
    setQueueCount(count ?? 0);
  }, [user]);

  useEffect(() => {
    fetchMatches();
    checkQueue();
    const interval = setInterval(() => { fetchMatches(); checkQueue(); }, 5000);
    return () => clearInterval(interval);
  }, [fetchMatches, checkQueue]);

  const joinQueue = async () => {
    if (!user) { window.location.href = "/login"; return; }
    setLoading(true);

    // Add to queue
    await supabase.from("queue").insert({ user_id: user.id });

    // Try to match with someone
    const { data: queueEntries } = await supabase
      .from("queue")
      .select("*")
      .neq("user_id", user.id)
      .order("joined_at", { ascending: true })
      .limit(1);

    if (queueEntries && queueEntries.length > 0) {
      const opponent = queueEntries[0];
      // Pick random prompt
      const { PROMPTS } = await import("@/lib/prompts");
      const prompt = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];

      // Create match
      const { data: match } = await supabase
        .from("matches")
        .insert({
          player1_id: opponent.user_id,
          player2_id: user.id,
          prompt,
          status: "active",
          started_at: new Date().toISOString(),
        })
        .select()
        .single();

      // Remove both from queue
      await supabase.from("queue").delete().eq("user_id", user.id);
      await supabase.from("queue").delete().eq("user_id", opponent.user_id);

      if (match) {
        window.location.href = `/match/${match.id}`;
        return;
      }
    }

    setInQueue(true);
    setLoading(false);

    // Poll for match creation
    const poll = setInterval(async () => {
      const { data: myMatch } = await supabase
        .from("matches")
        .select("*")
        .or(`player1_id.eq.${user.id},player2_id.eq.${user.id}`)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1);

      if (myMatch && myMatch.length > 0) {
        clearInterval(poll);
        window.location.href = `/match/${myMatch[0].id}`;
      }
    }, 2000);

    // Cleanup after 60s
    setTimeout(() => clearInterval(poll), 60000);
  };

  const leaveQueue = async () => {
    if (!user) return;
    await supabase.from("queue").delete().eq("user_id", user.id);
    setInQueue(false);
  };

  const statusColor = (s: string) => {
    if (s === "active") return "text-emerald-400 bg-emerald-400/10";
    if (s === "voting") return "text-amber-400 bg-amber-400/10";
    return "text-gray-400 bg-gray-400/10";
  };

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="text-center space-y-4 py-8">
        <h1 className="text-5xl font-black tracking-tight">
          <span className="glow-text">Mirror Match</span>
        </h1>
        <p className="text-gray-400 text-lg max-w-xl mx-auto">
          Get matched with a random opponent. Same prompt. 60 seconds. The community decides who wins.
        </p>

        <div className="flex justify-center gap-4 pt-4">
          {!inQueue ? (
            <button onClick={joinQueue} disabled={loading} className="btn-primary text-lg !py-4 !px-8 animate-glow">
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  Finding opponent...
                </span>
              ) : "⚔️ Enter the Arena"}
            </button>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center gap-3 text-accent-light">
                <div className="w-3 h-3 rounded-full bg-accent animate-pulse-slow" />
                <span className="text-lg font-medium">Waiting for opponent...</span>
              </div>
              <p className="text-sm text-gray-500">{queueCount} player{queueCount !== 1 ? "s" : ""} in queue</p>
              <button onClick={leaveQueue} className="btn-secondary text-sm !py-2 !px-4">
                Leave Queue
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Active Matches */}
      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Live Matches
        </h2>

        {matches.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-gray-500">No active matches right now. Be the first to enter the arena!</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {matches.map((m) => (
              <Link key={m.id} href={`/match/${m.id}`} className="card group cursor-pointer">
                <div className="flex justify-between items-start mb-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor(m.status)}`}>
                    {m.status === "active" ? "🔴 Live" : "🗳️ Voting"}
                  </span>
                  {m.round > 1 && (
                    <span className="text-xs text-gray-500">Round {m.round}</span>
                  )}
                </div>
                <p className="text-sm text-gray-300 line-clamp-2 group-hover:text-white transition-colors">
                  &ldquo;{m.prompt}&rdquo;
                </p>
                <div className="flex justify-between items-center mt-4 text-xs text-gray-500">
                  <span>{new Date(m.created_at).toLocaleDateString()}</span>
                  {m.status === "voting" && m.voting_ends_at && (
                    <span className="text-amber-400">
                      Voting ends {new Date(m.voting_ends_at).toLocaleString()}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
