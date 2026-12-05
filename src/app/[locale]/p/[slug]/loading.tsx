// Placeholder in the ticket's shape on paper-deep: no spinner (MON-169).
export default function Loading() {
  return (
    <div className="wrap pt-20 pb-24" aria-busy="true">
      <div className="grid gap-12 md:grid-cols-[7fr_5fr]">
        <div className="bg-paper-deep aspect-[4/5]" />
        <div className="flex flex-col gap-4">
          <div className="bg-paper-deep h-10 w-3/4" />
          <div className="bg-paper-deep h-40" />
        </div>
      </div>
    </div>
  );
}
