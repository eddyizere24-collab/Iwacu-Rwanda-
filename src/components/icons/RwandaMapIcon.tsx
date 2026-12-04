import type { SVGProps } from "react";

/**
 * Outline of Rwanda, simplified from the project's own national boundary
 * (national-grid/results/data/rwanda_national.geojson) with a dot at Kigali.
 * Same size and stroke as the other header icons.
 */
export function RwandaMapIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M2.0 17.8 L2.2 16.4 L4.5 15.0 L5.1 13.7 L4.7 11.2 L6.9 7.7 L7.8 7.7 L8.8 6.5 L10.5 6.0 L11.2 6.4 L11.4 5.7 L12.0 6.2 L12.3 7.4 L13.7 6.9 L16.6 4.0 L16.6 3.3 L17.8 3.2 L17.8 4.2 L18.8 6.0 L20.4 7.1 L21.4 9.1 L21.1 11.9 L22.0 13.3 L21.2 16.1 L18.8 16.7 L17.2 15.6 L14.5 16.8 L12.8 15.7 L12.4 19.4 L10.5 20.6 L7.7 20.4 L7.0 20.8 L6.6 18.9 L4.8 18.3 L4.0 18.4 L3.7 19.8 L2.3 19.0 Z" />
      <circle cx="13.8" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}
