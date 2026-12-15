export function FnxLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#141720" />
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9.25" stroke="#F59E0B" strokeOpacity="0.35" strokeWidth="1.5" />
      <path
        d="M20 7L30 12.2V20.5C30 26.8 25.6 31.6 20 33.5C14.4 31.6 10 26.8 10 20.5V12.2L20 7Z"
        fill="#F59E0B"
        fillOpacity="0.14"
        stroke="#F59E0B"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M15.2 24.5L20 13.5L24.8 24.5M17 20.8H23"
        stroke="#FCD34D"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
