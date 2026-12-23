import { useId } from "react";

// A miniature, layered travel print. All artwork stays available offline.
export function Postcard({ variant = 0 }: { variant?: number }) {
  const paper = useId();
  const [sky, sun, far, near, lake] = [
    ["#f4d6ae", "#cb6340", "#b78369", "#486c5e", "#82a799"],
    ["#c9dcda", "#ffedb1", "#789899", "#345d62", "#6f9ca1"],
    ["#ebc8b6", "#fff1be", "#be7862", "#694c49", "#bf8e72"],
  ][variant % 3];
  return (
    <svg
      className="print"
      aria-hidden="true"
      viewBox="0 0 640 300"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <filter id={paper}>
          <feTurbulence
            baseFrequency=".62"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path fill={sky} d="M0 0H640V300H0Z" />
      <circle cx="375" cy="90" r="54" fill={sun} />
      <path
        d="M0 80L96 52 121 74 172 48 197 79 235 70 346 146 409 126 463 79 485 84 530 50 640 80V200H0Z"
        fill={far}
      />
      <path
        d="M119 75L172 48 197 79 173 67 158 77 160 66ZM487 83L530 50 590 66 544 64 530 73 522 64Z"
        fill="#fffcf6"
        opacity=".85"
      />
      <path
        fill={near}
        d="M0 100Q112 73 269 163L322 184H640V87Q510 95 459 141T0 172Z"
      />
      <path fill={lake} d="M0 175H640V300H0Z" />
      <path
        fill="#ffebbe"
        d="M294 175H443L351 183 419 188 336 193 380 198 305 202 342 207 263 222 323 201 286 197 367 188Z"
      />
      <g fill="none" stroke="#fffcf6" opacity=".6">
        {Array.from({ length: 26 }, (_, i) => (
          <path
            key={i}
            d={`M${(i * 83) % 635} ${180 + ((i * 41) % 115)}h${20 + ((i * 5) % 66)}`}
          />
        ))}
      </g>
      <path
        fill="#254b40"
        d="M0 170Q120 153 192 214T437 300H0ZM640 147L538 187 455 206 640 217Z"
      />
      <path fill="#1e3f37" d="M640 200Q540 259 358 300H640Z" />
      <g fill="#193a31">
        {[42, 79, 114, 165, 569, 609].map((x, i) => (
          <g
            key={x}
            transform={`translate(${x} ${(x > 500 ? 244 : 205) + i * 5}) scale(${1.6 - (i % 3) * 0.35})`}
          >
            <path d="M0-105L-11-63H-5L-17-34H-9L-22-8H-2V38H2V-8H22L9-34H17L5-63H11Z" />
          </g>
        ))}
      </g>
      <path
        d="M227 65q9-2 14 6 4-11 16-10m5-16q6-2 11 4 2-8 10-7"
        fill="none"
        stroke="#254b40"
        strokeWidth="2"
      />
      <path fill="#fffcf6" d="M423 163V225H393ZM427 182L446 225H427Z" />
      <path fill="#254b40" d="M388 228H451L442 235H396Z" />
      <rect
        width="640"
        height="300"
        opacity=".17"
        filter={"url(#" + paper + ")"}
      />
    </svg>
  );
}
