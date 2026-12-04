/* eslint-disable @next/next/no-img-element */

/**
 * Official IWACU RWANDA horizontal vector wordmark.
 * The approved rising-sun and horizon identity is kept as one transparent SVG,
 * with the complete name on one line and no photo-like background tile.
 */
export function IwacuRwandaLogo({ className = "" }: { className?: string }) {
  return (
    <img
      src="/brand/iwacu-wordmark-horizontal.svg"
      width={440}
      height={100}
      alt="IWACU RWANDA"
      decoding="async"
      draggable={false}
      className={className}
    />
  );
}
