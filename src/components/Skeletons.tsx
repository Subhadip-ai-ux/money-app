export function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-5" aria-busy="true" aria-label="Loading dashboard">
      <div className="h-8 w-52 rounded-xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-40 w-full rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-72 rounded-3xl bg-slate-200 dark:bg-slate-800 lg:col-span-5" />
        <div className="h-96 rounded-3xl bg-slate-200 dark:bg-slate-800 lg:col-span-7" />
      </div>
    </div>
  );
}
