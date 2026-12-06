// Tooltip positioned inside a `position: relative` chart container.
export default function Tooltip({ tip, width }) {
  if (!tip) return null;
  const flip = tip.x > width - 240;
  return (
    <div
      className="tooltip"
      style={{
        left: flip ? undefined : tip.x + 14,
        right: flip ? width - tip.x + 14 : undefined,
        top: tip.y + 14,
      }}
    >
      {tip.content}
    </div>
  );
}
