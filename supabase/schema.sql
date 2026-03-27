-- Mirror Match Database Schema
-- Run this in your Supabase SQL Editor

-- Profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Queue for matchmaking
CREATE TABLE IF NOT EXISTS public.queue (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  joined_at TIMESTAMPTZ DEFAULT now()
);

-- Matches
CREATE TABLE IF NOT EXISTS public.matches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  player1_id UUID REFERENCES auth.users(id) NOT NULL,
  player2_id UUID REFERENCES auth.users(id),
  prompt TEXT NOT NULL,
  status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'voting', 'completed')),
  round INTEGER DEFAULT 1,
  tournament_id UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  started_at TIMESTAMPTZ,
  voting_ends_at TIMESTAMPTZ,
  winner_id UUID REFERENCES auth.users(id)
);

-- Answers
CREATE TABLE IF NOT EXISTS public.answers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  content TEXT NOT NULL,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  is_player1 BOOLEAN NOT NULL,
  UNIQUE(match_id, user_id)
);

-- Votes
CREATE TABLE IF NOT EXISTS public.votes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE NOT NULL,
  voter_id UUID REFERENCES auth.users(id) NOT NULL,
  voted_for TEXT NOT NULL CHECK (voted_for IN ('player1', 'player2')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(match_id, voter_id)
);

-- User Stats
CREATE TABLE IF NOT EXISTS public.user_stats (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT NOT NULL,
  wins INTEGER DEFAULT 0,
  losses INTEGER DEFAULT 0,
  total_matches INTEGER DEFAULT 0,
  total_votes_received INTEGER DEFAULT 0,
  elo INTEGER DEFAULT 1000,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tournaments
CREATE TABLE IF NOT EXISTS public.tournaments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  total_rounds INTEGER DEFAULT 3,
  current_round INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ==================== RLS ====================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;

-- Profiles: public read, own write
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Queue: authenticated can read/write own
CREATE POLICY "Queue visible to authenticated" ON public.queue FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Users can join queue" ON public.queue FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can leave queue" ON public.queue FOR DELETE USING (auth.uid() = user_id);

-- Matches: public read, participants can update
CREATE POLICY "Matches are viewable by everyone" ON public.matches FOR SELECT USING (true);
CREATE POLICY "Authenticated can create matches" ON public.matches FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Participants can update matches" ON public.matches FOR UPDATE USING (
  auth.uid() = player1_id OR auth.uid() = player2_id
);

-- Answers: participants see their own during active, everyone sees after voting starts
CREATE POLICY "Answers viewable when voting or completed" ON public.answers FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.matches m
    WHERE m.id = match_id AND (m.status IN ('voting', 'completed') OR auth.uid() = user_id)
  )
);
CREATE POLICY "Players can submit answers" ON public.answers FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.matches m
    WHERE m.id = match_id AND m.status = 'active' AND (auth.uid() = m.player1_id OR auth.uid() = m.player2_id)
  )
);

-- Votes: public read, authenticated write (not participants)
CREATE POLICY "Votes are viewable by everyone" ON public.votes FOR SELECT USING (true);
CREATE POLICY "Authenticated non-participants can vote" ON public.votes FOR INSERT WITH CHECK (
  auth.role() = 'authenticated' AND
  NOT EXISTS (
    SELECT 1 FROM public.matches m
    WHERE m.id = match_id AND (auth.uid() = m.player1_id OR auth.uid() = m.player2_id)
  )
);

-- User stats: public read
CREATE POLICY "Stats are viewable by everyone" ON public.user_stats FOR SELECT USING (true);
CREATE POLICY "System can manage stats" ON public.user_stats FOR ALL USING (true);

-- Tournaments: public read
CREATE POLICY "Tournaments are viewable by everyone" ON public.tournaments FOR SELECT USING (true);
CREATE POLICY "System can manage tournaments" ON public.tournaments FOR ALL USING (true);

-- ==================== Functions ====================

-- Function to handle new user signup -> create profile + stats
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, username)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)));

  INSERT INTO public.user_stats (user_id, username)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)));

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to tally votes and determine winner
CREATE OR REPLACE FUNCTION public.tally_match_votes(p_match_id UUID)
RETURNS void AS $$
DECLARE
  v_p1_votes INTEGER;
  v_p2_votes INTEGER;
  v_winner UUID;
  v_loser UUID;
  v_match RECORD;
BEGIN
  SELECT * INTO v_match FROM public.matches WHERE id = p_match_id AND status = 'voting';
  IF NOT FOUND THEN RETURN; END IF;

  SELECT COUNT(*) INTO v_p1_votes FROM public.votes WHERE match_id = p_match_id AND voted_for = 'player1';
  SELECT COUNT(*) INTO v_p2_votes FROM public.votes WHERE match_id = p_match_id AND voted_for = 'player2';

  IF v_p1_votes >= v_p2_votes THEN
    v_winner := v_match.player1_id;
    v_loser := v_match.player2_id;
  ELSE
    v_winner := v_match.player2_id;
    v_loser := v_match.player1_id;
  END IF;

  UPDATE public.matches SET status = 'completed', winner_id = v_winner WHERE id = p_match_id;

  UPDATE public.user_stats SET
    wins = wins + 1,
    total_matches = total_matches + 1,
    total_votes_received = total_votes_received + CASE WHEN v_winner = v_match.player1_id THEN v_p1_votes ELSE v_p2_votes END,
    elo = elo + 25
  WHERE user_id = v_winner;

  UPDATE public.user_stats SET
    losses = losses + 1,
    total_matches = total_matches + 1,
    total_votes_received = total_votes_received + CASE WHEN v_loser = v_match.player1_id THEN v_p1_votes ELSE v_p2_votes END,
    elo = GREATEST(elo - 25, 0)
  WHERE user_id = v_loser;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_matches_status ON public.matches(status);
CREATE INDEX IF NOT EXISTS idx_matches_tournament ON public.matches(tournament_id);
CREATE INDEX IF NOT EXISTS idx_votes_match ON public.votes(match_id);
CREATE INDEX IF NOT EXISTS idx_answers_match ON public.answers(match_id);
CREATE INDEX IF NOT EXISTS idx_user_stats_elo ON public.user_stats(elo DESC);
CREATE INDEX IF NOT EXISTS idx_user_stats_wins ON public.user_stats(wins DESC);
