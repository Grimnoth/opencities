/** One button of the tools over a map, such as "Zoom in". Its box has `glass`. */
export const Tool = ({ name, d, onClick }: { name: string; d: string; onClick: (e: React.MouseEvent<HTMLElement>) => void }) => (
  <button onClick={onClick} aria-label={name} title={name} className="grid size-11 place-items-center">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
  </button>
);
