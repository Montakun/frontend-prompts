import type { ReactNode } from "react";
import type { FestiveId } from "@/lib/festive/calendar";

/**
 * Mộc, the assistant (approved 2026-12-20): the red seal of the logo with a conical hat.
 * One drawing: crouch, jump and land make one hop, wave answers a hover, think
 * waits for an answer, sit is for the edge of the open window. On the guided tour he flies holding
 * the brim of his hat and points to his right (flip him for the left). Decorative: whatever holds
 * it carries the label.
 */
export type MocPose =
  "idle" | "crouch" | "jump" | "land" | "wave" | "think" | "sit" | "fly" | "pointUp" | "pointDown";

const INK = "var(--color-ink)";
const LIGHT = "var(--color-paper-raised)";

type Pair = readonly [left: string, right: string];
const ARMS = {
  down: ["M28 84Q16 90 15 101", "M92 84Q104 90 105 101"],
  up: ["M28 82Q8 78 2 60", "M92 82Q112 78 118 60"],
  out: ["M28 82Q14 80 6 88", "M92 82Q106 80 114 88"],
  wave: ["M28 84Q16 90 15 101", "M92 82Q112 78 118 60"],
  think: ["M28 84Q16 90 15 101", "M92 88Q104 104 82 103"],
  sit: ["M28 84Q18 94 22 108", "M92 84Q102 94 98 108"],
  brim: ["M28 84Q6 80 13 57", "M92 84Q114 80 107 57"],
  pointUp: ["M28 84Q16 90 15 101", "M92 84Q116 82 127 56"],
  pointDown: ["M28 84Q16 90 15 101", "M92 84Q114 88 126 110"],
} satisfies Record<string, Pair>;
const LEGS = {
  stand: ["M47 110V126H39", "M73 110V126H81"],
  jump: ["M46 110Q40 120 31 119", "M74 110Q80 120 89 119"],
  bent: ["M46 110Q36 118 42 126H34", "M74 110Q84 118 78 126H86"],
  sit: ["M46 110Q44 120 46 132H38", "M74 110Q76 120 74 132H82"],
  fly: ["M46 110Q42 122 48 131", "M74 110Q70 122 76 131"],
} satisfies Record<string, Pair>;

const bothEyes = (draw: (x: number) => ReactNode) => [48, 72].map(draw);
const EYES = {
  open: bothEyes((x) => (
    <g key={x}>
      <ellipse cx={x} cy="76" rx="6.5" ry="8" fill={LIGHT} />
      <circle cx={x + 1} cy="77.5" r="3.6" fill={INK} />
      <circle cx={x + 2.2} cy="76" r="1.2" fill={LIGHT} />
    </g>
  )),
  up: bothEyes((x) => (
    <g key={x}>
      <ellipse cx={x} cy="76" rx="6.5" ry="8" fill={LIGHT} />
      <circle cx={x + 2} cy="72.5" r="3.6" fill={INK} />
    </g>
  )),
  happy: bothEyes((x) => (
    <path key={x} d={`M${x - 6} 78Q${x} 69 ${x + 6} 78`} stroke={LIGHT} strokeWidth="4" />
  )),
  shut: bothEyes((x) => (
    <path key={x} d={`M${x - 6} 77H${x + 6}`} stroke={LIGHT} strokeWidth="4" />
  )),
};
const MOUTHS = {
  smile: <path d="M53 91Q60 98 67 91" stroke={LIGHT} strokeWidth="3.5" />,
  open: <path d="M51 89H69Q68 101 60 101Q52 101 51 89Z" fill={LIGHT} />,
  // The cursor block of the logo.
  cursor: <rect x="55" y="92" width="10" height="4.5" fill={LIGHT} />,
};

