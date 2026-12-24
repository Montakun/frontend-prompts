import { type Ink } from "./ink";

/** Something snow and leaves lie on: the top edge of a picture, or the bottom of the header. */
export interface Ledge {
  el: Element;
  x: number;
  y: number;
  width: number;
  /** Tilt in radians. */
  tilt: number;
  /** How likely a flake is to stay when it meets the edge. */
  catches: number;
}

/** What a scene gets for each frame. Sizes are CSS px of the window. */
export interface Frame {
  k: Ink;
  /** Seconds into the scene. */
  t: number;
  dt: number;
  /** `t` in steps of a twelfth of a second, like cut-out animation. */
  pose: number;
  w: number;
  h: number;
  /** Size of the drawings: 1 on a window of 1000 x 640. */
  s: number;
  phone: boolean;
  /** Factor for the number of falling things, by the size of the window. */
  area: number;
  ledges: Ledge[];
  /** Bottom edge of the header. */
  header: number;
  /** Where feet and wheels go: the ticker when it is in the lower half, else the bottom. */
  ground: number;
  /** The raised hand of Mộc. */
  hand: readonly [x: number, y: number];
  /** From 0 to 1 while a skipped opening goes away. */
  leaving: number;
  /** The day in Vietnam, "2027-02-06". */
  day: string;
}

export interface Scene {
  /** Seconds until the opening is over; what comes after is the quiet part. */
  opening: number;
  /** Something stays after the opening. Otherwise the canvas stops. */
  ambient?: boolean;
  /** The opening hides the page, so the page must not take the click that ends it. */
  covers?: boolean;
  /** The scene draws its own way out when skipped; others fade. */
  ownExit?: boolean;
  start: () => (f: Frame) => void;
}
