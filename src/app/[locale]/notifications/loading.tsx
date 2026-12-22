import { PageSkeleton } from "@/components/page-skeleton";

// Instant feedback on navigation: without it a click showed nothing until the server finished.
// Not used on routes that call notFound() for a bad URL (/p/[slug], /u/[handle], /skills/[slug],
// /admin): a loading boundary starts the stream with 200, and those must still answer 404.
export default function Loading() {
  return <PageSkeleton page="notifications" />;
}
