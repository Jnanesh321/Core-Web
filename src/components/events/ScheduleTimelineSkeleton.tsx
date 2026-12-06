const SKELETON_ROWS = [1, 2, 3, 4];

export function ScheduleTimelineSkeleton() {
  return (
    <div
      aria-label="Loading schedule"
      aria-busy="true"
      className="space-y-4"
    >
      {SKELETON_ROWS.map((row) => (
        <div
          key={row}
          className="flex min-h-[76px] min-w-0 gap-4"
        >
          <div className="w-3 shrink-0">
            <div className="mx-auto h-full w-px bg-[var(--div)]" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2 pb-3 sm:flex-row sm:gap-6">
            <div className="h-3 w-28 shrink-0 rounded-sm bg-[var(--div)] sm:mt-2" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-2/3 max-w-64 rounded-sm bg-[var(--div)]" />
              <div className="h-3 w-full max-w-96 rounded-sm bg-[var(--div)]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default ScheduleTimelineSkeleton;
