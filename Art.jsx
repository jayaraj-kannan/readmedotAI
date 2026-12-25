import React from "react";
export function Hills({ id = "sky" }) {
  return (
    <svg
      className="hills"
      viewBox="0 0 600 320"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x2="0%" y2="100%">
          <stop stopColor="#709b8b" />
          <stop offset=".51" stopColor="#f2d5a1" />
          <stop offset="1" stopColor="#659687" />
        </linearGradient>
        <path
          id={id + "tree"}
          d="M0 0L-5 17L-2 16L-9 30L-4 28L-13 44L-7 41L-17 59L-8 56L-21 73L-2 70L-2 82H2V70L20 73L9 55L17 59L7 40L13 44L4 27L9 30L2 16L5 17Z"
        />
      </defs>
      <rect width="600" height="320" fill={"url(#" + id + ")"} />
      <circle cx="448" cy="103" r="46" fill="#ffe5a7" />
      <path
        fill="#91a58e"
        d="M0 88L245 113L307 91L337 111L359 105L450 151L533 96L600 92V207H0Z"
      />
      <path
        fill="#608a7a"
        d="M0 140L280 115L325 132L363 127L448 166L600 107V199H0Z"
      />
      <path
        fill="#3b6c61"
        d="M0 103L295 148L394 173L439 191H0ZM600 120L466 180L425 193H600Z"
      />
      {Array.from({ length: 32 }, (_, i) => (
        <ellipse
          key={i}
          cx={448 + Math.sin(i * 7) * 24}
          cy={195 + i * 3.7}
          rx={4 + (i % 7) * 4}
          ry=".9"
          fill="#ffdfa0"
          opacity=".62"
        />
      ))}
      {["#27544b", "#173e37", "#102f29"].map((fill, j) => (
        <g key={fill} fill={fill}>
          {Array.from({ length: 41 }, (_, i) => {
            let x = 200 + i * 10,
              y = 222 + j * 45 - Math.abs(425 - x) * 0.35,
              s =
                (0.15 + Math.abs(x - 425) / 330) *
                (1 + j * 0.75) *
                (0.6 + Math.sin(i * 47 + j) * 0.35);
            return (
              <use
                key={i}
                href={"#" + id + "tree"}
                transform={`translate(${x} ${y - s * 74}) scale(${s})`}
              />
            );
          })}
          <path
            d={`M200 ${143 + j * 45}L425 ${222 + j * 45}L600 ${161 + j * 45}V330H200Z`}
          />
        </g>
      ))}
      <path
        d="M345 66q6 0 9 5q4-6 10-6M370 53q4 0 7 4q3-5 7-5M371 82q4 0 6 3q2-4 6-4"
        fill="none"
        stroke="#24483d"
        strokeWidth="2"
      />
    </svg>
  );
}
export function Cover({ book: b }) {
  return (
    <div className={"cover c" + b.theme}>
      <strong>{b.title}</strong>
      <svg preserveAspectRatio="none" viewBox="0 0 100 90">
        <circle cx="60" cy="32" r="23" fill="var(--sun)" />
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            fill="currentColor"
            opacity={0.35 + i * 0.21}
            d={`M0 ${25 + i * 13} Q25 ${12 + i * 21} 50 ${41 + i * 9} T100 ${30 + i * 12}V90H0Z`}
          />
        ))}
      </svg>
    </div>
  );
}
