import { useId } from 'react';

interface VowsssLogoMarkProps {
  /** 'dark' untuk latar belakang gelap (hero hitam), 'light' untuk latar belakang putih */
  surface?: 'dark' | 'light';
  className?: string;
  showStudio?: boolean;
}

export function VowsssLogoMark({
  surface = 'light',
  className = 'h-12 w-auto md:h-[60px]',
  showStudio = false,
}: VowsssLogoMarkProps) {
  const rawId = useId().replace(/:/g, '');
  const isDarkSurface = surface === 'dark';

  const eyeBallId = `vowsss-eyeball-${rawId}`;
  const pupilId = `vowsss-pupil-${rawId}`;
  const dropletBodyId = `vowsss-droplet-body-${rawId}`;
  const dropletGlossId = `vowsss-droplet-gloss-${rawId}`;
  const neonGlowId = `vowsss-neon-${rawId}`;
  const leftClipId = `vowsss-left-clip-${rawId}`;
  const rightClipId = `vowsss-right-clip-${rawId}`;

  const topBarColor = isDarkSurface ? '#77797c' : '#525252';
  const secondBarColor = isDarkSurface ? '#e5e7eb' : '#171717';
  const vOuterCyan = isDarkSurface ? '#5ce1e6' : '#0ea5b3';
  const vInnerColor = isDarkSurface ? '#f3f4f6' : '#171717';
  const diamondContrast = isDarkSurface ? '#ffffff' : '#171717';
  const diamondCyan = isDarkSurface ? '#5ce1e6' : '#0ea5b3';
  const wShadow2 = isDarkSurface ? '#4b4d52' : '#d4d4d4';
  const wShadow1 = isDarkSurface ? '#8e9299' : '#737373';
  const wMainColor = isDarkSurface ? '#62dce3' : '#14b8c4';
  const wLine1 = isDarkSurface ? '#e5e7eb' : '#171717';
  const wLine2 = isDarkSurface ? '#9ca3af' : '#525252';
  const sStrokeColor = isDarkSurface ? '#8cf6fc' : '#0891b2';
  const studioTextColor = isDarkSurface ? 'text-[#8cf6fc]' : 'text-[#0891b2]';

  const logoSvg = (
    <svg
      viewBox="90 84 286 188"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Logo Vowsss"
      className={className}
    >
      <defs>
        <radialGradient
          id={eyeBallId}
          cx="42%"
          cy="35%"
          r="60%"
          fx="35%"
          fy="30%"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="68%" stopColor="#e4e6e9" />
          <stop offset="100%" stopColor="#8b9098" />
        </radialGradient>

        <radialGradient id={pupilId} cx="45%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#3a3d42" />
          <stop offset="55%" stopColor="#141517" />
          <stop offset="100%" stopColor="#000000" />
        </radialGradient>

        <linearGradient
          id={dropletBodyId}
          x1="20%"
          y1="10%"
          x2="85%"
          y2="90%"
        >
          <stop offset="0%" stopColor="#14737d" />
          <stop offset="55%" stopColor="#198c96" />
          <stop offset="100%" stopColor="#0d5259" />
        </linearGradient>

        <radialGradient id={dropletGlossId} cx="35%" cy="65%" r="55%">
          <stop offset="0%" stopColor="#aefaff" />
          <stop offset="45%" stopColor="#58dce3" />
          <stop offset="100%" stopColor="#1c939e" stopOpacity="0" />
        </radialGradient>

        <filter
          id={neonGlowId}
          x="-40%"
          y="-40%"
          width="180%"
          height="180%"
        >
          <feGaussianBlur
            stdDeviation={isDarkSurface ? '2.2' : '1.1'}
            result="blur1"
          />
          <feMerge>
            <feMergeNode in="blur1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <clipPath id={leftClipId}>
          <circle cx="118" cy="112" r="24" />
        </clipPath>
        <clipPath id={rightClipId}>
          <circle cx="187" cy="112" r="24" />
        </clipPath>
      </defs>

      {/* Garis Horizontal & Segitiga V */}
      <g>
        <rect
          x="94"
          y="148"
          width="117"
          height="5.5"
          fill={topBarColor}
          rx="1"
        />
        <rect x="94" y="159" width="117" height="2.5" fill={secondBarColor} />
      </g>

      <path
        d="M 97 179 L 111 179 L 152.5 235 L 194 179 L 208 179 L 152.5 251 Z"
        fill="none"
        stroke={vOuterCyan}
        strokeWidth="3.2"
        strokeLinejoin="miter"
      />

      <path
        d="M 101 163 L 152.5 231 L 204 163"
        fill="none"
        stroke={vInnerColor}
        strokeWidth="2.6"
        strokeLinejoin="miter"
      />

      {/* Tetesan Air / Hidung 3D */}
      <g>
        <path
          d="M 152.5 137 C 163 137, 173 163, 173 177 C 173 190, 163.8 199, 152.5 199 C 141.2 199, 132 190, 132 177 C 132 163, 142 137, 152.5 137 Z"
          fill={`url(#${dropletBodyId})`}
        />
        <path
          d="M 149 148 C 141 159, 134 170, 134 179 C 134 190, 142 197, 152.5 197 C 160 197, 166 193, 169 187 C 160 183, 152 167, 149 148 Z"
          fill={`url(#${dropletGlossId})`}
        />
        <ellipse
          cx="152.5"
          cy="141"
          rx="7.5"
          ry="3.2"
          fill="#e6fcff"
          opacity="0.92"
        />
      </g>

      {/* Sepasang Mata 3D */}
      <g>
        <g clipPath={`url(#${leftClipId})`}>
          <circle
            cx="118"
            cy="112"
            r="24"
            fill={`url(#${eyeBallId})`}
            stroke={isDarkSurface ? 'none' : '#171717'}
            strokeWidth={isDarkSurface ? 0 : 1.5}
          />
          <circle cx="112" cy="106" r="10.2" fill={`url(#${pupilId})`} />
          <circle cx="109" cy="103" r="2.2" fill="#ffffff" opacity="0.88" />
        </g>

        <g clipPath={`url(#${rightClipId})`}>
          <circle
            cx="187"
            cy="112"
            r="24"
            fill={`url(#${eyeBallId})`}
            stroke={isDarkSurface ? 'none' : '#171717'}
            strokeWidth={isDarkSurface ? 0 : 1.5}
          />
          <circle cx="181" cy="106" r="10.2" fill={`url(#${pupilId})`} />
          <circle cx="178" cy="103" r="2.2" fill="#ffffff" opacity="0.88" />
        </g>
      </g>

      {/* Pola Diamond Piksel */}
      <g transform="translate(211, 224) rotate(45)">
        <rect x="0" y="0" width="9" height="9" fill={diamondContrast} />
        <rect x="22" y="0" width="9" height="9" fill={diamondCyan} />
        <rect x="0" y="22" width="9" height="9" fill={diamondCyan} />
        <rect x="22" y="22" width="9" height="9" fill={diamondContrast} />
        <rect x="11" y="0" width="9" height="9" fill={diamondCyan} />
        <rect x="0" y="11" width="9" height="9" fill={diamondCyan} />
        <rect x="22" y="11" width="9" height="9" fill={diamondContrast} />
        <rect x="11" y="22" width="9" height="9" fill={diamondContrast} />
      </g>

      {/* Huruf W Berlapis */}
      <g>
        <path
          d="M 227 158 L 241 158 L 256 232 L 269 175 L 281 175 L 294 232 L 309 158 L 321 158 L 301 252 L 287 252 L 275 198 L 263 252 L 249 252 Z"
          fill={wShadow2}
          opacity="0.7"
        />
        <line
          x1="222"
          y1="158"
          x2="324"
          y2="158"
          stroke={wLine2}
          strokeWidth="1.5"
        />
        <line
          x1="222"
          y1="165"
          x2="324"
          y2="165"
          stroke={wLine2}
          strokeWidth="1"
        />
      </g>

      <g>
        <path
          d="M 233 156 L 247 156 L 262 230 L 275 173 L 287 173 L 300 230 L 315 156 L 327 156 L 307 250 L 293 250 L 281 196 L 269 250 L 255 250 Z"
          fill={wShadow1}
          opacity="0.82"
        />
      </g>

      <g>
        <path
          d="M 239 152 L 254 152 L 269 227 L 282 169 L 294 169 L 307 227 L 322 152 L 335 152 L 314 247 L 300 247 L 288 192 L 276 247 L 262 247 Z"
          fill={wMainColor}
        />
        <line
          x1="234"
          y1="152"
          x2="338"
          y2="152"
          stroke={wLine1}
          strokeWidth="1.8"
        />
        <line
          x1="234"
          y1="160"
          x2="338"
          y2="160"
          stroke={wLine2}
          strokeWidth="1.2"
        />
      </g>

      {/* Huruf S Kaligrafi Neon */}
      <g filter={`url(#${neonGlowId})`}>
        <path
          d="M 332 136
             C 327 148, 336 164, 349 166
             C 361 168, 368 159, 362 151
             C 356 143, 344 148, 340 160
             C 334 176, 348 189, 357 192
             C 365 195, 366 187, 357 183
             C 347 179, 333 188, 336 202
             C 339 214, 353 219, 359 216
             C 364 213, 359 205, 349 206
             C 338 207, 329 221, 336 232
             C 341 240, 352 243, 355 239
             C 358 235, 349 229, 340 232
             C 332 235, 328 242, 332 246"
          fill="none"
          stroke={sStrokeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );

  if (!showStudio) {
    return logoSvg;
  }

  return (
    <span className="inline-flex items-center gap-2.5 md:gap-3">
      {logoSvg}
      <span
        className={`translate-y-[1.5px] font-display text-[18px] leading-none font-bold tracking-[0.24em] uppercase sm:text-[20px] md:text-[23px] ${studioTextColor} ${
          isDarkSurface ? 'drop-shadow-[0_0_10px_rgba(92,225,230,0.4)]' : ''
        }`}
      >
        STUDIO
      </span>
    </span>
  );
}
