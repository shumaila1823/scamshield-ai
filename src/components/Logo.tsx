interface LogoProps {
  compact?: boolean;
}

export function Logo({ compact = false }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M14 2.5L4.5 6.4V13.4C4.5 19.6 8.6 24.4 14 26C19.4 24.4 23.5 19.6 23.5 13.4V6.4L14 2.5Z"
          fill="#0D1526"
          stroke="#22D3EE"
          strokeWidth="1.75"
        />
        <path
          d="M14 6.5L8.2 9V13.3C8.2 17.5 10.6 20.9 14 22.3C17.4 20.9 19.8 17.5 19.8 13.3V9L14 6.5Z"
          fill="#06B6D4"
          fillOpacity="0.16"
        />
        <path
          d="M10.8 14.3L13 16.5L17.4 11.7"
          stroke="#22D3EE"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span className="font-display text-[17px] font-semibold tracking-tight text-slate-100">
          ScamShield AI
        </span>
      )}
    </span>
  );
}
