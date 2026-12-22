import Link from "next/link";

// Requests outside /en and /vi that the proxy did not rewrite.
export default function RootNotFound() {
  return (
    <html lang="en">
      <body
        style={{ fontFamily: "system-ui", padding: 48, background: "#F4ECDD", color: "#1B1A17" }}
      >
        <h1>Not found</h1>
        <p>
          <Link href="/en">Back to Montakun Prompts</Link>
        </p>
      </body>
    </html>
  );
}
