"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import type { UserStats } from "@/lib/types";

export default function LeaderboardPage() {
  const supabase = createClient();
  const [stats, setStats] = useState<UserStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("user_stats")
        .select("*")
        .gt("total_matches", 0)
        .order("elo", { ascending: false })
        .limit(50);
      if (data) setStats(data);
      setLoading(false);
    })();
  }, []);

  const medals = ["🥇", "🥈", "🥉"];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin w-8 h-8 border-2 border-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold glow-text">Leaderboard</h1>
        <p className="text-gray-500">Top players ranked by ELO</p>
      </div>

      {stats.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500">No matches played yet. Be the first!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Header */}
          <div className="grid grid-cols-12 gap-4 px-6 py-2 text-xs text-gray-500 uppercase tracking-wider">
            <div className="col-span-1">#</div>
            <div className="col-span-4">Player</div>
            <div className="col-span-2 text-center">ELO</div>
            <div className="col-span-1 text-center">W</div>
            <div className="col-span-1 text-center">L</div>
            <div className="col-span-1 text-center">Matches</div>
            <div className="col-span-2 text-center">Win Rate</div>
          </div>

          {stats.map((s, i) => {
            const winRate = s.total_matches > 0 ? Math.round((s.wins / s.total_matches) * 100) : 0;
            return (
              <div
                key={s.user_id}
                className={`card grid grid-cols-12 gap-4 items-center !py-4 ${
                  i < 3 ? "border-accent/30" : ""
                }`}
              >
                <div className="col-span-1 text-lg font-bold">
                  {i < 3 ? medals[i] : <span className="text-gray-500">{i + 1}</span>}
                </div>
                <div className="col-span-4">
                  <span className={`font-semibold ${i < 3 ? "glow-text" : "text-white"}`}>
                    {s.username}
                  </span>
                </div>
                <div className="col-span-2 text-center">
                  <span className="font-mono font-bold text-accent-light">{s.elo}</span>
                </div>
                <div className="col-span-1 text-center text-emerald-400 font-medium">{s.wins}</div>
                <div className="col-span-1 text-center text-red-400 font-medium">{s.losses}</div>
                <div className="col-span-1 text-center text-gray-400">{s.total_matches}</div>
                <div className="col-span-2 text-center">
                  <div className="flex items-center gap-2 justify-center">
                    <div className="w-16 h-1.5 bg-dark rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full"
                        style={{ width: `${winRate}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-400">{winRate}%</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
