import { shape } from "./cut";

const BARS =
  shape(
    [
      [-10, -11],
      [-3, -12],
      [-3, 11],
      [-9, 12],
    ],
    2,
    0.5
  ) +
  shape(
    [
      [3, -11],
      [10, -12],
      [9, 11],
      [4, 12],
    ],
    6,
    0.5
  );

/** Two strips of card. */
export function PauseButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="pause-button" aria-label="Pause" onClick={onClick}>
      <svg viewBox="-24 -24 48 48" aria-hidden="true">
        <path className="shadow" d={BARS} />
        <path className="thick" d={BARS} />
        <path className="face" d={BARS} />
      </svg>
    </button>
  );
}
