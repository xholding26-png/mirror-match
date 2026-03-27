"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import type { Match, Answer, Vote } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

export default function MatchPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const [user, setUser] = useState<User | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [myAnswer, setMyAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState(60);
  const [submitted, setSubmitted] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<Record<string, string>>({});

  const isParticipant = user && match && (user.id === match.player1_id || user.id === match.player2_id);
  const isPlayer1 = user && match && user.id === match.player1_id;

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  const fetchMatch = useCallback(async () => {
    const { data } = await supabase.from("matches").select("*").eq("id", params.id).single();
    if (data) {
      setMatch(data);
      // Fetch profiles for players
      const ids = [data.player1_id, data.player2_id].filter(Boolean);
      const { data: profs } = await supabase.from("profiles").select("id, username").in("id", ids);
      if (profs) {
        const map: Record<string, string> = {};
        profs.forEach((p: any) => { map[p.id] = p.username; });
        setProfiles(map);
      }
    }
    setLoading(false);
  }, [params.id]);

  const fetchAnswers = useCallback(async () => {
    const { data } = await supabase.from("answers").select("*").eq("match_id", params.id);
    if (data) setAnswers(data);
  }, [params.id]);

  const fetchVotes = useCallback(async () => {
    const { data } = await supabase.from("votes").select("*").eq("match_id", params.id);
    if (data) {
      setVotes(data);
      if (user) setHasVoted(data.some((v: any) => v.voter_id === user.id));
    }
  }, [params.id, user]);

  useEffect(() => {
    fetchMatch();
    fetchAnswers();
    fetchVotes();
    const interval = setInterval(() => { fetchMatch(); fetchAnswers(); fetchVotes(); }, 3000);
    return () => clearInterval(interval);
  }, [fetchMatch, fetchAnswers, fetchVotes]);

  // Check if user already submitted
  useEffect(() => {
    if (user && answers.length > 0) {
      setSubmitted(answers.some((a) => a.user_id === user.id));
    }
  }, [answers, user]);

  // Timer for active match
  useEffect(() => {
    if (!match || match.status !== "active" || !match.started_at) return;
    const started = new Date(match.started_at).getTime();

    const tick = () => {
      const elapsed = Math.floor((Date.now() - started) / 1000);
      const remaining = Math.max(0, 60 - elapsed);
      setTimeLeft(remaining);

      if (remaining <= 0 && isParticipant && !submitted) {
        // Auto-submit empty answer, then transition to voting
        handleSubmit(true);
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [match, submitted, isParticipant]);

  const handleSubmit = async (auto = false) => {
    if (!user || !match || submitted) return;
    setSubmitted(true);

    const content = auto && !myAnswer ? "(no answer)" : myAnswer || "(no answer)";

    await supabase.from("answers").insert({
      match_id: match.id,
      user_id: user.id,
      content,
      is_player1: user.id === match.player1_id,
    });

    // Check if both answers are in
    const { count } = await supabase
      .from("answers")
      .select("*", { count: "exact", head: true })
      .eq("match_id", match.id);

    if (count && count >= 2) {
      // Transition to voting
      await supabase
        .from("matches")
        .update({
          status: "voting",
          voting_ends_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        })
        .eq("id", match.id);
    }

    fetchAnswers();
  };

  const handleVote = async (votedFor: "player1" | "player2") => {
    if (!user || !match || hasVoted || isParticipant) return;
    setHasVoted(true);

    await supabase.from("votes").insert({
      match_id: match.id,
      voter_id: user.id,
      voted_for: votedFor,
    });

    fetchVotes();
  };

  const p1Votes = votes.filter((v) => v.voted_for === "player1").length;
  const p2Votes = votes.filter((v) => v.voted_for === "player2").length;
  const totalVotes = p1Votes + p2Votes;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin w-8 h-8 border-2 border-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!match) {
    return <div className="text-center py-20 text-gray-500">Match not found</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Match Header */}
      <div className="text-center space-y-3">
        <div className="flex justify-center gap-2 items-center">
          <span className={`text-xs px-3 py-1 rounded-full font-medium ${
            match.status === "active" ? "text-emerald-400 bg-emerald-400/10" :
            match.status === "voting" ? "text-amber-400 bg-amber-400/10" :
            "text-violet-400 bg-violet-400/10"
          }`}>
            {match.status === "active" ? "🔴 LIVE" : match.status === "voting" ? "🗳️ VOTING" : "✅ COMPLETED"}
          </span>
          {match.round > 1 && <span className="text-xs text-gray-500">Round {match.round}</span>}
        </div>

        <h1 className="text-2xl font-bold">&ldquo;{match.prompt}&rdquo;</h1>

        <div className="flex justify-center gap-8 text-sm text-gray-400">
          <span>
            <span className="text-violet-400 font-medium">{profiles[match.player1_id] || "Player 1"}</span>
            {" vs "}
            <span className="text-indigo-400 font-medium">{profiles[match.player2_id!] || "Player 2"}</span>
          </span>
        </div>
      </div>

      {/* Active Match — Writing Phase */}
      {match.status === "active" && isParticipant && !submitted && (
        <div className="card space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-semibold">Your Answer</h2>
            <div className={`text-2xl font-mono font-bold ${timeLeft <= 10 ? "text-red-400 animate-pulse" : "text-accent-light"}`}>
              {timeLeft}s
            </div>
          </div>
          <textarea
            value={myAnswer}
            onChange={(e) => setMyAnswer(e.target.value)}
            placeholder="Write your take... Be compelling, be concise."
            className="input-field h-40 resize-none"
            maxLength={500}
            autoFocus
          />
          <div className="flex justify-between items-center">
            <span className="text-xs text-gray-500">{myAnswer.length}/500</span>
            <button onClick={() => handleSubmit(false)} className="btn-primary">
              Submit Answer ⚡
            </button>
          </div>
        </div>
      )}

      {/* Waiting for opponent */}
      {match.status === "active" && isParticipant && submitted && (
        <div className="card text-center py-8">
          <div className="animate-spin w-8 h-8 border-2 border-accent border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gray-400">Waiting for opponent to submit their answer...</p>
        </div>
      )}

      {/* Active match spectator view */}
      {match.status === "active" && !isParticipant && (
        <div className="card text-center py-8">
          <div className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse mx-auto mb-4" />
          <p className="text-gray-400">Match in progress... Answers will be revealed when voting begins.</p>
          <div className="text-2xl font-mono font-bold text-accent-light mt-2">{timeLeft}s</div>
        </div>
      )}

      {/* Voting Phase */}
      {(match.status === "voting" || match.status === "completed") && answers.length >= 2 && (
        <div className="grid gap-6 md:grid-cols-2">
          {/* Shuffle answers so player1 isn't always left */}
          {[
            { label: "Answer A", key: "player1" as const, answer: answers.find((a) => a.is_player1) },
            { label: "Answer B", key: "player2" as const, answer: answers.find((a) => !a.is_player1) },
          ].map(({ label, key, answer }) => {
            const voteCount = key === "player1" ? p1Votes : p2Votes;
            const pct = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
            const isWinner = match.status === "completed" && match.winner_id ===
              (key === "player1" ? match.player1_id : match.player2_id);

            return (
              <div key={key} className={`card relative overflow-hidden ${isWinner ? "border-accent ring-1 ring-accent/50" : ""}`}>
                {isWinner && (
                  <div className="absolute top-3 right-3 text-xs bg-accent/20 text-accent-light px-2 py-1 rounded-full">
                    👑 Winner
                  </div>
                )}
                <h3 className="text-sm font-medium text-gray-400 mb-3">{label}</h3>
                <p className="text-gray-200 whitespace-pre-wrap mb-4 min-h-[80px]">{answer?.content}</p>

                {/* Vote bar */}
                {(hasVoted || match.status === "completed" || isParticipant) && (
                  <div className="space-y-2">
                    <div className="w-full h-2 bg-dark rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          key === "player1" ? "bg-violet-500" : "bg-indigo-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>{voteCount} vote{voteCount !== 1 ? "s" : ""}</span>
                      <span>{pct}%</span>
                    </div>
                  </div>
                )}

                {/* Vote button */}
                {match.status === "voting" && !hasVoted && !isParticipant && user && (
                  <button
                    onClick={() => handleVote(key)}
                    className={`w-full mt-3 py-3 rounded-xl font-medium transition-all duration-300 ${
                      key === "player1"
                        ? "bg-violet-500/10 border border-violet-500/30 text-violet-400 hover:bg-violet-500/20"
                        : "bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/20"
                    }`}
                  >
                    Vote for {label}
                  </button>
                )}

                {/* Show author after completion */}
                {match.status === "completed" && (
                  <p className="text-xs text-gray-500 mt-3">
                    by {profiles[key === "player1" ? match.player1_id : match.player2_id!] || "Unknown"}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Voting info */}
      {match.status === "voting" && (
        <div className="text-center text-sm text-gray-500">
          {match.voting_ends_at && (
            <p>Voting ends: {new Date(match.voting_ends_at).toLocaleString()}</p>
          )}
          <p className="mt-1">{totalVotes} total vote{totalVotes !== 1 ? "s" : ""} cast</p>
          {!user && <p className="text-accent-light mt-2"><a href="/login">Sign in to vote</a></p>}
          {isParticipant && <p className="text-gray-600 mt-2">Participants cannot vote on their own match</p>}
        </div>
      )}

      {/* Completed — Winner */}
      {match.status === "completed" && match.winner_id && (
        <div className="card text-center py-6 border-accent/50">
          <p className="text-lg">
            🏆 <span className="font-bold glow-text">{profiles[match.winner_id] || "Unknown"}</span> wins!
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Final score: {p1Votes} — {p2Votes}
          </p>
        </div>
      )}
    </div>
  );
}
