import { Hero } from "@/components/hero";
import { FeedSkeleton } from "@/components/page-skeleton";
import { TickerPlaceholder } from "@/components/prompt-ticker";

// Instant feedback on navigation: without it a click showed nothing until the server finished.
// Not used on routes that call notFound() for a bad URL (/p/[slug], /u/[handle], /skills/[slug],
// /admin): a loading boundary starts the stream with 200, and those must still answer 404.
export default function Loading() {
  return (
    <>
      <Hero />
      <TickerPlaceholder />
      <div className="wrap">
        <FeedSkeleton />
      </div>
    </>
  );
}
