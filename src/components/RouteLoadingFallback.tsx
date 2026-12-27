export function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="mx-auto min-h-[30vh] w-full max-w-7xl px-4 py-8 md:px-6"
    >
      <span className="sr-only">Loading page</span>
      <div className="h-8 w-48 rounded-lg bg-[#eceae4]" />
      <div className="mt-4 h-4 w-2/3 max-w-lg rounded bg-[#efeee9]" />
    </div>
  );
}
