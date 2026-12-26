import { useId } from "react"
import { getArtworkPresetKey, getSongTheme } from "./themes"

/* Precomputed deterministic geometry for chronometer & cymatic artworks */
const CLOCK_TICKS = Array.from({ length: 60 }, (_, i) => {
  const ang = ((i * 6 - 90) * Math.PI) / 180
  const major = i % 5 === 0
  const r1 = major ? 122 : 131
  const r2 = 140
  return {
    i,
    major,
    active: i <= 12,
    x1: +(200 + Math.cos(ang) * r1).toFixed(1),
    y1: +(200 + Math.sin(ang) * r1).toFixed(1),
    x2: +(200 + Math.cos(ang) * r2).toFixed(1),
    y2: +(200 + Math.sin(ang) * r2).toFixed(1),
  }
})

const CYMATIC_RINGS = Array.from({ length: 8 }, (_, i) => ({
  i,
  r: 68 + i * 22,
  op: +(0.34 - i * 0.036).toFixed(3),
  dashed: i % 2 === 1,
}))

function RainCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#1e2849" />
          <stop offset="58%" stopColor="#111730" />
          <stop offset="100%" stopColor="#090d1c" />
        </linearGradient>
        <radialGradient id={`${uid}-mist`} cx="50%" cy="34%" r="54%">
          <stop offset="0%" stopColor="#5d78b8" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#111730" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-l`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#e35d67" /><stop offset="100%" stopColor="#872232" />
        </linearGradient>
        <linearGradient id={`${uid}-m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f2d179" /><stop offset="100%" stopColor="#9e7a2e" />
        </linearGradient>
        <linearGradient id={`${uid}-r`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#5a8ee0" /><stop offset="100%" stopColor="#223f7a" />
        </linearGradient>
        <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a2442" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#070a14" stopOpacity="0.96" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-sky)`} />
      <rect width="400" height="400" fill={`url(#${uid}-mist)`} />
      <rect x="20" y="20" width="360" height="360" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <rect x="0" y="294" width="400" height="106" fill={`url(#${uid}-water)`} />
      <line x1="20" y1="294" x2="380" y2="294" stroke="rgba(180,205,255,0.22)" strokeWidth="0.9" />
      <g fill="none" stroke="rgba(180,210,255,0.26)">
        <ellipse className="anim-ripple-1" cx="200" cy="336" rx="92" ry="12" strokeWidth="0.9" />
        <ellipse className="anim-ripple-2" cx="200" cy="336" rx="92" ry="12" strokeWidth="0.9" />
        <ellipse cx="200" cy="336" rx="34" ry="4.5" strokeWidth="1.1" opacity="0.65" />
        <ellipse cx="98" cy="356" rx="28" ry="3.8" strokeWidth="0.7" opacity="0.45" />
        <ellipse cx="310" cy="322" rx="22" ry="3" strokeWidth="0.7" opacity="0.4" />
      </g>
      <g strokeLinecap="round">
        <g className="anim-rain-a" stroke="rgba(210,228,255,0.28)" strokeWidth="1.1">
          <line x1="66" y1="42" x2="54" y2="112" /><line x1="128" y1="28" x2="120" y2="76" />
          <line x1="286" y1="44" x2="275" y2="108" /><line x1="342" y1="70" x2="331" y2="136" />
          <line x1="94" y1="204" x2="84" y2="262" /><line x1="316" y1="216" x2="305" y2="274" />
        </g>
        <g className="anim-rain-b" stroke="rgba(255,255,255,0.16)" strokeWidth="0.85">
          <line x1="164" y1="36" x2="158" y2="78" /><line x1="238" y1="32" x2="231" y2="74" />
          <line x1="48" y1="154" x2="40" y2="206" /><line x1="358" y1="168" x2="348" y2="226" />
          <line x1="146" y1="240" x2="138" y2="284" /><line x1="262" y1="238" x2="254" y2="282" />
        </g>
      </g>
      <ellipse cx="200" cy="320" rx="92" ry="12" fill="rgba(242,209,121,0.08)" />
      <path d="M200 94 L200 284 Q200 308 180 308 Q166 308 166 294" fill="none" stroke="#dce4f5" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M200 106 C122 108 76 154 72 208 Q112 197 154 208 C158 158 174 114 200 106 Z" fill={`url(#${uid}-l)`} />
      <path d="M200 106 C172 118 156 158 154 208 Q200 195 246 208 C244 158 228 118 200 106 Z" fill={`url(#${uid}-m)`} />
      <path d="M200 106 C226 114 242 158 246 208 Q288 197 328 208 C324 154 278 108 200 106 Z" fill={`url(#${uid}-r)`} />
      <path d="M200 106 C124 108 78 154 72 208" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="1.2" />
      <path d="M200 106 C276 108 322 154 328 208" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
      <path d="M200 106 C174 118 158 158 154 208 M200 106 C226 118 242 158 246 208" fill="none" stroke="rgba(255,255,255,0.26)" strokeWidth="0.9" />
      <circle cx="200" cy="100" r="4.2" fill="#edf2ff" />
      <text x="34" y="46" fontFamily="ui-monospace, monospace" fontSize="9" fill="rgba(255,255,255,0.42)" letterSpacing="3">{indexLabel} · FOLK</text>
      <text x="364" y="46" textAnchor="end" fontSize="10" fill="rgba(255,255,255,0.36)" letterSpacing="3">雨ニモマケズ</text>
    </svg>
  )
}

function MarlboroCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={`${uid}-bg`} cx="46%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#c91c24" />
          <stop offset="65%" stopColor="#750c12" />
          <stop offset="100%" stopColor="#360408" />
        </radialGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#f0cf7b" />
          <stop offset="50%" stopColor="#c9973b" />
          <stop offset="100%" stopColor="#8c631c" />
        </linearGradient>
        <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor="#fcfaf5" />
          <stop offset="100%" stopColor="#ebe5d8" />
        </linearGradient>
        <linearGradient id={`${uid}-smoke`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-bg)`} />
      <g stroke="rgba(255,255,255,0.06)" strokeWidth="1">
        <line x1="0" y1="80" x2="400" y2="80" /><line x1="0" y1="320" x2="400" y2="320" />
        <line x1="80" y1="0" x2="80" y2="400" /><line x1="320" y1="0" x2="320" y2="400" />
      </g>
      <path className="anim-smoke" d="M206 76 C198 54 224 44 214 20 C208 8 196 4 196 0" fill="none" stroke={`url(#${uid}-smoke)`} strokeWidth="7" strokeLinecap="round" />
      <rect x="128" y="80" width="166" height="256" rx="5" fill="#210306" opacity="0.58" />
      <g transform="translate(116,68)">
        <rect width="166" height="256" rx="5" fill={`url(#${uid}-paper)`} />
        <polygon points="0,0 166,0 166,112 83,32 0,112" fill="#ba141b" />
        <line x1="0" y1="74" x2="166" y2="74" stroke="rgba(0,0,0,0.16)" strokeWidth="1.2" />
        <line x1="0" y1="75.2" x2="166" y2="75.2" stroke="rgba(255,255,255,0.35)" strokeWidth="0.8" />
        <polygon points="83,84 91,92 83,100 75,92" fill={`url(#${uid}-gold)`} />
        <text x="83" y="138" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="24" fill="#141416" letterSpacing="0.5">Marlboro</text>
        <text x="83" y="156" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="7.5" fill="#6b665d" letterSpacing="2.6">POSED TO BE · 94 BPM</text>
        <rect x="0" y="172" width="166" height="84" rx="4" fill="#a11016" />
        <rect x="0" y="172" width="166" height="4" fill={`url(#${uid}-gold)`} />
        <rect x="18" y="206" width="130" height="16" rx="2" fill={`url(#${uid}-gold)`} />
        <text x="83" y="217" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="7.5" fontWeight="700" fill="#2a1604" letterSpacing="2.4">EAST COAST ARCHIVE</text>
        <rect x="0.75" y="0.75" width="164.5" height="254.5" rx="4.5" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
      </g>
      <text x="28" y="376" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(255,255,255,0.38)" letterSpacing="2.5">{indexLabel} · BOOM-BAP</text>
      <text x="372" y="376" textAnchor="end" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(240,207,123,0.55)" letterSpacing="2">SIDE A</text>
    </svg>
  )
}

function KintsugiPearCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#f7d72c" />
          <stop offset="55%" stopColor="#e8bc0c" />
          <stop offset="100%" stopColor="#c99304" />
        </linearGradient>
        <radialGradient id={`${uid}-body`} cx="35%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fff49c" />
          <stop offset="38%" stopColor="#e2c928" />
          <stop offset="76%" stopColor="#b0910b" />
          <stop offset="100%" stopColor="#6e5606" />
        </radialGradient>
        <linearGradient id={`${uid}-kin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fffbe0" />
          <stop offset="45%" stopColor="#f5c94c" />
          <stop offset="100%" stopColor="#fff8cc" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-bg)`} />
      <polygon points="0,0 165,0 0,210" fill="rgba(105,68,0,0.16)" />
      <polygon points="400,155 400,400 185,400" fill="rgba(95,58,0,0.18)" />
      <line x1="0" y1="312" x2="400" y2="312" stroke="rgba(92,58,0,0.22)" strokeWidth="1" />
      <rect x="0" y="312" width="400" height="88" fill="rgba(110,72,0,0.08)" />
      <ellipse cx="216" cy="316" rx="74" ry="13" fill="rgba(78,48,0,0.34)" />
      <ellipse cx="204" cy="315" rx="46" ry="8" fill="rgba(54,32,0,0.28)" />
      <path d="M198 112 Q204 78 224 68" fill="none" stroke="#4f3b0c" strokeWidth="4.5" strokeLinecap="round" />
      <path className="anim-leaf" d="M206 90 C224 72 252 72 260 88 C242 98 222 100 206 90 Z" fill="#6b5412" opacity="0.88" />
      <path d="M198 108 C224 110 242 158 258 202 C278 254 252 316 198 317 C144 316 118 254 138 202 C154 158 172 110 198 108 Z" fill={`url(#${uid}-body)`} />
      <path d="M150 206 C140 244 150 284 176 302" fill="none" stroke="rgba(255,252,215,0.45)" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="174" cy="198" rx="11" ry="34" transform="rotate(-14 174 198)" fill="rgba(255,255,230,0.28)" />
      <path d="M144 248 L166 240 L182 254 L204 244 L224 260 L254 249" fill="none" stroke="rgba(70,44,0,0.45)" strokeWidth="3.6" strokeLinejoin="round" />
      <path className="anim-kintsugi" d="M144 248 L166 240 L182 254 L204 244 L224 260 L254 249" fill="none" stroke={`url(#${uid}-kin)`} strokeWidth="2" strokeLinejoin="round" />
      <path d="M182 254 L190 278 L184 302" fill="none" stroke={`url(#${uid}-kin)`} strokeWidth="1.3" strokeLinejoin="round" opacity="0.88" />
      <circle className="anim-kintsugi-spark" cx="204" cy="244" r="2.8" fill="#fffbe6" />
      <text x="28" y="40" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(68,44,0,0.62)" letterSpacing="2.8">{indexLabel} · KINTSUGI R&amp;B</text>
      <text x="372" y="376" textAnchor="end" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(68,44,0,0.58)" letterSpacing="2">78 BPM · A MAJ</text>
    </svg>
  )
}

/* 《西西弗斯是幸福的》 — Monumental Chiaroscuro Relief:
   Exhausted, muscular Sisyphus straining beneath a colossal towering craggy boulder (1:3 scale contrast) */
function SisyphusSlopeCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#1b2236" />
          <stop offset="52%" stopColor="#101422" />
          <stop offset="100%" stopColor="#070910" />
        </linearGradient>
        <radialGradient id={`${uid}-sun`} cx="62%" cy="18%" r="60%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.54" />
          <stop offset="34%" stopColor="#d99038" stopOpacity="0.24" />
          <stop offset="72%" stopColor="#4f3320" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#101422" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-stone`} cx="32%" cy="22%" r="76%">
          <stop offset="0%" stopColor="#cfa96e" />
          <stop offset="22%" stopColor="#655a52" />
          <stop offset="58%" stopColor="#27272e" />
          <stop offset="100%" stopColor="#0f1015" />
        </radialGradient>
        <linearGradient id={`${uid}-slope`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#1d212f" />
          <stop offset="45%" stopColor="#11131c" />
          <stop offset="100%" stopColor="#06070b" />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#c98a3a" stopOpacity="0.22" />
          <stop offset="58%" stopColor="#f5cb75" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#fff7d6" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={`${uid}-muscle`} x1="0.8" y1="0" x2="0.1" y2="1">
          <stop offset="0%" stopColor="#4a403a" />
          <stop offset="28%" stopColor="#232229" />
          <stop offset="100%" stopColor="#0c0d13" />
        </linearGradient>
      </defs>

      <rect width="400" height="400" fill={`url(#${uid}-sky)`} />
      <rect className="anim-sector-breath" width="400" height="400" fill={`url(#${uid}-sun)`} />

      {/* Architectural inset gallery frame */}
      <rect x="20" y="20" width="360" height="360" fill="none" stroke="rgba(245,203,117,0.12)" strokeWidth="1" />

      {/* Distant summit light halo & faint geometric ascent arcs */}
      <g fill="none" stroke="rgba(253,230,138,0.14)">
        <circle cx="242" cy="72" r="64" strokeWidth="0.8" />
        <circle cx="242" cy="72" r="108" strokeWidth="0.7" strokeDasharray="3 7" opacity="0.6" />
      </g>
      <circle cx="242" cy="72" r="18" fill="#fef3c7" opacity="0.72" />

      {/* Distant misty alpine ridge */}
      <polygon points="0,294 84,228 164,264 252,196 400,250 400,400 0,400" fill="#0c0f1a" opacity="0.72" />

      {/* Steep Monumental Mountain Slope: (0, 368.3) -> (400, 155.6), exact -28 deg through (166, 280) */}
      <polygon points="0,368.3 400,155.6 400,400 0,400" fill={`url(#${uid}-slope)`} />
      <g stroke="rgba(245,203,117,0.085)" strokeWidth="1">
        <line x1="0" y1="394" x2="400" y2="181.3" />
        <line x1="56" y1="400" x2="400" y2="217" />
        <line x1="154" y1="400" x2="400" y2="269" />
      </g>
      <line x1="0" y1="368.3" x2="400" y2="155.6" stroke={`url(#${uid}-rim)`} strokeWidth="1.6" />

      {/* Falling pebbles & warm dust kicked back from his straining heel */}
      <g fill="#fde68a">
        <circle className="anim-firefly-a" cx="62" cy="326" r="1.8" opacity="0.75" />
        <circle className="anim-firefly-b" cx="84" cy="316" r="1.4" opacity="0.6" />
        <circle className="anim-firefly-a" cx="152" cy="282" r="1.9" opacity="0.7" />
      </g>

      {/* HERO SCENE aligned flush on slope y=0 at (166, 280), rotated -28 deg */}
      <g transform="translate(166, 280) rotate(-28)">
        {/* Crushing ground shadow beneath colossal boulder and man */}
        <ellipse cx="102" cy="2" rx="84" ry="8" fill="#030407" opacity="0.88" />
        <ellipse cx="-66" cy="2" rx="46" ry="5" fill="#030407" opacity="0.65" />

        {/* COLOSSAL MONOLITH BOULDER (r = 114, towering 3x taller than Sisyphus!) */}
        <g>
          {/* Rugged organic craggy boulder silhouette */}
          <path
            d="M104 0
               C46 0 -6 -38 -11 -96
               C-16 -142 12 -192 54 -215
               C88 -232 132 -231 168 -208
               C204 -184 222 -140 218 -96
               C214 -44 166 0 104 0 Z"
            fill={`url(#${uid}-stone)`}
          />
          {/* Deep architectural rock fracture planes & chiselled facets */}
          <path
            d="M2 -136 L44 -168 L104 -154 L148 -196 L186 -166 L152 -118 L86 -112 L30 -84 L-8 -94 Z"
            fill="rgba(255,235,195,0.08)"
          />
          <path
            d="M-8 -94 L30 -84 L58 -36 L104 -2 L48 -4 L4 -44 Z"
            fill="rgba(0,0,0,0.34)"
          />
          <path
            d="M86 -112 L152 -118 L194 -74 L162 -16 L104 -2 L58 -36 Z"
            fill="rgba(0,0,0,0.22)"
          />
          <path
            d="M44 -168 L62 -128 L30 -84 M104 -154 L86 -112 L58 -36"
            fill="none"
            stroke="rgba(255,228,176,0.12)"
            strokeWidth="1.1"
          />
          {/* Crisp golden summit rim-light along the upper-left cliff of the boulder */}
          <path
            d="M-9 -108 C-6 -156 22 -198 62 -217 C94 -231 132 -229 164 -210"
            fill="none"
            stroke="#fef08a"
            strokeWidth="1.9"
            strokeLinecap="round"
            opacity="0.78"
          />
        </g>

        {/* ANATOMICALLY SCULPTED, EXHAUSTED MUSCULAR MAN PUSHING WITH ALL HIS MIGHT */}
        <g>
          {/* 1. Far arm (braced higher up on the craggy rock face) */}
          <path
            d="M-29 -64 L-12 -67 L2 -68 C5 -68 7 -65 6 -62 L-10 -60 L-26 -56 Z"
            fill="#12131a"
          />

          {/* 2. Far/Back Leg — stretched taut behind, bulging calf, heel lifted & toes digging desperately into slope */}
          <path
            d="M-66 -39
               C-76 -33 -86 -25 -95 -17
               C-102 -11 -108 -6 -115 -1
               L-117 0 L-103 0
               C-101 -3 -98 -6 -93 -9
               C-86 -12 -80 -16 -74 -22
               C-68 -26 -62 -30 -57 -34 Z"
            fill="#11121a"
          />

          {/* 3. Muscular Torso, Broad Hunched Back, Thick Traps & Narrowed Waist */}
          <path
            d="M-69 -37
               C-66 -46 -58 -56 -47 -64
               C-38 -70 -28 -72 -21 -68
               C-17 -65 -16 -59 -20 -54
               C-26 -47 -37 -41 -48 -36
               C-56 -33 -64 -32 -69 -37 Z"
            fill={`url(#${uid}-muscle)`}
          />

          {/* 4. Bowed, Exhausted Head hung heavy between straining hunched shoulders (distinct brow/nose/jaw) */}
          <path
            d="M-23 -67
               C-18 -72 -11 -71 -8 -65
               C-6 -61 -7 -56 -11 -53
               L-14 -51 L-17 -53
               C-22 -55 -25 -61 -23 -67 Z"
            fill={`url(#${uid}-muscle)`}
          />

          {/* 5. Powerful Front Driving Leg — heavy glute, thick strained quad, deeply bent knee, firmly planted foot */}
          <path
            d="M-67 -38
               C-56 -42 -43 -39 -36 -31
               C-32 -26 -33 -19 -36 -12
               C-38 -7 -40 -3 -41 0
               L-28 0 C-28 -3 -32 -4 -34 -5
               C-32 -12 -28 -20 -29 -28
               C-30 -36 -38 -44 -50 -46
               C-58 -47 -65 -44 -67 -38 Z"
            fill={`url(#${uid}-muscle)`}
          />
          {/* Sculpted front calf & quad fullness */}
          <path
            d="M-64 -37 C-54 -41 -42 -36 -36 -27 C-34 -23 -36 -15 -42 -2 L-49 0 C-46 -11 -44 -19 -46 -25 C-54 -27 -62 -30 -64 -37 Z"
            fill={`url(#${uid}-muscle)`}
          />

          {/* 6. Near Muscular Arm — rounded deltoid cap, flexed bicep/tricep, taut forearm & palm jammed flat on rock */}
          <path
            d="M-36 -65
               C-30 -69 -22 -67 -18 -62
               C-12 -59 -4 -57 4 -55
               C7 -55 9 -52 8 -48
               C6 -45 3 -45 0 -46
               C-8 -49 -16 -51 -24 -54
               C-32 -56 -39 -60 -36 -65 Z"
            fill={`url(#${uid}-muscle)`}
          />

          {/* 7. Subtle Sculptural Bronze Highlights defining Exhausted Muscle Tension (Traps, Deltoid, Forearm, Quad, Calf) */}
          <path
            d="M-112 -2 C-102 -10 -90 -20 -78 -30 C-68 -39 -59 -52 -47 -62 C-38 -69 -29 -71 -22 -68 C-16 -72 -10 -70 -8 -64"
            fill="none"
            stroke="#f7d386"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.9"
          />
          {/* Strained deltoid & forearm highlight */}
          <path
            d="M-34 -64 C-26 -66 -18 -61 -12 -58 L4 -54"
            fill="none"
            stroke="#f3c56d"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.72"
          />
          {/* Strained front quad & knee highlight */}
          <path
            d="M-56 -41 C-45 -41 -36 -34 -33 -25"
            fill="none"
            stroke="#e8b862"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.58"
          />
          {/* Strained back calf contour */}
          <path
            d="M-94 -16 C-87 -19 -82 -22 -76 -27"
            fill="none"
            stroke="#e8b862"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.5"
          />
          {/* Subtle sweat / heat-haze ember rising off hunched shoulders */}
          <path
            className="anim-smoke"
            d="M-36 -74 C-40 -82 -30 -88 -34 -96"
            fill="none"
            stroke="rgba(253,230,138,0.28)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      </g>

      {/* Unified Archival Micro-Typography */}
      <text x="32" y="44" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(253,230,138,0.56)" letterSpacing="2.8">{indexLabel} · CAMUS</text>
      <text x="366" y="372" textAnchor="end" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(253,230,138,0.45)" letterSpacing="2.4">SISYPHE HEUREUX</text>
    </svg>
  )
}

function BauhausSisyphusCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={`${uid}-stone`} cx="34%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#60636b" />
          <stop offset="45%" stopColor="#25272c" />
          <stop offset="100%" stopColor="#0c0d10" />
        </radialGradient>
      </defs>
      <rect width="400" height="400" fill="#f3eee3" />
      <rect x="0" y="0" width="166" height="196" fill="#d93840" />
      <rect x="314" y="136" width="86" height="68" fill="#254270" />
      <rect x="314" y="324" width="86" height="76" fill="#f0c146" />
      <rect x="0" y="302" width="68" height="98" fill="#e8e2d4" />
      <g fill="#141416">
        <rect x="162" y="0" width="11" height="400" />
        <rect x="228" y="0" width="9" height="400" />
        <rect x="310" y="0" width="11" height="400" />
        <rect x="0" y="96" width="166" height="9" />
        <rect x="0" y="192" width="400" height="11" />
        <rect x="166" y="130" width="234" height="9" />
        <rect x="0" y="294" width="320" height="11" />
        <rect x="232" y="320" width="168" height="9" />
      </g>
      <line x1="42" y1="358" x2="358" y2="42" stroke="#141416" strokeWidth="1.4" strokeDasharray="4 5" opacity="0.52" />
      <circle cx="88" cy="312" r="3.5" fill="#141416" opacity="0.4" />
      <circle cx="332" cy="68" r="4" fill="none" stroke="#d93840" strokeWidth="1.5" />
      <ellipse className="anim-sisy-shadow" cx="268" cy="176" rx="28" ry="8" fill="rgba(15,15,20,0.18)" />
      <g className="anim-sisy-roll">
        <circle cx="256" cy="144" r="34" fill={`url(#${uid}-stone)`} />
        <circle cx="245" cy="132" r="8" fill="rgba(255,255,255,0.22)" />
        <circle cx="256" cy="144" r="34" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
      </g>
      <text x="16" y="382" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="#141416" opacity="0.58" letterSpacing="2.2">{indexLabel} · CAMUS</text>
    </svg>
  )
}

/* 《裂痕之舞》 — Fractured Obsidian Porcelain × Dancing Luminous Light Ribbons:
   "There is a crack in everything, that's how the light gets in" — levitating shards & glowing teal-gold fissures */
function CrackDanceCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="50%" r="72%">
          <stop offset="0%" stopColor="#123d47" />
          <stop offset="56%" stopColor="#081c24" />
          <stop offset="100%" stopColor="#03090d" />
        </radialGradient>
        <radialGradient id={`${uid}-core`} cx="50%" cy="50%" r="48%">
          <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.92" />
          <stop offset="28%" stopColor="#5eead4" stopOpacity="0.58" />
          <stop offset="65%" stopColor="#0d9488" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#081c24" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-shardL`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3c45" />
          <stop offset="58%" stopColor="#0e2028" />
          <stop offset="100%" stopColor="#060f14" />
        </linearGradient>
        <linearGradient id={`${uid}-shardR`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#234852" />
          <stop offset="52%" stopColor="#10252e" />
          <stop offset="100%" stopColor="#060e13" />
        </linearGradient>
        <linearGradient id={`${uid}-vein`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="48%" stopColor="#5eead4" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id={`${uid}-ribbon`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0%" stopColor="#5eead4" stopOpacity="0.06" />
          <stop offset="45%" stopColor="#fef08a" stopOpacity="0.72" />
          <stop offset="72%" stopColor="#5eead4" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#99f6e4" stopOpacity="0.04" />
        </linearGradient>
      </defs>

      <rect width="400" height="400" fill={`url(#${uid}-bg)`} />
      {/* Volumetric light spilling from the fractured center */}
      <rect className="anim-sector-breath" width="400" height="400" fill={`url(#${uid}-core)`} />
      {/* Subtle architectural gallery inset frame & orbital guide */}
      <rect x="20" y="20" width="360" height="360" fill="none" stroke="rgba(94,234,212,0.12)" strokeWidth="1" />
      <circle cx="200" cy="200" r="146" fill="none" stroke="rgba(153,246,228,0.1)" strokeWidth="0.8" strokeDasharray="3 7" />

      {/* Subtle light rays escaping out of the main fissure */}
      <g opacity="0.22">
        <polygon points="196,196 42,64 106,36" fill="#5eead4" />
        <polygon points="204,204 362,324 302,368" fill="#fde68a" />
        <polygon points="204,196 370,124 380,178" fill="#99f6e4" />
      </g>

      {/* FRACTURED SCULPTURAL OBSIDIAN-PORCELAIN DISC (Split cleanly into 3 drifting halves) */}
      {/* Upper-Left Fractured Vessel Half */}
      <g>
        <path
          d="M196 82 A118 118 0 0 0 88 232 L134 214 L160 184 L182 192 L192 146 L176 118 Z"
          fill={`url(#${uid}-shardL)`}
          stroke="rgba(153,246,228,0.22)"
          strokeWidth="1"
        />
        {/* Glowing gold-jade inner fracture edge */}
        <polyline
          points="196,82 176,118 192,146 182,192 160,184 134,214 88,232"
          fill="none"
          stroke={`url(#${uid}-vein)`}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </g>

      {/* Right Fractured Vessel Half (drifted slightly outward so light breathes through) */}
      <g>
        <path
          d="M214 86 L194 122 L210 150 L200 198 L234 218 L244 264 L214 316 A118 118 0 0 0 214 86 Z"
          fill={`url(#${uid}-shardR)`}
          stroke="rgba(253,230,138,0.24)"
          strokeWidth="1"
        />
        <polyline
          points="214,86 194,122 210,150 200,198 234,218 244,264 214,316"
          fill="none"
          stroke={`url(#${uid}-vein)`}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </g>

      {/* Lower-Left Fractured Vessel Base */}
      <g>
        <path
          d="M96 248 L142 230 L168 202 L192 214 L220 232 L228 272 L198 318 A118 118 0 0 1 96 248 Z"
          fill={`url(#${uid}-shardL)`}
          stroke="rgba(94,234,212,0.18)"
          strokeWidth="1"
        />
        <polyline
          points="96,248 142,230 168,202 192,214 220,232 228,272 198,318"
          fill="none"
          stroke={`url(#${uid}-vein)`}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </g>

      {/* Ethereal Dancing Calligraphic Light Ribbons weaving gracefully through the cracks ("之舞") */}
      <g className="anim-silk-a" fill="none" strokeLinecap="round">
        <path
          d="M54 294 C118 278 150 218 198 198 C252 174 282 118 354 106"
          stroke={`url(#${uid}-ribbon)`}
          strokeWidth="4.5"
        />
        <path
          d="M62 288 C126 268 158 210 202 194 C252 172 288 122 346 114"
          stroke="#fef9c3"
          strokeWidth="1.1"
          opacity="0.72"
        />
      </g>
      <g className="anim-silk-b" fill="none" strokeLinecap="round">
        <path
          className="anim-kintsugi"
          d="M114 96 C158 142 184 188 202 204 C228 228 266 266 322 298"
          stroke={`url(#${uid}-vein)`}
          strokeWidth="1.8"
          opacity="0.82"
        />
      </g>

      {/* Levitating Porcelain Shards dancing in weightless choreography */}
      <g className="anim-firefly-a">
        <polygon points="104,114 124,102 118,128" fill="#163038" stroke="#99f6e4" strokeWidth="1" />
        <polygon points="306,252 326,244 316,272" fill="#132a32" stroke="#fde68a" strokeWidth="1" />
      </g>
      <g className="anim-firefly-b">
        <polygon points="286,86 306,78 298,104" fill="#1a3842" stroke="#fef08a" strokeWidth="1" />
        <polygon points="74,294 94,284 86,310" fill="#12272f" stroke="#5eead4" strokeWidth="0.9" />
      </g>

      {/* Luminous intersection core spark */}
      <circle className="anim-kintsugi-spark" cx="198" cy="198" r="5" fill="#fffbeb" />
      <circle cx="198" cy="198" r="14" fill="none" stroke="rgba(254,243,199,0.55)" strokeWidth="0.9" />

      {/* Unified Archival Micro-Typography */}
      <text x="32" y="44" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(153,246,228,0.56)" letterSpacing="2.8">{indexLabel} · WORLD MUSIC</text>
      <text x="366" y="372" textAnchor="end" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(253,230,138,0.48)" letterSpacing="2.4">DANCE OF CRACKS</text>
    </svg>
  )
}

function NordicPrismCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#17616d" />
          <stop offset="56%" stopColor="#0b313e" />
          <stop offset="100%" stopColor="#05131a" />
        </linearGradient>
        <radialGradient id={`${uid}-aurora`} cx="72%" cy="22%" r="55%">
          <stop offset="0%" stopColor="#7cecf5" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#0b313e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-lit`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7ee3ed" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#195c69" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id={`${uid}-shd`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d3542" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#051720" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-sky)`} />
      <rect width="400" height="400" fill={`url(#${uid}-aurora)`} />
      <g fill="none" stroke="rgba(186,248,255,0.28)">
        <circle className="anim-echo-1" cx="294" cy="96" r="56" strokeWidth="0.9" />
        <circle className="anim-echo-2" cx="294" cy="96" r="96" strokeWidth="0.8" strokeDasharray="3 5" />
        <circle className="anim-echo-3" cx="294" cy="96" r="136" strokeWidth="0.7" />
        <circle cx="294" cy="96" r="34" strokeWidth="0.8" opacity="0.45" />
      </g>
      <circle cx="294" cy="96" r="20" fill="#e6fcff" opacity="0.9" />
      <polygon points="48,274 118,162 118,274" fill={`url(#${uid}-lit)`} />
      <polygon points="118,162 188,274 118,274" fill={`url(#${uid}-shd)`} />
      <polygon points="112,274 206,104 206,274" fill={`url(#${uid}-lit)`} />
      <polygon points="206,104 300,274 206,274" fill={`url(#${uid}-shd)`} />
      <polygon points="236,274 302,172 302,274" fill={`url(#${uid}-lit)`} />
      <polygon points="302,172 368,274 302,274" fill={`url(#${uid}-shd)`} />
      <g fill="none" stroke="rgba(210,252,255,0.48)" strokeWidth="1.1">
        <polyline points="48,274 118,162 188,274" />
        <polyline points="112,274 206,104 300,274" />
        <polyline points="236,274 302,172 368,274" />
      </g>
      <rect x="0" y="274" width="400" height="126" fill="rgba(4,16,24,0.72)" />
      <polygon points="112,274 206,368 300,274" fill="rgba(126,227,237,0.12)" />
      <polygon points="48,274 118,334 188,274" fill="rgba(126,227,237,0.08)" />
      <g stroke="rgba(180,245,252,0.22)" strokeWidth="0.9">
        <line x1="20" y1="274" x2="380" y2="274" strokeOpacity="0.5" />
        <line x1="76" y1="294" x2="324" y2="294" strokeOpacity="0.32" />
        <line x1="108" y1="312" x2="292" y2="312" strokeOpacity="0.24" />
        <line x1="138" y1="330" x2="262" y2="330" strokeOpacity="0.18" />
        <line x1="168" y1="348" x2="232" y2="348" strokeOpacity="0.14" />
      </g>
      <text x="28" y="40" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(200,248,255,0.52)" letterSpacing="2.8">{indexLabel} · PRISM ECHO</text>
    </svg>
  )
}

function ChronometerCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="50%" r="68%">
          <stop offset="0%" stopColor="#1b2d70" />
          <stop offset="65%" stopColor="#0d1538" />
          <stop offset="100%" stopColor="#060919" />
        </radialGradient>
        <linearGradient id={`${uid}-sector`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-bg)`} />
      <g stroke="rgba(147,197,253,0.1)" strokeWidth="0.8">
        <line x1="200" y1="24" x2="200" y2="376" />
        <line x1="24" y1="200" x2="376" y2="200" />
      </g>
      <circle cx="200" cy="200" r="154" fill="none" stroke="rgba(186,214,255,0.16)" strokeWidth="1" />
      <circle cx="200" cy="200" r="146" fill="rgba(6,10,28,0.45)" stroke="rgba(186,214,255,0.28)" strokeWidth="1.2" />
      <path className="anim-sector-breath" d="M200 200 L200 60 A140 140 0 0 1 333.1 156.7 Z" fill={`url(#${uid}-sector)`} />
      {CLOCK_TICKS.map((tk) => (
        <line
          key={tk.i}
          x1={tk.x1} y1={tk.y1} x2={tk.x2} y2={tk.y2}
          stroke={tk.active ? "#93c5fd" : "rgba(186,214,255,0.34)"}
          strokeWidth={tk.major ? (tk.active ? 2.4 : 1.8) : 0.9}
          strokeLinecap="round"
        />
      ))}
      <circle cx="200" cy="200" r="88" fill="none" stroke="rgba(186,214,255,0.14)" strokeWidth="0.8" strokeDasharray="2 4" />
      <text x="200" y="106" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="11" fill="rgba(219,234,254,0.72)" letterSpacing="2">00</text>
      <text x="200" y="302" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="9" fill="rgba(147,197,253,0.48)" letterSpacing="2.6">2B LIGHT-YEARS</text>
      <line x1="200" y1="200" x2="200" y2="126" stroke="#f8fafc" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="200" y1="200" x2="306" y2="165" stroke="#bfdbfe" strokeWidth="3" strokeLinecap="round" />
      <g className="anim-clock-sec">
        <line x1="200" y1="200" x2="122" y2="112" stroke="#f43f5e" strokeWidth="1" opacity="0.18" />
        <line x1="200" y1="200" x2="132" y2="104" stroke="#f43f5e" strokeWidth="1.2" opacity="0.34" />
        <line x1="216" y1="222" x2="144" y2="96" stroke="#fb4164" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <circle cx="200" cy="200" r="6" fill="#0d1538" stroke="#ffffff" strokeWidth="2.2" />
      <circle cx="200" cy="200" r="2" fill="#fb4164" />
      <text x="28" y="38" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(186,214,255,0.48)" letterSpacing="2.8">{indexLabel} · 00:12</text>
    </svg>
  )
}

function CymaticRubyCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="46%" r="68%">
          <stop offset="0%" stopColor="#871426" />
          <stop offset="56%" stopColor="#3b0610" />
          <stop offset="100%" stopColor="#140206" />
        </radialGradient>
        <linearGradient id={`${uid}-f1`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff8da0" /><stop offset="100%" stopColor="#c91834" />
        </linearGradient>
        <linearGradient id={`${uid}-f2`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e83550" /><stop offset="100%" stopColor="#6e091b" />
        </linearGradient>
        <linearGradient id={`${uid}-f3`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffbec8" stopOpacity="0.72" /><stop offset="100%" stopColor="#a61229" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-bg)`} />
      <g className="anim-cymatic">
        {CYMATIC_RINGS.map((rg) => (
          <circle
            key={rg.i}
            cx="200" cy="202" r={rg.r}
            fill="none"
            stroke={`rgba(255,168,184,${rg.op})`}
            strokeWidth={rg.dashed ? 0.7 : 1.1}
            strokeDasharray={rg.dashed ? "3 6" : undefined}
          />
        ))}
      </g>
      <line x1="60" y1="340" x2="340" y2="60" stroke="rgba(255,205,214,0.16)" strokeWidth="1" />
      <line x1="60" y1="60" x2="340" y2="340" stroke="rgba(255,205,214,0.08)" strokeWidth="1" />
      <g className="anim-ruby-pulse">
        <g transform="translate(0, 6)">
          <polygon points="200,316 96,192 128,108 200,136 272,108 304,192" fill="#e11d48" opacity="0.24" />
          <polygon points="200,308 106,192 200,204" fill={`url(#${uid}-f2)`} />
          <polygon points="200,308 294,192 200,204" fill="#880d22" />
          <polygon points="106,192 134,114 200,142 200,204" fill={`url(#${uid}-f1)`} />
          <polygon points="294,192 266,114 200,142 200,204" fill="#ba1530" />
          <polygon points="134,114 172,104 200,142" fill={`url(#${uid}-f3)`} />
          <polygon points="266,114 228,104 200,142" fill="rgba(255,155,172,0.52)" />
          <g fill="none" stroke="rgba(255,220,226,0.55)" strokeWidth="1">
            <polyline points="200,308 106,192 134,114 172,104 200,142 228,104 266,114 294,192 200,308" />
            <line x1="200" y1="142" x2="200" y2="308" />
            <line x1="106" y1="192" x2="294" y2="192" strokeOpacity="0.4" />
          </g>
          <circle cx="200" cy="204" r="4" fill="#fff1f2" />
        </g>
      </g>
      <text x="28" y="38" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(255,190,202,0.52)" letterSpacing="2.8">{indexLabel} · SYMPHONY</text>
      <text x="372" y="376" textAnchor="end" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(255,190,202,0.45)" letterSpacing="2">DUSK PULSE</text>
    </svg>
  )
}

function GuzhengSilkCover({ uid, indexLabel, sealChars = ["葬", "花"] }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#4e1966" />
          <stop offset="55%" stopColor="#270b38" />
          <stop offset="100%" stopColor="#100419" />
        </linearGradient>
        <radialGradient id={`${uid}-moon`} cx="68%" cy="28%" r="36%">
          <stop offset="0%" stopColor="#fae8ff" stopOpacity="0.88" />
          <stop offset="35%" stopColor="#d8b4fe" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#270b38" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-s1`} x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#f0abfc" stopOpacity="0.06" />
          <stop offset="48%" stopColor="#e879f9" stopOpacity="0.44" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id={`${uid}-s2`} x1="0" y1="0.3" x2="1" y2="0.7">
          <stop offset="0%" stopColor="#c084fc" stopOpacity="0.1" />
          <stop offset="52%" stopColor="#f5d0fe" stopOpacity="0.36" />
          <stop offset="100%" stopColor="#7e22ce" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-bg)`} />
      <rect width="400" height="400" fill={`url(#${uid}-moon)`} />
      <circle cx="272" cy="112" r="34" fill="#fdf4ff" opacity="0.82" />
      <path className="anim-silk-a" d="M-40 218 C75 154 175 268 270 202 C330 160 375 186 440 168 L440 248 C345 276 260 226 172 280 C95 326 30 278 -40 292 Z" fill={`url(#${uid}-s1)`} />
      <path className="anim-silk-b" d="M-40 272 C88 214 190 318 296 254 C350 222 385 242 440 228 L440 318 C332 344 246 286 146 336 C74 372 22 332 -40 344 Z" fill={`url(#${uid}-s2)`} />
      <path d="M-10 158 C95 198 198 112 308 158 C355 178 390 156 415 142" fill="none" stroke="rgba(245,208,254,0.34)" strokeWidth="1.4" />
      <g stroke="rgba(250,232,255,0.34)" strokeWidth="0.9">
        <line x1="0" y1="336" x2="336" y2="0" />
        <line x1="0" y1="358" x2="358" y2="0" />
        <line x1="0" y1="380" x2="380" y2="0" />
        <line x1="20" y1="382" x2="382" y2="20" />
        <line x1="42" y1="382" x2="382" y2="42" />
      </g>
      <g fill="none" stroke="#fae8ff">
        <circle className="anim-guzheng-1" cx="176" cy="204" r="20" strokeWidth="1" />
        <circle cx="176" cy="204" r="11" strokeWidth="0.7" opacity="0.35" />
        <circle cx="176" cy="204" r="3" fill="#fdf4ff" />
        <circle className="anim-guzheng-2" cx="242" cy="160" r="16" strokeWidth="0.9" />
        <circle cx="242" cy="160" r="2.5" fill="#fdf4ff" />
      </g>
      <text x="28" y="38" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(245,208,254,0.52)" letterSpacing="2.8">{indexLabel} · PENTATONIC</text>
      <rect x="348" y="338" width="24" height="36" rx="2" fill="none" stroke="rgba(245,208,254,0.35)" strokeWidth="1" />
      <text x="360" y="354" textAnchor="middle" fontSize="10" fill="rgba(245,208,254,0.62)">{sealChars[0]}</text>
      <text x="360" y="368" textAnchor="middle" fontSize="10" fill="rgba(245,208,254,0.62)">{sealChars[1]}</text>
    </svg>
  )
}

function EclipseCircleCover({ uid, indexLabel, primary = "#3b429f", secondary = "#0c0f24", accent = "#a5b4fc", tag = "TIME CIRCLE" }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="46%" r="70%">
          <stop offset="0%" stopColor={primary} stopOpacity="0.88" />
          <stop offset="62%" stopColor={secondary} />
          <stop offset="100%" stopColor="#05060e" />
        </radialGradient>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="68%" stopColor={accent} stopOpacity="0.55" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-bg)`} />
      <rect x="20" y="20" width="360" height="360" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <circle cx="200" cy="200" r="134" fill={`url(#${uid}-halo)`} opacity="0.5" />
      <g className="anim-cymatic" fill="none" stroke={accent}>
        <circle cx="200" cy="200" r="136" strokeWidth="0.7" opacity="0.22" strokeDasharray="3 6" />
        <circle cx="200" cy="200" r="106" strokeWidth="0.9" opacity="0.34" />
        <circle cx="200" cy="200" r="78" strokeWidth="1.1" opacity="0.55" />
      </g>
      <circle cx="200" cy="200" r="64" fill="#070812" stroke={accent} strokeWidth="1.4" strokeOpacity="0.7" />
      <g className="anim-orbit">
        <circle cx="200" cy="94" r="4.5" fill="#ffffff" />
        <circle cx="200" cy="306" r="2.5" fill={accent} opacity="0.75" />
      </g>
      <line x1="64" y1="200" x2="336" y2="200" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
      <text x="32" y="44" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(255,255,255,0.48)" letterSpacing="2.8">{indexLabel} · {tag}</text>
    </svg>
  )
}

function LighthouseCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#162d50" />
          <stop offset="68%" stopColor="#0a162b" />
          <stop offset="100%" stopColor="#050b16" />
        </linearGradient>
        <linearGradient id={`${uid}-beam`} x1="0" y1="0.5" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-beamL`} x1="1" y1="0.5" x2="0" y2="0.5">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-sky)`} />
      <g className="anim-beacon">
        <polygon points="200,136 400,72 400,192" fill={`url(#${uid}-beam)`} />
        <polygon points="200,136 0,92 0,178" fill={`url(#${uid}-beamL)`} />
      </g>
      <rect x="0" y="302" width="400" height="98" fill="#060e1c" />
      <line x1="0" y1="302" x2="400" y2="302" stroke="rgba(186,214,255,0.22)" strokeWidth="1" />
      <polygon points="168,302 232,302 218,154 182,154" fill="#ebe7de" />
      <polygon points="175,244 225,244 222,216 178,216" fill="#c9363d" />
      <polygon points="180,186 220,186 218,166 182,166" fill="#c9363d" />
      <rect x="184" y="126" width="32" height="28" rx="2" fill="#fef08a" opacity="0.92" />
      <polygon points="178,126 222,126 200,104" fill="#c9363d" />
      <circle cx="200" cy="140" r="10" fill="#ffffff" opacity="0.9" />
      <g stroke="rgba(254,240,138,0.2)" strokeWidth="1">
        <line x1="140" y1="322" x2="260" y2="322" />
        <line x1="162" y1="340" x2="238" y2="340" />
        <line x1="178" y1="358" x2="222" y2="358" />
      </g>
      <text x="28" y="38" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(254,240,138,0.55)" letterSpacing="2.8">{indexLabel} · BEACON</text>
    </svg>
  )
}

function WarBoltCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="42%" r="72%">
          <stop offset="0%" stopColor="#7a1210" />
          <stop offset="62%" stopColor="#2e0606" />
          <stop offset="100%" stopColor="#0f0202" />
        </radialGradient>
        <linearGradient id={`${uid}-bolt`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#fff7ed" />
          <stop offset="45%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#dc2626" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-bg)`} />
      <circle cx="200" cy="200" r="130" fill="none" stroke="rgba(251,146,60,0.22)" strokeWidth="1" />
      <circle cx="200" cy="200" r="102" fill="none" stroke="rgba(251,146,60,0.14)" strokeWidth="1" strokeDasharray="6 6" />
      <g className="anim-bolt">
        <polygon points="222,42 132,208 196,208 166,358 274,174 208,174" fill={`url(#${uid}-bolt)`} opacity="0.92" />
        <polyline points="222,42 132,208 196,208 166,358" fill="none" stroke="#ffffff" strokeWidth="1.6" opacity="0.8" />
      </g>
      <text x="28" y="38" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(253,186,116,0.58)" letterSpacing="2.8">{indexLabel} · GUOFENG ROCK</text>
      <text x="368" y="372" textAnchor="end" fontSize="14" fill="rgba(253,186,116,0.45)" letterSpacing="4">破陣</text>
    </svg>
  )
}

/* 《白昼将尽》 — Dylan Thomas "Do Not Go Gentle into That Good Night":
   Blazing Dying Sun on the Horizon, Incandescent Corona & Slashing Meteor */
function DyingLightCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#08040a" />
          <stop offset="46%" stopColor="#26090c" />
          <stop offset="72%" stopColor="#6e1612" />
          <stop offset="100%" stopColor="#140406" />
        </linearGradient>
        <radialGradient id={`${uid}-corona`} cx="50%" cy="66%" r="54%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.96" />
          <stop offset="22%" stopColor="#fb923c" stopOpacity="0.82" />
          <stop offset="48%" stopColor="#dc2626" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#1a0406" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-sun`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="42%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
        <linearGradient id={`${uid}-meteor`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffbeb" stopOpacity="1" />
          <stop offset="45%" stopColor="#fdba74" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c0708" />
          <stop offset="100%" stopColor="#060204" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-sky)`} />
      {/* Subtle twilight starfield in upper encroaching night */}
      <g fill="#fef3c7">
        <circle cx="72" cy="74" r="1.2" opacity="0.55" />
        <circle cx="134" cy="52" r="0.9" opacity="0.4" />
        <circle cx="298" cy="64" r="1.3" opacity="0.6" />
        <circle cx="336" cy="104" r="0.9" opacity="0.45" />
        <circle cx="94" cy="128" r="1" opacity="0.35" />
      </g>
      {/* Blazing meteor slashing across the dying twilight ("像流星般狂喜和闪耀") */}
      <g className="anim-meteor">
        <line x1="312" y1="68" x2="236" y2="144" stroke={`url(#${uid}-meteor)`} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="236" cy="144" r="3" fill="#fffbeb" />
      </g>
      {/* Pulsing incandescent solar corona & radiating rays */}
      <rect width="400" height="400" fill={`url(#${uid}-corona)`} />
      <g className="anim-solar">
        <circle cx="200" cy="264" r="118" fill="none" stroke="rgba(253,186,116,0.22)" strokeWidth="0.9" strokeDasharray="3 7" />
        <circle cx="200" cy="264" r="88" fill="none" stroke="rgba(254,240,138,0.34)" strokeWidth="1" />
        <g stroke="rgba(254,215,170,0.22)" strokeWidth="0.9">
          <line x1="200" y1="264" x2="200" y2="112" />
          <line x1="200" y1="264" x2="116" y2="146" />
          <line x1="200" y1="264" x2="284" y2="146" />
          <line x1="200" y1="264" x2="64" y2="210" />
          <line x1="200" y1="264" x2="336" y2="210" />
        </g>
      </g>
      {/* Sinking defiant burning sun disc */}
      <circle cx="200" cy="264" r="68" fill={`url(#${uid}-sun)`} />
      {/* Dark eclipsing night silhouette encroaching from top edge of sun */}
      <circle cx="200" cy="242" r="56" fill="#130406" opacity="0.72" />
      {/* Razor dark horizon & molten reflection bars */}
      <rect x="0" y="264" width="400" height="136" fill={`url(#${uid}-sea)`} />
      <line x1="0" y1="264" x2="400" y2="264" stroke="#fdba74" strokeWidth="1.2" strokeOpacity="0.7" />
      <g strokeLinecap="round">
        <line x1="128" y1="278" x2="272" y2="278" stroke="#fb923c" strokeWidth="2.4" opacity="0.68" />
        <line x1="146" y1="292" x2="254" y2="292" stroke="#f97316" strokeWidth="1.8" opacity="0.52" />
        <line x1="164" y1="308" x2="236" y2="308" stroke="#ea580c" strokeWidth="1.4" opacity="0.38" />
        <line x1="178" y1="324" x2="222" y2="324" stroke="#dc2626" strokeWidth="1.1" opacity="0.26" />
      </g>
      {/* Rising ember sparks */}
      <g fill="#fef08a">
        <circle className="anim-firefly-a" cx="164" cy="212" r="2.1" />
        <circle className="anim-firefly-b" cx="238" cy="204" r="1.8" />
        <circle className="anim-firefly-a" cx="206" cy="176" r="1.5" opacity="0.75" />
      </g>
      <rect x="20" y="20" width="360" height="360" fill="none" stroke="rgba(253,186,116,0.12)" strokeWidth="1" />
      <text x="32" y="44" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(254,215,170,0.58)" letterSpacing="2.8">{indexLabel} · DYING LIGHT</text>
      <text x="366" y="370" textAnchor="end" fontFamily="ui-monospace, monospace" fontSize="8" fill="rgba(253,186,116,0.45)" letterSpacing="2.2">RAGE AGAINST THE NIGHT</text>
    </svg>
  )
}

/* 《葬花吟》 — Dream of the Red Chamber (黛玉葬花):
   Song Dynasty Ink-Wash Moon, Arching Peach Branch, Falling Blush Petals & Water Ripple */
function BuriedBlossomCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#2c192f" />
          <stop offset="52%" stopColor="#191021" />
          <stop offset="100%" stopColor="#0b0811" />
        </linearGradient>
        <radialGradient id={`${uid}-moon`} cx="36%" cy="34%" r="42%">
          <stop offset="0%" stopColor="#fff1f5" stopOpacity="0.92" />
          <stop offset="32%" stopColor="#e9bfd0" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#191021" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-mist`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f5d0dc" stopOpacity="0" />
          <stop offset="50%" stopColor="#f5d0dc" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#f5d0dc" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#160f1d" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#09060e" stopOpacity="0.98" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-bg)`} />
      <rect width="400" height="400" fill={`url(#${uid}-moon)`} />
      <rect x="20" y="20" width="360" height="360" fill="none" stroke="rgba(244,205,220,0.12)" strokeWidth="1" />
      {/* Pale jade-ivory full moon */}
      <circle cx="144" cy="136" r="46" fill="#fdf2f6" opacity="0.88" />
      {/* Soft Song ink-wash horizontal cloud veil drifting over lower moon */}
      <rect className="anim-silk-a" x="20" y="156" width="360" height="20" rx="10" fill={`url(#${uid}-mist)`} />
      <rect className="anim-silk-b" x="40" y="182" width="320" height="14" rx="7" fill={`url(#${uid}-mist)`} opacity="0.7" />
      {/* Graceful arching peach-blossom ink branch from right edge */}
      <g fill="none" strokeLinecap="round">
        <path d="M400 74 C332 96 286 126 226 154 C198 166 174 168 152 162" stroke="#110a16" strokeWidth="5.5" />
        <path d="M400 74 C332 96 286 126 226 154 C198 166 174 168 152 162" stroke="rgba(244,205,220,0.22)" strokeWidth="1.2" />
        <path d="M294 120 C272 96 248 86 224 92" stroke="#140c1a" strokeWidth="2.8" />
        <path d="M254 142 C240 166 224 180 202 188" stroke="#140c1a" strokeWidth="2.2" />
      </g>
      {/* Delicate blossom buds resting on the branch */}
      <g>
        <circle cx="224" cy="92" r="5.5" fill="#f9cbd9" opacity="0.9" />
        <circle cx="242" cy="94" r="3.5" fill="#f49db8" opacity="0.82" />
        <circle cx="152" cy="162" r="6" fill="#fce4ec" opacity="0.92" />
        <circle cx="176" cy="166" r="4" fill="#f49db8" opacity="0.78" />
        <circle cx="202" cy="188" r="4.8" fill="#f9cbd9" opacity="0.85" />
        <circle cx="304" cy="112" r="4.2" fill="#f9cbd9" opacity="0.78" />
      </g>
      {/* Falling blush peach petals drifting gently down toward water */}
      <g className="anim-petal-a" fill="#f7bdd0">
        <ellipse cx="238" cy="186" rx="5.5" ry="2.6" transform="rotate(-24 238 186)" opacity="0.88" />
        <ellipse cx="178" cy="212" rx="4.8" ry="2.2" transform="rotate(18 178 212)" opacity="0.76" />
        <ellipse cx="288" cy="198" rx="4.2" ry="2" transform="rotate(-35 288 198)" opacity="0.7" />
      </g>
      <g className="anim-petal-b" fill="#f4a6bf">
        <ellipse cx="212" cy="226" rx="5.2" ry="2.4" transform="rotate(28 212 226)" opacity="0.84" />
        <ellipse cx="136" cy="232" rx="4.4" ry="2" transform="rotate(-18 136 232)" opacity="0.72" />
        <ellipse cx="264" cy="244" rx="3.8" ry="1.8" transform="rotate(14 264 244)" opacity="0.68" />
      </g>
      {/* Still mirror stream at bottom where fallen petals rest */}
      <rect x="0" y="294" width="400" height="106" fill={`url(#${uid}-water)`} />
      <line x1="20" y1="294" x2="380" y2="294" stroke="rgba(244,205,220,0.22)" strokeWidth="0.9" />
      <g fill="none" stroke="rgba(249,203,217,0.3)">
        <ellipse className="anim-ripple-1" cx="200" cy="336" rx="76" ry="10" strokeWidth="0.85" />
        <ellipse className="anim-ripple-2" cx="200" cy="336" rx="76" ry="10" strokeWidth="0.85" />
      </g>
      <ellipse cx="200" cy="336" rx="4.5" ry="1.8" fill="#f9cbd9" opacity="0.85" />
      <ellipse cx="144" cy="322" rx="32" ry="6" fill="#fdf2f6" opacity="0.1" />
      {/* Classical vermilion-blush Chinese seal */}
      <text x="32" y="44" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(249,203,217,0.52)" letterSpacing="2.8">{indexLabel} · ELEGY</text>
      <rect x="344" y="334" width="24" height="38" rx="2" fill="rgba(180,48,74,0.28)" stroke="rgba(244,166,191,0.45)" strokeWidth="1" />
      <text x="356" y="351" textAnchor="middle" fontSize="10.5" fill="rgba(253,230,238,0.82)">葬</text>
      <text x="356" y="366" textAnchor="middle" fontSize="10.5" fill="rgba(253,230,238,0.82)">花</text>
    </svg>
  )
}

/* 《莎莉花园》 — W.B. Yeats "Down by the Salley Gardens":
   Misty Celtic Sage-Emerald Dawn, Draping Weeping Willows, Winding Silver River & Drifting Leaves */
function SalleyGardenCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#1e3a2f" />
          <stop offset="52%" stopColor="#11251d" />
          <stop offset="100%" stopColor="#08130f" />
        </linearGradient>
        <radialGradient id={`${uid}-dawn`} cx="52%" cy="44%" r="54%">
          <stop offset="0%" stopColor="#efe2b2" stopOpacity="0.46" />
          <stop offset="48%" stopColor="#5e9478" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#11251d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-river`} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#efe2b2" stopOpacity="0.62" />
          <stop offset="55%" stopColor="#8ebfa6" stopOpacity="0.36" />
          <stop offset="100%" stopColor="#1c3d30" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-sky)`} />
      <rect width="400" height="400" fill={`url(#${uid}-dawn)`} />
      <rect x="20" y="20" width="360" height="360" fill="none" stroke="rgba(222,235,216,0.12)" strokeWidth="1" />
      {/* Soft misty Irish dawn sun behind willow canopy */}
      <circle cx="204" cy="176" r="44" fill="#f7eed2" opacity="0.72" />
      {/* Gentle rolling meadow hills flanking the river */}
      <path d="M0 278 Q108 242 214 274 T400 264 L400 400 L0 400 Z" fill="#0d1f18" />
      <path d="M0 296 Q128 264 252 292 T400 286 L400 400 L0 400 Z" fill="#091611" />
      {/* Serene S-curved silver-gold river winding through the Salley Gardens ("依依依傍小河畔") */}
      <path
        d="M192 262 C212 276 238 286 226 306 C212 328 142 334 128 364 C120 380 132 392 146 400 L248 400 C222 386 196 376 206 356 C218 334 276 322 268 296 C262 278 228 270 212 262 Z"
        fill={`url(#${uid}-river)`}
      />
      {/* Left draping weeping willow curtain (垂柳枝叶) */}
      <g className="anim-willow-a">
        <g fill="none" stroke="rgba(182,218,194,0.34)" strokeWidth="1.2" strokeLinecap="round">
          <path d="M58 0 Q72 112 52 238" />
          <path d="M88 0 Q106 106 84 258" />
          <path d="M120 0 Q132 92 114 212" />
          <path d="M148 0 Q158 76 144 166" />
        </g>
        <g fill="#a9d4b8" opacity="0.62">
          <ellipse cx="64" cy="96" rx="2.5" ry="8" transform="rotate(-18 64 96)" />
          <ellipse cx="58" cy="148" rx="2.5" ry="8" transform="rotate(14 58 148)" />
          <ellipse cx="94" cy="118" rx="2.8" ry="9" transform="rotate(-16 94 118)" />
          <ellipse cx="89" cy="182" rx="2.5" ry="8.5" transform="rotate(16 89 182)" />
          <ellipse cx="122" cy="128" rx="2.4" ry="8" transform="rotate(-12 122 128)" />
          <ellipse cx="116" cy="176" rx="2.2" ry="7.5" transform="rotate(14 116 176)" />
          <ellipse cx="149" cy="112" rx="2.2" ry="7" transform="rotate(-14 149 112)" />
        </g>
      </g>
      {/* Right draping weeping willow curtain */}
      <g className="anim-willow-b">
        <g fill="none" stroke="rgba(182,218,194,0.32)" strokeWidth="1.2" strokeLinecap="round">
          <path d="M262 0 Q250 84 268 178" />
          <path d="M292 0 Q278 102 298 228" />
          <path d="M324 0 Q308 112 330 256" />
          <path d="M352 0 Q338 96 356 218" />
        </g>
        <g fill="#c6dfc5" opacity="0.56">
          <ellipse cx="261" cy="108" rx="2.2" ry="7.5" transform="rotate(15 261 108)" />
          <ellipse cx="290" cy="134" rx="2.6" ry="8.5" transform="rotate(-15 290 134)" />
          <ellipse cx="296" cy="188" rx="2.4" ry="8" transform="rotate(16 296 188)" />
          <ellipse cx="322" cy="126" rx="2.8" ry="9" transform="rotate(-16 322 126)" />
          <ellipse cx="326" cy="196" rx="2.5" ry="8" transform="rotate(14 326 196)" />
          <ellipse cx="348" cy="148" rx="2.4" ry="8" transform="rotate(-14 348 148)" />
        </g>
      </g>
      {/* Delicate drifting golden-sage willow leaves ("爱如树叶在生长") */}
      <g className="anim-petal-a" fill="#efe2b2">
        <ellipse cx="184" cy="210" rx="2.2" ry="7" transform="rotate(34 184 210)" opacity="0.82" />
        <ellipse cx="242" cy="228" rx="2" ry="6.5" transform="rotate(-28 242 228)" opacity="0.72" />
      </g>
      <text x="32" y="44" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(239,226,178,0.58)" letterSpacing="2.8">{indexLabel} · YEATS</text>
      <text x="366" y="372" textAnchor="end" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(239,226,178,0.48)" letterSpacing="2.4">SALLEY GARDENS</text>
    </svg>
  )
}

