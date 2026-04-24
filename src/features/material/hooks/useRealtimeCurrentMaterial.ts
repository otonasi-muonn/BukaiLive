"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { MaterialRow } from "@/types";

type RealtimePayload<T = Record<string, unknown>> = {
  new: T;
  old: Partial<T>;
  eventType: "INSERT" | "UPDATE" | "DELETE";
};

type UseRealtimeCurrentMaterialOptions = {
  sessionId: string;
  initialMaterial: MaterialRow | null;
};

export function useRealtimeCurrentMaterial({
  sessionId,
  initialMaterial
}: UseRealtimeCurrentMaterialOptions) {
  const [currentMaterial, setCurrentMaterial] = useState<MaterialRow | null>(initialMaterial);
  const [sessionEnded, setSessionEnded] = useState(false);

  useEffect(() => {
    setCurrentMaterial(initialMaterial);
    setSessionEnded(false);
  }, [initialMaterial]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();

    const sessionChannel = supabase
      .channel(`session-material:${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "sessions",
          filter: `id=eq.${sessionId}`
        },
        async (payload: RealtimePayload) => {
          const active = (payload.new as { is_active?: boolean }).is_active;
          if (active === false) {
            setSessionEnded(true);
            setCurrentMaterial(null);
            return;
          }

          const currentMaterialId = (payload.new as { current_material_id: string | null })
            .current_material_id;

          if (!currentMaterialId) {
            setCurrentMaterial(null);
            return;
          }

          const { data, error } = await supabase
            .from("materials")
            .select("id, session_id, type, title, body, image_path, display_order, created_at")
            .eq("id", currentMaterialId)
            .maybeSingle();

          if (!error) {
            setCurrentMaterial(data as MaterialRow | null);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "sessions",
          filter: `id=eq.${sessionId}`
        },
        () => {
          setSessionEnded(true);
          setCurrentMaterial(null);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(sessionChannel);
    };
  }, [sessionId]);

  return { currentMaterial, setCurrentMaterial, sessionEnded };
}
