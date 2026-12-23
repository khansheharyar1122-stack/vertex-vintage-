import { MEASUREMENT_LABELS, type MeasurementKey, type Measurements } from "@/types";

/**
 * Pattern-cutter's flats, one per house category. They stand in wherever the
 * shop has no photo of its own, and carry a piece's measurements on its page.
 * Each garment is drawn as a left half and mirrored about x=200.
 */
type Garment = "tee" | "hoodie" | "jacket" | "trousers" | "jersey" | "cap";

const BY_CATEGORY: Record<string, Garment> = {
  "vintage-tees": "tee",
  "sweatshirts-hoodies": "hoodie",
  jackets: "jacket",
  "trousers-denim": "trousers",
  sportswear: "jersey",
  "unique-finds": "cap",
};

interface Half {
  /** Closed shape, filled but not stroked, so no seam shows down the middle. */
  body: string;
  /** Contrast panels. */
  panel?: string;
  outline: string;
  /** Seams, ribs and stitching, drawn finer. */
  seams: string;
  /** Drawn once, not mirrored. */
  centre?: string;
}

const HALVES: Record<Garment, Half> = {
  tee: {
    body: "M158 50 L104 72 C80 84 58 118 34 160 L84 188 L112 156 C114 240 111 320 108 400 Q150 407 200 407 L200 88 Q166 86 158 50Z",
    panel: "M158 50 L148 54 Q158 100 200 102 L200 88 Q166 86 158 50Z",
    outline: "M200 88 Q166 86 158 50 L104 72 C80 84 58 118 34 160 L84 188 L112 156 C114 240 111 320 108 400 Q150 407 200 407 M158 50 Q178 58 200 58",
    seams: "M148 54 Q158 100 200 102 M104 72 Q122 112 112 156 M40 150 L91 179 M109 389 Q150 396 200 396",
  },
  hoodie: {
    body: "M200 24 C156 22 134 54 142 96 L102 110 C80 120 68 160 58 222 L36 338 L34 364 L74 370 L80 344 L114 222 L110 378 L114 406 L200 406Z",
    panel: "M200 48 C174 48 160 74 170 104 L200 132Z",
    outline: "M200 24 C156 22 134 54 142 96 L102 110 C80 120 68 160 58 222 L36 338 L34 364 L74 370 L80 344 L114 222 L110 378 L114 406 L200 406",
    seams: "M200 48 C174 48 160 74 170 104 L200 132 M142 96 Q164 116 200 132 M102 110 Q126 160 114 222 M36 338 L80 344 M110 378 L200 378 M200 296 L152 296 L126 350 L126 378 M184 118 L181 190 M178 190 L184 190 M125 382 L125 402 M140 382 L140 402 M155 382 L155 402 M170 382 L170 402 M185 382 L185 402 M46 342 L43 362 M57 344 L54 364 M68 345 L64 366",
  },
  jacket: {
    body: "M200 36 L170 36 Q160 38 160 48 L158 66 L102 84 C78 94 66 142 56 212 L34 338 L32 364 L74 370 L79 344 L115 212 L111 378 L115 406 L200 406Z",
    panel: "M158 66 L102 84 C98 86 94 89 91 93 C108 126 114 160 115 196 L200 232 L200 72Z",
    outline: "M200 36 L170 36 Q160 38 160 48 L158 66 L102 84 C78 94 66 142 56 212 L34 338 L32 364 L74 370 L79 344 L115 212 L111 378 L115 406 L200 406",
    seams: "M158 66 Q176 72 200 72 M91 93 C108 126 114 160 115 212 M115 196 L200 232 M114 210 L200 246 M34 338 L79 344 M111 378 L200 378 M133 296 L149 352 M141 294 L157 350 M133 296 L141 294 M149 352 L157 350 M126 382 L126 402 M141 382 L141 402 M156 382 L156 402 M171 382 L171 402 M186 382 L186 402 M44 342 L42 362 M55 344 L52 364 M66 345 L62 366 M79 107 C67 134 59 180 50 236 L32 338 M88 116 C77 144 70 186 61 238 L43 339",
    centre: "M196 36 L196 406 M204 36 L204 406",
  },
  trousers: {
    body: "M200 34 L136 34 L134 58 C124 140 116 280 108 408 L182 412 C188 320 194 230 200 158Z",
    panel: "M200 34 L136 34 L134 58 L200 58Z",
    outline: "M200 34 L136 34 L134 58 C124 140 116 280 108 408 L182 412 C188 320 194 230 200 158",
    seams: "M134 58 L200 58 M166 58 Q162 96 130 100 M150 34 L150 58 M172 34 L172 58 M157 34 L157 58 M179 34 L179 58 M109 396 L183 400 M142 104 C136 200 128 300 122 397",
    centre: "M200 58 L200 158 M214 58 L214 112 Q212 128 200 132",
  },
  jersey: {
    body: "M156 48 L104 70 C78 84 54 124 32 172 L82 198 L112 164 C116 240 112 330 108 404 Q150 411 200 411 L200 112Z",
    panel: "M156 48 L144 53 L112 164 L82 198 L32 172 C54 124 78 84 104 70Z",
    outline: "M200 112 L156 48 L104 70 C78 84 54 124 32 172 L82 198 L112 164 C116 240 112 330 108 404 Q150 411 200 411 M156 48 Q176 54 200 54",
    seams: "M145 53 L200 134 M144 53 L112 164 M38 160 L90 188 M44 149 L98 178 M112 164 C134 240 134 330 126 406",
  },
  cap: {
    body: "M200 92 C138 92 94 150 88 246 C56 268 44 300 54 336 C100 304 150 292 200 292Z",
    panel: "M88 246 C56 268 44 300 54 336 C100 304 150 292 200 292 L200 234 C158 234 120 238 88 246Z",
    outline: "M200 92 C138 92 94 150 88 246 C56 268 44 300 54 336 C100 304 150 292 200 292 M88 246 C120 238 158 234 200 234",
    seams: "M196 94 C162 120 144 176 142 238 M76 266 C112 252 156 247 200 247 M64 286 C106 268 154 261 200 261 M58 306 C104 284 152 275 200 275 M165 150 a4 4 0 1 0 .1 0 M116 176 a4 4 0 1 0 .1 0",
    centre: "M190 92 Q200 82 210 92",
  },
};

