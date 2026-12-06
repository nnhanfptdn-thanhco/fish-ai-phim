export function HomeSkeleton() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="-mt-16 h-[64vh] w-full pt-16 skeleton-shimmer" />
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex gap-2 overflow-hidden pb-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-8 w-24 shrink-0 rounded-full skeleton-shimmer"
            />
          ))}
        </div>
        <div className="mt-6 h-7 w-60 rounded-lg skeleton-shimmer" />
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div key={idx} className="flex flex-col gap-3">
              <div className="aspect-[2/3] w-full rounded-2xl skeleton-shimmer" />
              <div className="h-4 w-4/5 rounded skeleton-shimmer" />
              <div className="h-3.5 w-3/5 rounded skeleton-shimmer" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Loading() {
  return <HomeSkeleton />;
}
