/**
 * Blue postage stamp showing Credit. Render it ONLY for the account owner
 * (NFR-UI-08: never on public pages, OG images or public APIs).
 */
export function CreditStamp({
  amount,
  label = "CREDIT",
  title,
  tilt,
}: {
  /** Already locale-formatted number. */
  amount: string;
  label?: string;
  title?: string;
  tilt?: number;
}) {
  return (
    <span className="tem" title={title} style={tilt != null ? { rotate: `${tilt}deg` } : undefined}>
      <span>
        <b>{amount}</b>
        <br />
        {label}
      </span>
    </span>
  );
}
