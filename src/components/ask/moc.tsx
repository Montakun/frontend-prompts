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
interface Costume {
  /** Replaces the conical hat. */
  hat?: ReactNode;
  /** Something in the raised right hand, at 118 60. */
  held?: ReactNode;
  /** On the face or on top of the hat. */
  extra?: ReactNode;
}
// To the left of the pole, over the hat: on the right the edge of the window would cut it off.
const FLAG: Costume = {
  held: (
    <g stroke={INK} strokeWidth="2.4">
      <path d="M118 66V-24" strokeWidth="4" />
      <g transform="translate(-46 -30)">
        <path d="M119 6h45v30h-45z" fill="#da251d" />
        <path
          d="M141.5 12 143.5 18.2 150 18.2 144.8 22 146.8 28.3 141.5 24.4 136.2 28.3 138.2 22 133 18.2 139.5 18.2z"
          fill="#ff0"
          stroke="none"
        />
      </g>
    </g>
  ),
};
const FEATHERS = [-46, -28, -10, 10, 28, 46];
const COSTUMES: Record<FestiveId, Costume> = {
  noel: {
    hat: (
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
  },
  nammoi: {
    held: (
      <>
        <path d="M118 62V24" stroke={INK} strokeWidth="3" />
        <path
          d="M118 20V2M118 24L134 12M118 24L102 12M118 26L138 28M118 26L98 28M118 30L130 42M118 30L106 42"
          stroke="#e39a1c"
          strokeWidth="3.6"
        />
      </>
    ),
  },
  // A bowl of sweet soup to see the Kitchen God off.
  tao: {
    held: (
      <g stroke={INK} strokeWidth="2.6">
        <path d="M104 56h30c0 14-6 20-15 20s-15-6-15-20z" fill={LIGHT} />
        <path d="M106 56c4-6 22-6 26 0z" fill="#e39a1c" />
        <path d="M112 42c4-5-3-7 1-13M124 42c4-5-3-7 1-13" strokeWidth="2" />
      </g>
    ),
  },
  tet: {
    hat: (
      <>
        <path
          d="M24 54C22 22 40 14 60 14S98 22 96 54C80 44 40 44 24 54Z"
          fill="#1d3e7a"
          stroke={INK}
          strokeWidth="3"
        />
        <path
          d="M27 40C44 28 76 28 93 40M31 30C46 20 74 20 89 30"
          stroke="#7fa0d8"
          strokeWidth="2.4"
        />
      </>
    ),
    held: (
      <>
        <path d="M106 30h24v34h-24z" fill="#da251d" stroke={INK} strokeWidth="2.6" />
        <path d="M106 38l12 8 12-8" stroke="#f0b429" strokeWidth="2.4" />
        <circle cx="118" cy="54" r="4" fill="#f0b429" />
      </>
    ),
  },
  xuan: {
    extra: (
      <g stroke={INK}>
        <path d="M60 13Q58 0 64-10" strokeWidth="4.6" />
        <path
          d="M63-9C54-22 40-20 36-14C42-6 54-4 63-9ZM63-9C68-24 84-24 90-17C84-8 72-5 63-9Z"
          fill="#7dae45"
          strokeWidth="2.4"
        />
      </g>
    ),
  },
  phunu: {
    held: (
      <g stroke={INK} strokeWidth="2">
        <path d="M118 66V30" strokeWidth="5" />
        <path d="M118 66V30" stroke="#3f7a3a" />
        <path d="M118 50c10-10 18-6 20-2-6 6-14 6-20 2z" fill="#3f7a3a" />
        <circle cx="118" cy="22" r="13" fill="var(--color-son)" strokeWidth="2.6" />
        <path d="M118 22c4-6-8-6-6 1s14 6 14-2-10-10-16-4" />
      </g>
    ),
  },
  // The feather headdress of the figures on the bronze drums.
  gioto: {
    hat: (
      <g stroke={INK} strokeWidth="2.4">
        {FEATHERS.map((turn) => (
          <path
            key={turn}
            d="M60 50C52 28 54 4 60-10C66 4 68 28 60 50Z"
            transform={`rotate(${turn} 60 58)`}
            fill={turn % 4 ? "#d9b36a" : "var(--color-son)"}
          />
        ))}
        <path d="M22 42h76v14H22z" fill="#7a4a00" strokeWidth="3" />
        <path d="M28 49h64" stroke="#d9b36a" strokeWidth="3" strokeDasharray="6 6" />
      </g>
    ),
  },
  thongnhat: FLAG,
  quockhanh: FLAG,
  ha: {
    extra: (
      <g stroke={INK} strokeWidth="3.4">
        <path d="M36 68h22v8c0 9-20 9-22 0zM62 68h22v8c-2 9-22 9-22 0z" fill={INK} />
        <path d="M28 70l8-1M84 69l8 1M57 70h6" />
        <path d="M41 72l6 6M67 72l6 6" stroke={LIGHT} strokeWidth="2" />
      </g>
    ),
  },
  // The spool of the kite string.
  thieunhi: {
    held: (
      <>
        <path d="M108 52h20v14h-20z" fill="#9a6533" stroke={INK} strokeWidth="2.6" />
        <path d="M112 52v14M118 52v14M124 52v14" stroke={LIGHT} strokeWidth="2" />
      </>
    ),
  },
  thu: {
    extra: (
      <g stroke={INK} strokeWidth="2.4">
        <path
          d="M66 20C50 14 44-2 52-14C70-12 78 6 66 20Z"
          transform="rotate(38 66 20)"
          fill="#d9742b"
        />
        <path d="M66 22 72-6" transform="rotate(20 66 20)" strokeWidth="1.8" />
      </g>
    ),
  },
  trungthu: {
    held: (
      <g stroke={INK} strokeWidth="2.2">
        <path d="M116 66 128 14" strokeWidth="4" />
        <path d="M128 14v10" strokeWidth="1.8" />
        <circle cx="128" cy="43" r="19" strokeWidth="3" />
        <path
          d="M128.0 24.0L132.7 36.5L146.1 37.1L135.6 45.5L139.2 58.4L128.0 51.0L116.8 58.4L120.4 45.5L109.9 37.1L123.3 36.5Z"
          fill="#da251d"
        />
        <circle cx="128" cy="43" r="4.4" fill="#ffe27a" stroke="none" />
      </g>
    ),
  },
  dong: {
    hat: (
      <g stroke={INK} strokeWidth="3">
        <circle cx="60" cy="2" r="11" fill={LIGHT} />
        <path d="M24 46C22 20 40 10 60 10S98 20 96 46Z" fill="#1d3e7a" />
        <path d="M30 30 40 22 50 30 60 22 70 30 80 22 90 30" stroke={LIGHT} />
        <path d="M20 42H100V57H20Z" fill="#c9d6da" />
        <path d="M32 43v13M44 43v13M56 43v13M68 43v13M80 43v13M91 43v13" strokeWidth="1.8" />
      </g>
    ),
  },
  nhagiao: {
    extra: (
      <g stroke={INK} strokeWidth="3">
        <circle cx="48" cy="76" r="11.5" />
        <circle cx="72" cy="76" r="11.5" />
        <path d="M59 75h2" />
      </g>
    ),
    held: <path d="M113 34h9v28h-9z" fill={LIGHT} stroke={INK} strokeWidth="2.4" />,
  },
  vanhoa: {
    held: (
      <g stroke={INK} strokeWidth="2">
        <path d="M118 62 92 24C104 8 134 8 146 24Z" fill="#f0b429" strokeWidth="2.8" />
        <path d="M118 62 104 16M118 62V12M118 62 133 16" />
      </g>
    ),
  },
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
  const worn = costume ? COSTUMES[costume] : null;
  const limb = { stroke: INK, strokeWidth: 5 };
  // Whoever holds something keeps that arm up.
  const rightArm = <path d={ARMS[worn?.held ? "wave" : p.arms][1]} {...limb} />;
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
          {worn?.hat ?? CONICAL_HAT}
          {worn?.extra}
          {worn?.held}
        </g>
      </g>
    </svg>
  );
}
