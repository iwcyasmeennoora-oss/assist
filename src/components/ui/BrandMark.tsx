export interface BrandMarkProps {
  tone?: 'dark' | 'light';
}

export function BrandMark({ tone = 'light' }: BrandMarkProps) {
  const boxClasses =
    tone === 'dark'
      ? 'bg-teal-500/15 border-teal-400/30 text-teal-300'
      : 'bg-[#0B162C] border-[#0B162C] text-teal-300';

  return (
    <span
      className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center shrink-0 ${boxClasses}`}
      aria-hidden="true"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M3 3.75L8 12.25L13 3.75"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="8" cy="4.25" r="1.25" fill="currentColor" />
      </svg>
    </span>
  );
}