interface Pose {
  arms: keyof typeof ARMS;
  legs: keyof typeof LEGS;
  eyes: keyof typeof EYES;
  mouth: keyof typeof MOUTHS;
  /** Lean, squash and lift, around the feet. */
  body?: string;
  /** Width of the shadow on the ground; 0 = none. */
  shadow: number;
}
const POSES: Record<MocPose, Pose> = {
  idle: { arms: "down", legs: "stand", eyes: "open", mouth: "smile", shadow: 34 },
  crouch: {
    arms: "out",
    legs: "bent",
    eyes: "shut",
    mouth: "cursor",
    body: "translate(60 126) scale(1.12 .84) translate(-60 -126)",
    shadow: 38,
  },
  jump: {
    arms: "up",
    legs: "jump",
    eyes: "happy",
    mouth: "open",
    body: "translate(60 112) scale(.95 1.05) translate(-60 -126)",
    shadow: 20,
  },
  land: {
    arms: "out",
    legs: "bent",
    eyes: "happy",
    mouth: "smile",
    body: "translate(60 126) scale(1.08 .9) translate(-60 -126)",
    shadow: 37,
  },
  wave: {
    arms: "wave",
    legs: "stand",
    eyes: "open",
    mouth: "open",
    body: "rotate(-5 60 126)",
    shadow: 34,
  },
  think: {
    arms: "think",
    legs: "stand",
    eyes: "up",
    mouth: "cursor",
    body: "rotate(4 60 126)",
    shadow: 34,
  },
  sit: { arms: "sit", legs: "sit", eyes: "open", mouth: "smile", shadow: 0 },
  fly: { arms: "brim", legs: "fly", eyes: "happy", mouth: "open", shadow: 0 },
  pointUp: {
    arms: "pointUp",
    legs: "stand",
    eyes: "open",
    mouth: "open",
    body: "rotate(3 60 126)",
    shadow: 0,
  },
  pointDown: {
    arms: "pointDown",
    legs: "stand",
    eyes: "open",
    mouth: "open",
    body: "rotate(3 60 126)",
    shadow: 0,
  },
};

const CONICAL_HAT = (
  <>
    <path
      d="M60 12Q63 12 65 15L105 50Q109 55 102 56Q60 64 18 56Q11 55 15 50L55 15Q57 12 60 12Z"
      fill="var(--color-paper-deep)"
      stroke={INK}
      strokeWidth="3"
    />
    <path
      d="M45 25.5Q60 30 75 25.5M32 38Q60 46 88 38"
      stroke={INK}
      strokeOpacity=".45"
      strokeWidth="1.6"
    />
  </>
);
/** What replaces the conical hat on festive days. */
const COSTUMES: Record<FestiveId, ReactNode> = {
  noel: (
    <g stroke={INK} strokeWidth="3">
      <path
        d="M24 50C24 22 48 2 74 8C92 12 108 22 112 40C100 28 94 34 96 50Z"
        fill="var(--color-son)"
      />
      <path
        d="M20 44C40 36 80 36 100 44C106 50 104 58 98 58C76 52 44 52 22 58C16 56 16 48 20 44Z"
        fill={LIGHT}
      />
      <circle cx="112" cy="43" r="9" fill={LIGHT} />
    </g>
  ),
};

export function Moc({
  pose = "idle",
  costume,
  className,
}: {
  pose?: MocPose;
  costume?: FestiveId | null;
  className?: string;
}) {
  const p = POSES[pose];
  const limb = { stroke: INK, strokeWidth: 5 };
  const rightArm = <path d={ARMS[p.arms][1]} {...limb} />;
  return (
    <svg
      viewBox="-10 -24 140 164"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
      data-pose={pose}
      className={className}
    >
      {p.shadow ? (
        <ellipse cx="60" cy="130" rx={p.shadow} ry="4.5" fill={INK} fillOpacity=".18" />
      ) : null}
      <g className="moc-body">
        <g transform={p.body}>
          <path d={LEGS[p.legs].join("")} {...limb} />
          <path d={ARMS[p.arms][0]} {...limb} />
          {p.arms === "think" ? null : rightArm}
          <rect
            x="26"
            y="46"
            width="68"
            height="66"
            rx="11"
            fill="var(--color-son)"
            stroke={INK}
            strokeWidth="3"
          />
          <rect x="32.5" y="52.5" width="55" height="53" rx="6" stroke={LIGHT} strokeWidth="2" />
          {EYES[p.eyes]}
          {MOUTHS[p.mouth]}
          {p.arms === "think" ? rightArm : null}
          {costume ? COSTUMES[costume] : CONICAL_HAT}
        </g>
      </g>
    </svg>
  );
}
