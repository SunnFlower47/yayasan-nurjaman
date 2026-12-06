import { Skeleton, SkeletonCard, SkeletonTable } from "@/components/shared";

export default function AdminSectionLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 rounded-lg border border-border bg-card p-6">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <SkeletonTable columns={5} rows={5} />
    </div>
  );
}
