export default function Jester({className={className} aria-hidden="true"}:{className?:string}) {
  return (
    <svg className={className} aria-hidden="true" viewBox="0 0 240 260">
      <path d="M75 100 Q-15 10 30 10 Q85 5 120 85 Q155 -10 215 20 Q245 65 165 100"
        fill="#542345" stroke="#bc9761" strokeWidth="2" />
      <circle cx="30" cy="12" r="9" fill="#bc9761" />
      <circle cx="215" cy="20" r="9" fill="#bc9761" />
      <path d="M80 90 Q120 70 160 90 L170 150 Q120 205 70 150 Z"
        fill="#b8ac98" stroke="#bc9761" strokeWidth="2" />
      <path d="M80 117 L110 107 L100 140 Z M160 117 L130 107 L140 140 Z"
        fill="#1b1122" />
      <path d="M95 156 Q120 175 145 156"
        stroke="#552337" strokeWidth="5" fill="none" />
      <path d="M70 165 L20 220 L85 205 L120 255 L155 205 L220 220 L170 165"
        fill="#38213e" stroke="#bc9761" strokeWidth="3" />
    </svg>
  );
}

