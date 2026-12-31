import type { PostHog } from "posthog-js/dist/module.slim.no-external";
import type { PromptKind } from "@montakun/core";

/**
 * Product events (MON-123), sent to PostHog. Off unless NEXT_PUBLIC_POSTHOG_KEY is set, and off for
 * anyone whose browser asks not to be tracked. Nothing here may say who a person is: no handle,
 * name, e-mail, account id, search words or page address. See `onlyOurs`.
 */
interface Events {
  view_prompt: { prompt_id: string; kind: PromptKind };
  copy_prompt: { prompt_id: string; kind: PromptKind; translated: boolean };
  like: { prompt_id: string };
  save: { prompt_id: string };
  publish_prompt: { kind: PromptKind; published: boolean };
  open_in_video: { prompt_id: string };
  signup: { method: string };
}
export type EventName = keyof Events;

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
export const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

/** What PostHog needs to count people and visits: random ids and the version of its own script. */
const NEEDED = [
  "token",
  "distinct_id",
  "$device_id",
  "$session_id",
  "$insert_id",
  "$time",
  "$lib",
  "$lib_version",
  "$process_person_profile",
];

/** The SDK adds the address, referrer, browser and screen to every event. We send none of it. */
export function onlyOurs(
  properties: Record<string, unknown>,
  ours: Record<string, unknown>,
): Record<string, unknown> {
  const kept = [...NEEDED, ...Object.keys(ours)].filter((k) => k in properties);
  return {
    ...Object.fromEntries(kept.map((k) => [k, properties[k]])),
    $geoip_disable: true,
    // PostHog adds the address of the caller when this is not there.
    $ip: null,
  };
}

/** Do Not Track, or its successor Global Privacy Control. */
export function askedNotToTrack(nav: Navigator = navigator): boolean {
  const n = nav as Navigator & { globalPrivacyControl?: boolean };
  return n.doNotTrack === "1" || n.globalPrivacyControl === true;
}

const enabled = () => Boolean(KEY) && typeof window !== "undefined" && !askedNotToTrack();

/** Keys of our own properties per event name, so that `before_send` can tell them apart. */
const sent = new Map<string, Record<string, unknown>>();

let client: Promise<PostHog> | undefined;

/** The SDK is 60 KB, so it loads with the first event and once the page has nothing better to do. */
function load(): Promise<PostHog> {
  client ??= new Promise<void>((resolve) => {
    if ("requestIdleCallback" in window) requestIdleCallback(() => resolve(), { timeout: 3_000 });
    else setTimeout(resolve, 1_000);
  })
    .then(() => import("posthog-js/dist/module.slim.no-external"))
    .then(({ posthog }) => {
      posthog.init(KEY!, {
        api_host: POSTHOG_HOST,
        persistence: "localStorage",
        person_profiles: "never",
        respect_dnt: true,
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: false,
        capture_performance: false,
        disable_session_recording: true,
        disable_surveys: true,
        advanced_disable_flags: true,
        disable_external_dependency_loading: true,
        before_send: (e) => {
          const ours = e && sent.get(e.event);
          // An event that this file did not send.
          if (!ours) return null;
          return {
            ...e,
            properties: onlyOurs(e.properties, ours),
            $set: undefined,
            $set_once: undefined,
          };
        },
      });
      return posthog;
    });
  return client;
}

export function track<E extends EventName>(event: E, properties: Events[E]): void {
  if (!enabled()) return;
  sent.set(event, properties);
  load()
    .then((posthog) => posthog.capture(event, properties))
    // A blocker, or no network: the site works the same without it.
    .catch(() => undefined);
}

const LATER = "mtk-event";

/** For an action that leaves the page at once: the next page sends it (see <Analytics />). */
export function trackOnNextPage<E extends EventName>(event: E, properties: Events[E]): void {
  if (!enabled()) return;
  try {
    sessionStorage.setItem(LATER, JSON.stringify([event, properties]));
  } catch {
    // Storage is full or blocked: one event less.
  }
}

/** Set by /auth/callback when the account is new; holds the sign-in method. */
export const SIGNUP_COOKIE = "mtk-signup";

export function sendWaiting(): void {
  const method = new RegExp(`(?:^|; )${SIGNUP_COOKIE}=([a-z]+)`).exec(document.cookie)?.[1];
  if (method) {
    document.cookie = `${SIGNUP_COOKIE}=; path=/; max-age=0`;
    track("signup", { method });
  }
  try {
    const waiting = sessionStorage.getItem(LATER);
    if (!waiting) return;
    sessionStorage.removeItem(LATER);
    const [event, properties] = JSON.parse(waiting) as [EventName, Events[EventName]];
    track(event, properties);
  } catch {
    // Storage is blocked, or somebody changed it.
  }
}
