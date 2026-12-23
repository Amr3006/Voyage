const places = [
  [125, 190, "Monterosso"],
  [243, 322, "Vernazza"],
  [307, 427, "Corniglia"],
  [405, 546, "Manarola"],
  [477, 640, "Riomaggiore"],
] as const;
const shore =
  "M-2000 123 H-30 Q40 130 54 177 T125 190 L156 214 159 262 209 281 214 309 243 322 279 315 269 370 308 404 307 427 352 466 371 523 405 546 444 551 477 640 503 629 519 668 Q576 682 572 709 L666 749 H2640";
export function Atlas() {
  return (
    <aside aria-hidden="true">
      <svg
        className="map"
        viewBox="0 70 640 650"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <pattern
            id="grid"
            width="80"
            height="80"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M80 0H0V80"
              stroke="currentColor"
              opacity=".15"
              fill="none"
            />
          </pattern>
          <filter id="paper">
            <feTurbulence
              baseFrequency=".68"
              numOctaves="3"
              stitchTiles="stitch"
            />
          </filter>
        </defs>
        <path d={shore + " V-2000 H-2000 Z"} fill="#406356" />
        <g fill="none" stroke="currentColor" strokeWidth=".8">
          {Array.from({ length: 48 }, (_, i) => (
            <path
              key={i}
              d={shore}
              transform={"translate(" + i * 8 + " " + -i * 13 + ")"}
              opacity={i % 5 === 0 ? ".3" : ".13"}
            />
          ))}
          {[1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={shore}
              transform={"translate(" + -i * 6 + " " + i * 8 + ")"}
              opacity=".12"
            />
          ))}
        </g>
        <rect
          x="-2000"
          y="-2000"
          width="4640"
          height="4840"
          fill="url(#grid)"
        />
      </svg>
      <svg className="grain" width="100%" height="100%">
        <rect width="100%" height="100%" filter="url(#paper)" opacity=".1" />
      </svg>
      <svg className="map" viewBox="0 70 640 650">
        <path
          d="M125 190 Q250 199 243 322 Q331 343 307 427 Q433 452 405 546 Q508 546 477 640"
          stroke="#efb18e"
          strokeWidth="3"
          strokeDasharray="6 6"
          fill="none"
        />
        {places.map(([x, y, name]) => (
          <g key={name}>
            <circle cx={x} cy={y} r="8" fill="#F7F4ED" />
            <circle cx={x} cy={y} r="4" fill="#A3532F" />
            <text
              x={x > 400 ? x - 16 : x + 16}
              y={y - 12}
              textAnchor={x > 400 ? "end" : "start"}
            >
              {name}
            </text>
          </g>
        ))}
        <g transform="translate(520 200)" fill="none" stroke="currentColor">
          <circle r="29" />
          <circle r="35" opacity=".4" />
          <path d="M-44 0H44 M0-46V46 M0-42L-8 0 0 42 8 0Z" />
          <path fill="currentColor" d="M0-42L8 0H0Z" />
          <text x="-6" y="-55" stroke="none">
            N
          </text>
        </g>
      </svg>
      <footer>
        <small>ITALY &nbsp; / &nbsp; LIGURIA</small>
        <h2>Cinque Terre</h2>
        <small>44°07′ N &nbsp; 09°43′ E</small>
      </footer>
    </aside>
  );
}
