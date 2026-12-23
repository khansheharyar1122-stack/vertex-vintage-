/** A wire hanger whose hook goes over a rail. With clips, it holds a photo. */
export function Hanger({ clips }: { clips?: boolean }) {
  return (
    <svg viewBox="0 0 200 64" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="relative z-10 block w-full text-bone">
      <path d="M100 34V26c0-5 9-6 9-14a9.5 9.5 0 0 0-19-1" />
      {clips ? (
        <>
          <path d="M22 42h156M100 34v8" />
          <path d="M34 36h14v26H34zM152 36h14v26h-14z" className="fill-ink" />
        </>
      ) : (
        <path d="M100 34 36 60h128L100 34Z" />
      )}
    </svg>
  );
}
