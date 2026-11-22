interface TikTokMarkProps {
  size?: number;
}

export function TikTokMark({ size = 28 }: TikTokMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="10" fill="#121214" />
      {/* Cyan offset note */}
      <path
        d="M21.2 8.5v11.6a4.4 4.4 0 1 1-3.1-4.2v3a1.5 1.5 0 1 0 1.1 1.4V8.5h2Zm0 0c.5 2.4 2.2 4.3 4.6 4.7v2.8a7.4 7.4 0 0 1-4.6-1.9"
        stroke="#25F4EE"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(-0.9 -0.7)"
      />
      {/* Rose offset note */}
      <path
        d="M21.2 8.5v11.6a4.4 4.4 0 1 1-3.1-4.2v3a1.5 1.5 0 1 0 1.1 1.4V8.5h2Zm0 0c.5 2.4 2.2 4.3 4.6 4.7v2.8a7.4 7.4 0 0 1-4.6-1.9"
        stroke="#FE2C55"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(0.9 0.7)"
      />
      {/* Crisp white foreground note */}
      <path
        d="M21.2 8.5v11.6a4.4 4.4 0 1 1-3.1-4.2v3a1.5 1.5 0 1 0 1.1 1.4V8.5h2Zm0 0c.5 2.4 2.2 4.3 4.6 4.7v2.8a7.4 7.4 0 0 1-4.6-1.9"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function VerifiedBadge() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Conta verificada"
      className="shrink-0 inline-block"
    >
      <circle cx="10" cy="10" r="9" fill="#20D5EC" />
      <path
        d="M6.4 10.3L8.8 12.7L13.8 7.5"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
