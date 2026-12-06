export function WatchSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-4 h-4 w-48 rounded skeleton-shimmer" />
      <div className="aspect-video w-full rounded-2xl skeleton-shimmer" />
      <div className="mt-5 flex flex-wrap gap-3 pb-5">
        <div className="h-10 w-28 rounded-full skeleton-shimmer" />
        <div className="h-10 w-32 rounded-full skeleton-shimmer" />
        <div className="h-10 w-44 rounded-full skeleton-shimmer" />
      </div>
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="h-8 w-2/3 rounded-lg skeleton-shimmer" />
          <div className="h-4 w-1/2 rounded skeleton-shimmer" />
          <div className="h-24 w-full rounded-xl skeleton-shimmer" />
        </div>
        <div className="h-56 rounded-2xl lg:col-span-5 skeleton-shimmer" />
      </div>
    </div>
  );
}

export default function WatchLoading() {
  return <WatchSkeleton />;
}
