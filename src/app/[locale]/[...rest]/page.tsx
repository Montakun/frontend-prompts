import { notFound } from "next/navigation";

// Unknown paths under /en or /vi render the localized not-found page.
export default function CatchAll() {
  notFound();
}
