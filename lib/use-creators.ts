"use client";

import { useEffect, useState } from "react";
import { DEMO_DATA } from "@/lib/demo";
import { fetchPublishedCreators } from "@/lib/directory";
import { getPublishedCreators } from "@/lib/mock-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CreatorCardModel } from "@/lib/types";

type State = {
  creators: CreatorCardModel[];
  loading: boolean;
  error: string | null;
};

// Module cache so switching Photographers / Videographers / Editors
// doesn't refetch or flash skeletons.
let cache: State | null = null;
let inflight: Promise<State> | null = null;

async function load(): Promise<State> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    if (DEMO_DATA) {
      return { creators: getPublishedCreators(), loading: false, error: null };
    }
    return {
      creators: [],
      loading: false,
      error: "We’re having trouble connecting. Please try again.",
    };
  }
  const { creators, error } = await fetchPublishedCreators(supabase);
  if (DEMO_DATA && creators.length === 0) {
    return { creators: getPublishedCreators(), loading: false, error: null };
  }
  return { creators, loading: false, error: error ?? null };
}

export function usePublishedCreators(): State {
  const [state, setState] = useState<State>(
    cache ?? { creators: [], loading: true, error: null }
  );
  useEffect(() => {
    if (cache) return;
    let cancelled = false;
    inflight = inflight ?? load();
    void inflight.then((s) => {
      cache = s.error ? null : s;
      inflight = null;
      if (!cancelled) setState(s);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}
