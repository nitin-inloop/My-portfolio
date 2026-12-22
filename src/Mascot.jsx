/* Pixel-art robot, drawn as an SVG grid — crisp at any size, no image asset.
   It strolls along the rail above the footer and turns around at each end. */
const GRID = [
  "....W.....W....",
  "....D.....D....",
  "..BBBBBBBBBBB..",
  ".BBBBBBBBBBBBB.",
  ".BBWWBBBBBWWBB.",
  ".BBWWBBBBBWWBB.",
  ".BBBBBBBBBBBBB.",
  ".BLBBBDDDBBBLB.",
  ".BBBBBBBBBBBBB.",
  "..BBBBBBBBBBB..",
  "...BB.....BB...",
];

const COLORS = {
  B: "var(--ink)", // body
  D: "var(--bot-shade)", // shade / mouth / antenna
  W: "var(--blue)", // eyes / antenna tips
  L: "var(--bot-shade)", // cheeks
};

export default function Mascot() {
  const pixels = [];
  GRID.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch !== ".") {
        pixels.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" style={{ fill: COLORS[ch] }} />);
      }
    });
  });

  return (
    <div className="rail" aria-hidden="true">
      <div className="walker">
        <svg viewBox="0 0 15 11" shapeRendering="crispEdges" className="walker-sprite">
          {pixels}
        </svg>
      </div>
    </div>
  );
}
