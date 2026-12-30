"use client";

import type { PromptKind } from "@montakun/core";
import { useEffect } from "react";
import { sendWaiting, track, watchErrors } from "@/lib/analytics";

/** Sends what the page before this one left behind: a sign-up or a new prompt. */
export function Analytics() {
  useEffect(sendWaiting, []);
  useEffect(watchErrors, []);
  return null;
}

/** Counts a prompt as seen, once each time its page or modal opens. */
export function TrackView({ promptId, kind }: { promptId: string; kind: PromptKind }) {
  useEffect(() => track("view_prompt", { prompt_id: promptId, kind }), [promptId, kind]);
  return null;
}
