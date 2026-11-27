export const sherlockBooksCSS = `
.sherlock-shelf { margin-top: 24px; }
.sherlock-shelf > h2 { font: 700 clamp(26px, 5vw, 36px)/1.15 Georgia, serif; }
.sherlock-shelf > h3 { margin: 22px 0 9px; font-size: 16px; }
.sherlock-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 126px), 1fr)); gap: 12px; padding: 0; margin: 14px 0 0; list-style: none; }
.sherlock-grid li { min-width: 0; }
.sherlock-card { display: flex; height: 100%; flex-direction: column; align-items: start; gap: 8px; padding: 10px; }
.sherlock-card .sherlock-cover { width: min(100%, 142px); margin-inline: auto; }
.sherlock-card strong { display: block; line-height: 1.3; }
.sherlock-card small { margin-top: 3px; }
.sherlock-cover {
  --holmes-cloth: #612a38;
  --holmes-edge: #f5c774;
  position: relative;
  display: grid;
  grid-template-rows: auto 1fr auto;
  isolation: isolate;
  container-type: inline-size;
  width: 100%;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  color: #fff2d6;
  background: var(--holmes-cloth);
  border: 1px solid #d9aa58;
  border-radius: 4px;
  box-shadow: 0 4px 11px #09101645;
  text-align: center;
}
.sherlock-theme-thames { --holmes-cloth: #6e2d35; --holmes-edge: #ffd17f; }
.sherlock-theme-moor { --holmes-cloth: #303456; --holmes-edge: #ead5a9; }
.sherlock-theme-moat { --holmes-cloth: #214741; --holmes-edge: #f6cc79; }
.sherlock-theme-carriage { --holmes-cloth: #683342; --holmes-edge: #f6c482; }
.sherlock-theme-violin { --holmes-cloth: #4a364f; --holmes-edge: #f5cd86; }
.sherlock-theme-notebook { --holmes-cloth: #234b40; --holmes-edge: #f1d68d; }
.sherlock-theme-knocker { --holmes-cloth: #254754; --holmes-edge: #f5d298; }
.sherlock-theme-dispatch { --holmes-cloth: #3a4566; --holmes-edge: #f4d08e; }
.sherlock-cover img { position: absolute; z-index: -2; inset: 0; width: 100%; height: 74%; object-fit: cover; mask-image: linear-gradient(#000 90%, transparent); }
.sherlock-theme-scarlet img { height: 100%; mask-image: linear-gradient(#000 88%, transparent); }
.sherlock-cover::before {
  position: absolute;
  z-index: -1;
  inset: 3.2%;
  border: 1px solid color-mix(in srgb, var(--holmes-edge) 85%, transparent);
  box-shadow: 0 0 0 1px #201b1e55, inset 0 0 0 1px #201b1e55;
  content: "";
  pointer-events: none;
}
.sherlock-cover-series { grid-row: 1; margin: 7cqw 7cqw 0; color: #ffe0a1; background: #171922bb; padding: 1.1cqw 1cqw; font: 700 5cqw/1.4 Georgia, serif; letter-spacing: .13em; text-transform: uppercase; }
.sherlock-cover-plaque { grid-row: 3; margin: 0 7cqw 7cqw; padding: 4cqw 3cqw 3cqw; border: 1px solid var(--holmes-edge); outline: 1px solid #22161980; background: var(--holmes-cloth); box-shadow: 0 2px 5px #13131685; }
.sherlock-cover-title { display: block; font: 700 9.3cqw/1.06 Georgia, serif; text-wrap: balance; overflow-wrap: anywhere; }
.sherlock-cover.is-long .sherlock-cover-title { font-size: 7.7cqw; }
.sherlock-cover-author { display: block; margin-top: 1.7cqw; color: #ffe0a1; font: 700 4.5cqw/1.25 Georgia, serif; letter-spacing: .09em; text-transform: uppercase; }
.sherlock-theme-scarlet .sherlock-cover-plaque { padding: 2.5cqw 2cqw; }
.sherlock-theme-scarlet .sherlock-cover-title { font-size: 9cqw; white-space: nowrap; }
@media (min-width: 600px) {
  .sherlock-shelf > .sherlock-grid:last-child { grid-template-columns: repeat(5, minmax(0, 1fr)); }
}
@media (max-width: 470px) {
  .english-book-hero .sherlock-cover { width: min(100%, 190px); }
}
`;
