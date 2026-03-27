export type MatchStatus = "waiting" | "active" | "voting" | "completed";

export interface Match {
  id: string;
  player1_id: string;
  player2_id: string | null;
  prompt: string;
  status: MatchStatus;
  round: number;
  tournament_id: string | null;
  created_at: string;
  started_at: string | null;
  voting_ends_at: string | null;
  winner_id: string | null;
}

export interface Answer {
  id: string;
  match_id: string;
  user_id: string;
  content: string;
  submitted_at: string;
  is_player1: boolean;
}

export interface Vote {
  id: string;
  match_id: string;
  voter_id: string;
  voted_for: "player1" | "player2";
  created_at: string;
}

export interface UserStats {
  user_id: string;
  username: string;
  wins: number;
  losses: number;
  total_matches: number;
  total_votes_received: number;
  rank: number;
  elo: number;
}

export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  created_at: string;
}
