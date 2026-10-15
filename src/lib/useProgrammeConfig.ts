import { useEffect, useState } from "react";
import { getSupabase, isSupabaseConfigured, STORAGE_BUCKETS } from "./supabase";
import type { ProgrammeConfig } from "./types";

const FALLBACK: ProgrammeConfig = {
  id: 1,
  cover_heading: "TRIBUTES IN LOVING MEMORY OF",
  cover_subject: "MAMA LYDIA ADERONKE ABIKE OJO (NÉE ARIYIBI)",
  cover_subtitle: "17 – 18 December 2026",
  portrait_path: null,
  family_announcement:
    "The family of Mama Lydia Aderonke Abike Ojo (Née Ariyibi) invites family, friends, colleagues, church members and well-wishers to honour her memory by submitting a tribute for the burial programme.",
  updated_at: new Date(0).toISOString(),
};

export function publicPortraitUrl(path: string | null | undefined): string | null {
  if (!path || !isSupabaseConfigured) return null;
  const { data } = getSupabase()
    .storage.from(STORAGE_BUCKETS.memorialAssets)
    .getPublicUrl(path);
  return data.publicUrl || null;
}

export interface UseProgrammeConfigResult {
  config: ProgrammeConfig;
  portraitUrl: string | null;
  loading: boolean;
  error: string | null;
}

export function useProgrammeConfig(): UseProgrammeConfigResult {
  const [config, setConfig] = useState<ProgrammeConfig>(FALLBACK);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setConfig(FALLBACK);
      setLoading(false);
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const { data, error: queryError } = await getSupabase()
          .from("programme_config")
          .select("*")
          .eq("id", 1)
          .maybeSingle();

        if (cancelled) return;
        if (queryError) {
          setError(queryError.message);
        } else if (data) {
          setConfig(data as ProgrammeConfig);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load settings.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return {
    config,
    portraitUrl: publicPortraitUrl(config.portrait_path),
    loading,
    error,
  };
}