function ZenPineHutCover({ uid, indexLabel }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#1b2b24" />
          <stop offset="56%" stopColor="#0f1a16" />
          <stop offset="100%" stopColor="#070c0a" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="62%" r="48%">
          <stop offset="0%" stopColor="#eab308" stopOpacity="0.32" />
          <stop offset="55%" stopColor="#856514" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#0f1a16" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-sand`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#17241e" />
          <stop offset="100%" stopColor="#090f0c" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill={`url(#${uid}-sky)`} />
      <rect width="400" height="400" fill={`url(#${uid}-glow)`} />
      {/* Minimalist Japanese editorial inset frame */}
      <rect x="20" y="20" width="360" height="360" fill="none" stroke="rgba(232,200,90,0.12)" strokeWidth="1" />
      {/* Delicate crescent moon */}
      <path d="M294 82 A24 24 0 1 0 322 114 A19 19 0 1 1 294 82 Z" fill="#fef3c7" opacity="0.86" />
      {/* Layered minimalist geometric pine grove silhouettes */}
      <g fill="#0b1410" stroke="rgba(232,200,90,0.14)" strokeWidth="0.8">
        <polygon points="86,274 114,178 142,274" />
        <polygon points="112,274 146,144 180,274" />
        <polygon points="246,274 278,158 310,274" />
        <polygon points="282,274 312,190 342,274" />
      </g>
      {/* Solitary poetic thatched hut with warm lantern window (野原ノ松ノ林ノ蔭ノ小サナ小屋) */}
      <g>
        <polygon points="164,234 200,204 236,234" fill="#18231d" stroke="rgba(232,200,90,0.34)" strokeWidth="1.1" />
        <rect x="174" y="234" width="52" height="40" fill="#101814" stroke="rgba(232,200,90,0.22)" strokeWidth="1" />
        {/* Warm glowing shoji window */}
        <rect x="193" y="246" width="14" height="16" rx="1.5" fill="#fde68a" opacity="0.92" />
        <line x1="200" y1="246" x2="200" y2="262" stroke="#78520c" strokeWidth="0.9" />
        <line x1="193" y1="254" x2="207" y2="254" stroke="#78520c" strokeWidth="0.9" />
      </g>
      {/* Karesansui (枯山水) Zen raked soundwave arcs across foreground */}
      <rect x="0" y="274" width="400" height="126" fill={`url(#${uid}-sand)`} />
      <line x1="20" y1="274" x2="380" y2="274" stroke="rgba(232,200,90,0.26)" strokeWidth="1" />
      <g className="anim-silk-b" fill="none" stroke="rgba(232,200,90,0.22)" strokeWidth="1">
        <path d="M-20 296 Q100 282 200 296 T420 296" />
        <path d="M-20 314 Q100 300 200 314 T420 314" opacity="0.78" />
        <path d="M-20 332 Q100 320 200 332 T420 332" opacity="0.55" />
        <path d="M-20 350 Q100 340 200 350 T420 350" opacity="0.36" />
      </g>
      {/* Warm floating firefly motes */}
      <g fill="#fef08a">
        <circle className="anim-firefly-a" cx="152" cy="196" r="2.6" />
        <circle className="anim-firefly-b" cx="242" cy="182" r="2.2" />
        <circle className="anim-firefly-a" cx="222" cy="144" r="1.8" opacity="0.7" />
        <circle className="anim-firefly-b" cx="118" cy="228" r="1.9" opacity="0.65" />
      </g>
      <text x="32" y="44" fontFamily="ui-monospace, monospace" fontSize="8.5" fill="rgba(253,230,138,0.52)" letterSpacing="2.8">{indexLabel} · ZEN PINE</text>
      <text x="366" y="44" textAnchor="end" fontSize="9.5" fill="rgba(253,230,138,0.38)" letterSpacing="3">松林ノ小屋</text>
    </svg>
  )
}

export default function SongArtwork({ song, index = 0 }) {
  const rawId = useId()
  const uid = rawId.replace(/:/g, "")
  const title = song?.title || ""
  const preset = getArtworkPresetKey(song)
  const theme = getSongTheme(song)
  const indexLabel = `NO.${String(index + 1).padStart(2, "0")}`

  /* Explicit preset override from Admin SongForm */
  if (preset && preset !== "auto") {
    if (preset === "eclipse") return <EclipseCircleCover uid={uid} indexLabel={indexLabel} primary={theme.orb1} secondary={theme.ambientBg} accent={theme.accent} />
    if (preset === "prism") return <NordicPrismCover uid={uid} indexLabel={indexLabel} />
    if (preset === "silk") return <GuzhengSilkCover uid={uid} indexLabel={indexLabel} sealChars={[title[0] || "声", title[1] || "韵"]} />
    if (preset === "bauhaus") return <BauhausSisyphusCover uid={uid} indexLabel={indexLabel} />
    if (preset === "chronometer") return <ChronometerCover uid={uid} indexLabel={indexLabel} />
    if (preset === "cymatic") return <CymaticRubyCover uid={uid} indexLabel={indexLabel} />
  }

  /* Signature bespoke artworks mapped to existing tracks */
  if (title === "不畏风雨") return <RainCover uid={uid} indexLabel={indexLabel} />
  if (title === "Right Where I'm Posed To Be") return <MarlboroCover uid={uid} indexLabel={indexLabel} />
  if (title === "Broken Forever") return <KintsugiPearCover uid={uid} indexLabel={indexLabel} />
  if (title === "西西弗斯是幸福的" || title === "西西弗斯幸福") return <SisyphusSlopeCover uid={uid} indexLabel={indexLabel} />
  if (title === "白昼将尽") return <DyingLightCover uid={uid} indexLabel={indexLabel} />
  if (title === "葬花吟") return <BuriedBlossomCover uid={uid} indexLabel={indexLabel} />
  if (title === "裂痕之舞") return <CrackDanceCover uid={uid} indexLabel={indexLabel} />
  if (title === "二十亿光年的孤独") return <ChronometerCover uid={uid} indexLabel={indexLabel} />
  if (title === "时之圆") return <EclipseCircleCover uid={uid} indexLabel={indexLabel} primary={theme.orb1} secondary={theme.ambientBg} accent={theme.accent} tag="TIME CIRCLE" />
  if (title === "莎莉花园") return <SalleyGardenCover uid={uid} indexLabel={indexLabel} />
  if (title === "我想成为这样的人") return <ZenPineHutCover uid={uid} indexLabel={indexLabel} />
  if (title === "破阵乐" || title === "破阵子") return <WarBoltCover uid={uid} indexLabel={indexLabel} />
  if (title === "带着不服输的孤勇去和世界交手吧") return <LighthouseCover uid={uid} indexLabel={indexLabel} />

  /* Smart aesthetic fallback for any newly uploaded song */
  const g = (song?.genre || "").toLowerCase()
  if (g.includes("古风") || g.includes("国风")) {
    return <GuzhengSilkCover uid={uid} indexLabel={indexLabel} sealChars={[title[0] || "声", title[1] || "境"]} />
  }
  if (g.includes("摇滚") || g.includes("rock")) {
    return <ChronometerCover uid={uid} indexLabel={indexLabel} />
  }
  if (g.includes("world") || g.includes("世界")) {
    return <NordicPrismCover uid={uid} indexLabel={indexLabel} />
  }

  return (
    <EclipseCircleCover
      uid={uid}
      indexLabel={indexLabel}
      primary={theme.orb1}
      secondary={theme.ambientBg}
      accent={theme.accent}
      tag={(song?.genre || "AI SOUND").slice(0, 12).toUpperCase()}
    />
  )
}
