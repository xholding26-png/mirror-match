"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <nav className="relative z-20 border-b border-dark-border bg-dark/80 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-sm font-bold group-hover:shadow-lg group-hover:shadow-accent/30 transition-shadow">
            ⚔️
          </div>
          <span className="text-lg font-bold glow-text">Mirror Match</span>
        </Link>

        <div className="flex items-center gap-6">
          <Link href="/" className="text-sm text-gray-400 hover:text-white transition-colors">
            Matches
          </Link>
          <Link href="/tournament" className="text-sm text-gray-400 hover:text-white transition-colors">
            Bracket
          </Link>
          <Link href="/leaderboard" className="text-sm text-gray-400 hover:text-white transition-colors">
            Leaderboard
          </Link>

          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-accent-light">{user.email?.split("@")[0]}</span>
              <button onClick={handleSignOut} className="text-xs text-gray-500 hover:text-red-400 transition-colors">
                Sign out
              </button>
            </div>
          ) : (
            <Link href="/login" className="btn-primary text-sm !py-2 !px-4">
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