type Line = [x1: number, y1: number, x2: number, y2: number, labelX: number, labelY: number];
const TOP = (pit: number, cuff: Line): Partial<Record<MeasurementKey, Line>> => ({
  shoulder: [104, 26, 296, 26, 200, 26],
  chest: [114, pit, 286, pit, 176, pit],
  length: [242, 52, 242, 404, 242, 320],
  sleeve: cuff,
});
const DIMENSIONS: Record<Garment, Partial<Record<MeasurementKey, Line>>> = {
  tee: TOP(208, [312, 62, 382, 150, 350, 102]),
  jersey: TOP(212, [312, 60, 384, 162, 352, 106]),
  hoodie: { ...TOP(240, [316, 104, 386, 356, 362, 236]), shoulder: [104, 10, 296, 10, 200, 10], length: [250, 96, 250, 404, 250, 334] },
  jacket: { ...TOP(268, [316, 76, 386, 356, 362, 216]), shoulder: [104, 18, 296, 18, 200, 18], length: [250, 66, 250, 404, 250, 334] },
  trousers: {
    waist: [136, 18, 264, 18, 200, 18],
    hip: [128, 128, 272, 128, 164, 128],
    rise: [226, 34, 226, 158, 238, 88],
    inseam: [212, 172, 228, 408, 246, 290],
    hem: [108, 426, 182, 426, 145, 426],
  },
  cap: {},
};

/** Null for a category the owner has added, which has no drawing. */
const garmentFor = (category: string): Garment | null => BY_CATEGORY[category] ?? null;

export const hasFlat = (category: string) => garmentFor(category) !== null;

/** The measurements this drawing has a place for. */
export const drawnKeys = (category: string) => {
  const garment = garmentFor(category);
  return garment ? (Object.keys(DIMENSIONS[garment]) as MeasurementKey[]) : [];
};

export function GarmentFlat({
  category,
  measurements,
  named,
  className,
}: {
  category: string;
  /** Writes these onto the drawing, in centimetres. */
  measurements?: Measurements;
  /** Writes the names of the measurements instead of figures. */
  named?: MeasurementKey[];
  className?: string;
}) {
  const garment = garmentFor(category);
  if (!garment) return null;
  const h = HALVES[garment];
  const lines = (Object.entries(DIMENSIONS[garment]) as [MeasurementKey, Line][])
    .map(([k, line]) => ({ k, line, text: named ? (named.includes(k) ? MEASUREMENT_LABELS[k] : "") : measurements?.[k] ? `${measurements[k]} cm` : "" }))
    .filter((d) => d.text);
  const side = (
    <>
      <path d={h.body} stroke="none" className="fill-[var(--flat-body)]" />
      {h.panel && <path d={h.panel} stroke="none" className="fill-[var(--flat-panel)]" />}
      <path d={h.seams} strokeWidth={1} opacity={0.6} />
      <path d={h.outline} strokeWidth={2.2} />
    </>
  );
  return (
    <svg viewBox="0 0 400 440" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {side}
      <g transform="matrix(-1 0 0 1 400 0)">{side}</g>
      {h.centre && <path d={h.centre} strokeWidth={1.2} />}
      {lines.map(({ k, line: [x1, y1, x2, y2, lx, ly], text }) => {
        const len = Math.hypot(x2 - x1, y2 - y1);
        const [nx, ny] = [(-(y2 - y1) / len) * 6, ((x2 - x1) / len) * 6];
        const w = text.length * 8.4 + 14;
        return (
          <g key={k} className="stroke-[var(--flat-dim)]" strokeWidth={1.6}>
            <path d={`M${x1} ${y1}L${x2} ${y2}M${x1 - nx} ${y1 - ny}L${x1 + nx} ${y1 + ny}M${x2 - nx} ${y2 - ny}L${x2 + nx} ${y2 + ny}`} />
            <rect x={lx - w / 2} y={ly - 12} width={w} height={24} rx={2} className="fill-[var(--flat-dim)]" stroke="none" />
            <text x={lx} y={ly + 5.3} textAnchor="middle" stroke="none" className="fill-[var(--flat-dim-text)] font-display text-[15px] font-semibold tabular-nums">
              {text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
