import { cx } from "../cx";

/** Round red seal, e.g. "WEEK 49 · FEATURED" / "TUẦN 49 · NỔI BẬT". */
export function Seal({
  top,
  main,
  className,
  size = 132,
}: {
  top: string;
  main: string;
  className?: string;
  size?: number;
}) {
  return (
    <div className={cx("moc", className)} style={{ width: size, height: size }} aria-hidden>
      <span>
        <small>{top}</small>
        {main}
      </span>
    </div>
  );
}
