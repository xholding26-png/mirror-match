"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import Link from "next/link";

interface TournamentMatch {
  id: string;
  player1_id: string;
  player2_id: string | null;
  status: string;
  round: number;
  winner_id: string | null;
  prompt: string;
}

interface ProfileMap {
  [key: string]: string;
}

export default function TournamentPage() {
  const supabase = createClient();
  const [matches, setMatches] = useState<TournamentMatch[]>([]);
  const [profiles, setProfiles] = useState<ProfileMap>({});
  const [loading, setLoading] = useState(true);
  const [selectedRound, setSelectedRound] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      // Fetch recent matches to display as a bracket
      const { data } = await supabase
        .from("matches")
        .select("*")
        .not("player2_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(64);

      if (data && data.length > 0) {
        setMatches(data);

        // Fetch profiles
        const playerIds = new Set<string>();
        data.forEach((m: any) => {
          playerIds.add(m.player1_id);
          if (m.player2_id) playerIds.add(m.player2_id);
          if (m.winner_id) playerIds.add(m.winner_id);
        });

        const { data: profs } = await supabase
          .from("profiles")
          .select("id, username")
          .in("id", Array.from(playerIds));

        if (profs) {
          const map: ProfileMap = {};
          profs.forEach((p: any) => { map[p.id] = p.username; });
          setProfiles(map);
        }
      }

      setLoading(false);
    })();
  }, []);

  // Group matches by round
  const rounds = new Map<number, TournamentMatch[]>();
  matches.forEach((m) => {
    const r = m.round || 1;
    if (!rounds.has(r)) rounds.set(r, []);
    rounds.get(r)!.push(m);
  });

  const roundNumbers = Array.from(rounds.keys()).sort((a, b) => a - b);
  const displayRound = selectedRound ?? (roundNumbers[0] || 1);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin w-8 h-8 border-2 border-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold glow-text">Tournament Bracket</h1>
        <p className="text-gray-500">Follow the battles through each round</p>
      </div>

      {matches.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500 text-lg">No tournament matches yet.</p>
          <p className="text-gray-600 text-sm mt-2">Matches will appear here as they're played.</p>
        </div>
      ) : (
        <>
          {/* Round selector */}
          <div className="flex justify-center gap-2">
            {roundNumbers.map((r) => (
              <button
                key={r}
                onClick={() => setSelectedRound(r)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  displayRound === r
                    ? "bg-accent text-white shadow-lg shadow-accent/30"
                    : "bg-dark-card border border-dark-border text-gray-400 hover:border-accent/50"
                }`}
              >
                Round {r}
              </button>
            ))}
          </div>

          {/* Bracket grid */}
          <div className="space-y-4">
            {(rounds.get(displayRound) || []).map((m) => (
              <Link
                key={m.id}
                href={`/match/${m.id}`}
                className="card flex items-center group cursor-pointer"
              >
                {/* Player 1 */}
                <div className={`flex-1 text-right pr-6 ${
                  m.winner_id === m.player1_id ? "text-accent-light font-bold" :
                  m.winner_id ? "text-gray-600" : "text-gray-300"
                }`}>
                  <div className="flex items-center justify-end gap-2">
                    {m.winner_id === m.player1_id && <span>👑</span>}
                    <span>{profiles[m.player1_id] || "Player 1"}</span>
                  </div>
                </div>

                {/* VS */}
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-xs font-bold shrink-0 ${
                  m.status === "completed" ? "bg-accent/20 text-accent-light" :
                  m.status === "voting" ? "bg-amber-400/10 text-amber-400" :
                  "bg-emerald-400/10 text-emerald-400"
                }`}>
                  {m.status === "completed" ? "DONE" :
                   m.status === "voting" ? "VOTE" : "LIVE"}
                </div>

                {/* Player 2 */}
                <div className={`flex-1 text-left pl-6 ${
                  m.winner_id === m.player2_id ? "text-accent-light font-bold" :
                  m.winner_id ? "text-gray-600" : "text-gray-300"
                }`}>
                  <div className="flex items-center gap-2">
                    <span>{profiles[m.player2_id!] || "Player 2"}</span>
                    {m.winner_id === m.player2_id && <span>👑</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
