// Shared visual pieces for StrathMart's Njia-style look: the logo, line icons,
// the price plate, stickers, illustrations and empty states.

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

const ICON_PATHS = {
  arrowLeft: <path d="M19 12H5m6-6-6 6 6 6" />,
  arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
  search: (<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>),
  box: (<><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z" /><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" /></>),
  shield: (<><path d="M12 3 5 6v5c0 4.4 3 8.3 7 10 4-1.7 7-5.6 7-10V6z" /><path d="m9 12 2.2 2.2L15.5 10" /></>),
  phone: (<><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></>),
  chat: <path d="M5 18.5 3.5 21l.9-4.1A8 8 0 1 1 8 19.4" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  warning: (<><path d="M12 4 2.8 19.5h18.4z" /><path d="M12 10v4.2M12 17.2v.1" /></>),
  camera: (<><path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.4" /></>),
  star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8z" />,
  send: <path d="M4 12 20 4l-5 16-3.2-6.6zM11.8 13.4 20 4" />,
  plus: <path d="M12 5v14M5 12h14" />,
  card: (<><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18M7 15h3" /></>),
  user: (<><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c1.3-3.6 4.2-5.4 7.5-5.4s6.2 1.8 7.5 5.4" /></>),
  grid: (<><rect x="4" y="4" width="6.5" height="6.5" rx="3.2" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="3.2" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="3.2" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="3.2" /></>),
  chart: (<><rect x="3.5" y="4" width="17" height="16" rx="3" /><path d="m7 15 3.5-3.5 3 2.5L17 9.5" /></>),
  settings: (<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="17" r="2.2" /></>),
  logout: (<><path d="M14 4.5H6.5v15H14" /><path d="M10.5 12H20m-3.5-3.5L20 12l-3.5 3.5" /></>),
  hourglass: <path d="M7 3.5h10M7 20.5h10M8 3.5c0 4.5 8 4.5 8 8.5s-8 4-8 8.5M16 3.5c0 4.5-8 4.5-8 8.5s8 4 8 8.5" />,
};

export function Icon({ name, size = 20, className = '', ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className} {...STROKE} {...rest}>
      {ICON_PATHS[name]}
    </svg>
  );
}

/** The StrathMart mark: a marigold price tag on an ink tile. */
export function LogoMark({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="11" fill="#0F1D33" stroke="#F4F1E6" strokeOpacity="0.25" />
      <path d="M11 12.5h10.5l8 8-9 9-8-8V13a.5.5 0 0 1 .5-.5Z" fill="#F2B230" transform="rotate(-8 20 20)" />
      <circle cx="16" cy="17.5" r="2" fill="#0F1D33" transform="rotate(-8 20 20)" />
    </svg>
  );
}

/** Njia's route plate, as a price: a dark plate with the amount in a marigold box. */
export function PricePlate({ amount, size = 'md', tilt = true, className = '' }) {
  const big = size === 'lg';
  const small = size === 'sm';
  return (
    <span
      className={`inline-flex items-center rounded-[14px] bg-ink text-cream ring-2 ring-[#3A4A66] ${
        big ? 'gap-3 pl-4 pr-1.5 py-1.5' : small ? 'gap-1.5 pl-2.5 pr-1 py-1' : 'gap-2 pl-3 pr-1 py-1'
      } ${tilt ? '-rotate-2' : ''} ${className}`}
    >
      <span className={`font-display font-bold leading-none ${big ? 'text-base' : 'text-[11px]'} text-cream/80`}>KSh</span>
      <span
        className={`rounded-[10px] bg-accent font-display font-extrabold leading-none text-ink ${
          big ? 'px-3 py-2 text-3xl md:text-4xl' : small ? 'px-2 py-1 text-sm' : 'px-2.5 py-1.5 text-lg'
        }`}
      >
        {Number(amount || 0).toLocaleString()}
      </span>
    </span>
  );
}

/** Round white back button, as on every Njia screen. */
export function BackButton({ onClick, label = 'Back' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-card text-ink shadow-float ring-1 ring-line transition hover:ring-ink/30"
    >
      <Icon name="arrowLeft" size={20} />
    </button>
  );
}

/** An empty or error state: a line icon in a soft circle, a heading and a line of text. */
export function EmptyState({ icon = 'box', title, text, children, className = '' }) {
  return (
    <div className={`card flex flex-col items-center px-6 py-12 text-center ${className}`}>
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-soft text-ink">
        <Icon name={icon} size={28} />
      </span>
      {title && <h3 className="mt-4 text-xl font-bold text-ink">{title}</h3>}
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

/** Three-step progress for seller sign-up. */
export function Stepper({ current }) {
  return (
    <ol className="flex items-center gap-2" aria-label={`Step ${current} of 3`}>
      {[1, 2, 3].map((n) => {
        const done = n < current;
        const active = n === current;
        return (
          <li key={n} className="flex items-center gap-2">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full font-display text-sm font-bold ${
                done ? 'bg-ink text-cream' : active ? 'bg-accent text-ink -rotate-6 shadow-[0_2px_0_rgba(15,29,51,0.25)]' : 'border-2 border-dashed border-ink/30 text-muted'
              }`}
            >
              {done ? <Icon name="check" size={16} strokeWidth={2.6} /> : n}
            </span>
            {n < 3 && <span className={`h-0.5 w-8 rounded ${done ? 'bg-ink' : 'border-t-2 border-dashed border-ink/25'}`} />}
          </li>
        );
      })}
    </ol>
  );
}

/** Rating stars in marigold. */
export function Stars({ score, size = 16 }) {
  const filled = Math.round(score || 0);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${Number(score || 0).toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon
          key={i}
          name="star"
          size={size}
          strokeWidth={1.6}
          className={i <= filled ? 'text-ink' : 'text-ink/20'}
          fill={i <= filled ? '#F2B230' : 'none'}
        />
      ))}
    </span>
  );
}

/** Triangle bunting, from Njia's "Safari njema" screen. */
export function Bunting({ className = '' }) {
  const colours = ['#0F1D33', '#F2B230', '#F4F1E6', '#D2603A', '#D9EBDC', '#0F1D33', '#F2B230', '#F4F1E6', '#D2603A', '#D9EBDC', '#0F1D33', '#F2B230'];
  return (
    <svg viewBox="0 0 480 60" className={className} aria-hidden="true" preserveAspectRatio="none">
      <path d="M0 8 Q 240 40 480 8" fill="none" stroke="#0F1D33" strokeWidth="2" />
      {colours.map((c, i) => {
        const x = 12 + i * 39;
        const t = x / 480;
        const y = 8 + 4 * 32 * t * (1 - t) * 0.95;
        return (
          <path key={i} d={`M${x} ${y} l26 1 l-12 30 z`} fill={c} stroke="#0F1D33" strokeWidth="2" strokeLinejoin="round" />
        );
      })}
    </svg>
  );
}

/** A campus market stall in Njia's line-art style. */
export function StallIllustration({ className = '' }) {
  const ink = '#0F1D33';
  return (
    <svg viewBox="0 0 420 300" className={className} role="img" aria-label="A student market stall with books, a laptop and a hoodie">
      <circle cx="330" cy="70" r="38" fill="#F7EEB0" />
      <rect x="0" y="246" width="420" height="54" fill="#E9E5D6" />
      <path d="M20 262 h90 M150 280 h120 M300 266 h90" stroke={ink} strokeWidth="2.5" strokeLinecap="round" opacity="0.35" />
      {/* posts */}
      <rect x="70" y="92" width="10" height="160" fill={ink} />
      <rect x="340" y="92" width="10" height="160" fill={ink} />
      {/* awning */}
      <path d="M52 70 h316 l16 44 H36 z" fill="#F2B230" stroke={ink} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M36 114 q22 18 44 0 q22 18 44 0 q22 18 44 0 q22 18 44 0 q22 18 44 0 q22 18 44 0 q22 18 44 0 q22 18 44 0" fill="#F4F1E6" stroke={ink} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M46 92 l18 -10 18 10 18 -10 18 10 18 -10 18 10 18 -10 18 10 18 -10 18 10 18 -10 18 10 18 -10 18 10 18 -10 18 10 18 -10 18 10" fill="none" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      {/* counter */}
      <rect x="48" y="196" width="324" height="58" rx="6" fill="#FFFFFF" stroke={ink} strokeWidth="3.5" />
      <path d="M60 214 h300" stroke={ink} strokeWidth="2.5" strokeDasharray="2 9" strokeLinecap="round" />
      {/* books */}
      <rect x="86" y="172" width="70" height="14" rx="2" fill="#D2603A" stroke={ink} strokeWidth="3" />
      <rect x="92" y="158" width="62" height="14" rx="2" fill="#D9EBDC" stroke={ink} strokeWidth="3" />
      <rect x="84" y="144" width="66" height="14" rx="2" fill={ink} stroke={ink} strokeWidth="3" />
      <rect x="84" y="186" width="74" height="12" rx="2" fill="#F2B230" stroke={ink} strokeWidth="3" />
      {/* laptop */}
      <path d="M180 150 h80 v42 h-80 z" fill="#FFFFFF" stroke={ink} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M190 160 h60 v24 h-60 z" fill="#D9EBDC" />
      <path d="M168 192 h104 l8 6 H160 z" fill={ink} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      {/* hoodie on a hanger */}
      <path d="M310 124 v10" stroke={ink} strokeWidth="3" strokeLinecap="round" />
      <path d="M290 140 q20 -10 40 0 l18 12 -8 14 -10 -6 v34 h-40 v-34 l-10 6 -8 -14 z" fill="#0F1D33" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M302 141 q8 10 16 0" fill="none" stroke="#F2B230" strokeWidth="3" strokeLinecap="round" />
      {/* price tag */}
      <g transform="rotate(-10 238 232)">
        <path d="M206 222 h46 l12 10 -12 10 h-46 z" fill="#F2B230" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="252" cy="232" r="3" fill={ink} />
        <text x="214" y="237" fontFamily="Bricolage Grotesque Variable, sans-serif" fontWeight="800" fontSize="14" fill={ink}>KSh</text>
      </g>
      {/* hand-drawn sparkle */}
      <path d="M392 160 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 z" fill="none" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

/** A phone receiving an M-Pesa prompt, for the payment screen. */
export function PhoneIllustration({ className = '' }) {
  const ink = '#0F1D33';
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden="true">
      <circle cx="250" cy="60" r="34" fill="#F7EEB0" />
      <rect x="0" y="160" width="320" height="40" fill="#E9E5D6" />
      <rect x="118" y="30" width="84" height="150" rx="16" fill="#FFFFFF" stroke={ink} strokeWidth="4" />
      <rect x="128" y="50" width="64" height="102" rx="6" fill="#D9EBDC" />
      <rect x="136" y="64" width="48" height="10" rx="3" fill={ink} />
      <rect x="136" y="82" width="34" height="8" rx="3" fill={ink} opacity="0.35" />
      <rect x="136" y="122" width="48" height="18" rx="9" fill="#F2B230" stroke={ink} strokeWidth="3" />
      <path d="M150 166 h20" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <path d="M90 70 q-14 20 0 40 M74 60 q-24 30 0 60" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M230 110 q14 20 0 40 M246 100 q24 30 0 60" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}
