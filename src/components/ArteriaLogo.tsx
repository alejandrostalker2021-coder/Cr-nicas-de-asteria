export function ArteriaLogo({ className = '' }: { className?: string }) {
  return (
    <div className={`inline-flex items-center gap-3.5 select-none ${className}`}>
      <svg
        width="46"
        height="46"
        viewBox="0 0 46 46"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Architectural drafting ring */}
        <rect x="2" y="2" width="42" height="42" rx="11" fill="#1B2028" />
        {/* Two flowing arterial curves */}
        <path
          d="M11 33C11 21 20 22 25 17C28 14 31 12 35 12"
          stroke="#C93A32"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M11 17C18 17 21 23 26 27C29 29.5 32 32 35 32"
          stroke="#1E5A9E"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M23 11L23 35"
          stroke="#F2EFE9"
          strokeWidth="1.4"
          strokeDasharray="2 3"
          opacity="0.55"
        />
        {/* Central intersection node */}
        <circle cx="23" cy="22.5" r="5" fill="#F2EFE9" stroke="#1B2028" strokeWidth="1.8" />
        <circle cx="23" cy="22.5" r="2" fill="#CF8416" />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className="text-[clamp(2.4rem,4.4vw,3.6rem)] font-bold tracking-[-0.03em] text-[#1B2028]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Arteria
        </span>
      </div>
    </div>
  );
}
