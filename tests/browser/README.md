# Local browser checks

These fixtures use the existing app, real React event handlers, and the installed
Edge browser. No testing dependencies are installed. The runner always creates
fresh browser profiles under `.preview-checks/`; fixtures refuse to overwrite
existing Zenith storage unless it was explicitly marked as fixture data.

Start Vite on port 5174, then run `tests/browser/run.ps1` from PowerShell.
Use its `Origin` parameter for a different local development port. The runner
prints pass/fail results and saves rendered results, logs, and screenshots.
Nothing is uploaded and recovery artifacts are retained.
Browser artifacts are excluded from Git and Vite's file watcher so running
checks cannot trigger app reloads or scan browser-profile caches.

- `regression.html`: always-visible goals, stable button identity/layout during
  select/deselect/switch/outside taps, selected-goal task attachment, Enter/blur/whitespace handling,
  independent lists and append order, keyboard/mouse/synthetic-touch drag,
  continuous moon-mask animation, final moon geometry, and drag ancestor checks.
- `layout-matrix.html`: empty, short (2), and long (40) lists in Today, Later,
  and To Buy; portrait/landscape and smaller keyboard-sized viewports; scroll
  top/bottom; focused row visibility; simulated VisualViewport keyboard events;
  zero-task progress and browser reduced-motion preference.
- `diagnostic.html`: temporarily colors only the iframe document's html red,
  body green, root blue, and outer app wrapper magenta. No diagnostic colors
  are added to production styles.

## Black-band findings

The requested color test was first run after the inline rows and moon were
implemented, before changing the mobile height rules or theme metadata.
At 390x844, 844x390, 390x460, and 844x240, all four outer boxes reached the
viewport bottom. Inside the app frame, the bottom pixels were the navigation
footer's `rgb(5, 8, 14)` background through its transparent navigation element.
In landscape, magenta appeared beside the centered frame, as expected, rather
than as a strip underneath it. No short outer box or exposed black fallback
was reproduced. This does **not** identify the reported physical-phone band.

The follow-up audit found:

- No `100vh`; percentage viewport sizing was replaced with `100dvh` and nested
  flex sizing. The remaining `height: 100%` fills the decorative sky SVG inside
  its header and is intentionally not a viewport height.
- Root/body/app-frame backgrounds already use the same app background.
- `viewport-fit=cover`, bottom safe-area padding, and body overscroll suppression
  were already present and retained.
- HTML/PWA theme and manifest background colors were `#05080F`, while the actual
  app background is `#05080E`; metadata now matches. The one-channel difference
  is not evidence of the reported black band's cause.
- The old quick-add code/styles are gone and toast spacing no longer reserves
  its height. No remaining quick-add spacer was found.
- Short landscape heights did reproduce clipped add inputs because the fixed
  header consumed the list's space. In short or keyboard-reduced viewports the
  header now scrolls with the list. Normal-height layout is unchanged.

Headless virtual-time timers do not reliably advance compositor animations, so
moon checks explicitly inspect and seek the browser's actual CSS transition.
Keyboard and touch checks simulate browser events. These tests cannot validate
physical iOS keyboard behavior, Safari browser chrome, the home-indicator area,
or an installed iOS PWA. The affected phone/browser and browsing mode are still
needed to confirm the original band and finish device-specific verification.
