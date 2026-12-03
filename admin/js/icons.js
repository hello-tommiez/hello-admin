import { html } from './vendor/standalone.module.js';

const svg = (d, size = 20) => html`<svg
  width=${size}
  height=${size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.6"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  ${d}
</svg>`;

export const Icon = {
  plus: (s) => svg(html`<path d="M12 5v14M5 12h14" />`, s),
  close: (s = 16) => svg(html`<path d="M6 6l12 12M18 6L6 18" />`, s),
  chevronDown: (s) => svg(html`<path d="M6 9l6 6 6-6" />`, s),
  chevronUp: (s) => svg(html`<path d="M6 15l6-6 6 6" />`, s),
  search: (s) => svg(html`<circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />`, s),
  more: (s) => svg(html`<circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" />`, s),
  cloud: (s) =>
    svg(html`<path d="M7 18a5 5 0 01-.9-9.9A6 6 0 0117.7 9 4.5 4.5 0 0117.5 18" /><path d="M12 12v8M9 15l3-3 3 3" />`, s),
  grip: (s = 16) =>
    svg(
      html`<circle cx="9" cy="6" r="1" /><circle cx="15" cy="6" r="1" /><circle cx="9" cy="12" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="9" cy="18" r="1" /><circle cx="15" cy="18" r="1" />`,
      s,
    ),
  trash: (s = 16) => svg(html`<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />`, s),
  github: (s = 20) => html`<svg width=${s} height=${s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path
      d="M12 .5a11.5 11.5 0 00-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 015.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0012 .5z"
    />
  </svg>`,
  external: (s = 16) => svg(html`<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />`, s),
  image: (s = 20) =>
    svg(html`<rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 17l-5-5-9 8" />`, s),
};
