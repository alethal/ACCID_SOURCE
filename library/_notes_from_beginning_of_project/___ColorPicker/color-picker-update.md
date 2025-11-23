Love this direction. If the goal is “make any site recolorable from 6 core colors,” think in two tiers:

1. **Base tokens** (raw palette coming from your generator)
2. **Semantic tokens** (what the UI actually uses: primary, surface, text, border, ring, etc.).
    Your generator only needs to update base tokens; semantic tokens can map to them and keep your UI stable.

Here’s a solid, compact set that will cover 95% of UI needs without turning into token soup.

# 1) Base tokens (your 6 colors + scales)

I’d generate **3 shades** per color (100%, 75%, 50% lightness) and **auto “on” text** for contrast. Keep names deterministic.

```css
:root {
  /* Core 6 (from generator) */
  --c1: #FF0066;
  --c2: #FF6600;
  --c3: #66FF00;
  --c4: #00FF66;
  --c5: #0066FF;
  --c6: #6600FF;

  /* Shades (generator writes these as HSL lightness variants) */
  --c1-100: var(--c1);
  --c1-75:  #...; /* 75% brightness of c1 */
  --c1-50:  #...; /* 50% brightness of c1 */
  /* repeat for c2..c6 */

  /* Text-on-color (generator computes WCAG-friendly black/white for each) */
  --on-c1: #fff;
  --on-c2: #000;
  --on-c3: #000;
  --on-c4: #000;
  --on-c5: #fff;
  --on-c6: #fff;

  /* Translucent overlays (handy for hovers, focus rings, scrims) */
  --c1-a20: rgba(255,0,102,.20); /* 20% */
  --c1-a12: rgba(255,0,102,.12);
  /* repeat only where you’ll use them (often c1/c2 + neutral) */

  /* Neutral system (doesn’t change much; still configurable) */
  --neutral-0:  #ffffff;
  --neutral-50: #f7f7f8;
  --neutral-100:#eff1f3;
  --neutral-200:#e3e6ea;
  --neutral-300:#cfd5db;
  --neutral-400:#a9b2bc;
  --neutral-500:#7b8694;
  --neutral-600:#5a6470;
  --neutral-700:#404854;
  --neutral-800:#2b323b;
  --neutral-900:#151a1f;

  /* System status (map to your 6 or keep static) */
  --success: #18a957;
  --warning: #ffb020;
  --danger:  #e5484d;
  --info:    #2f7eea;

  --on-success: #fff;
  --on-warning: #000;
  --on-danger:  #fff;
  --on-info:    #fff;
}
```

> Your generator already knows HSL; have it compute `-75` and `-50` variants by lowering lightness (or using OKLCH if you want more perceptual consistency). Also have it compute the `--on-c*` values using your existing contrast function.

# 2) Semantic tokens (map once; rarely change)

These make the whole site “recolorable” without touching component CSS.

```css
:root {
  /* Brand choices (switch these to c2/c3/etc when theming) */
  --brand:       var(--c1);
  --brand-75:    var(--c1-75);
  --brand-50:    var(--c1-50);
  --on-brand:    var(--on-c1);

  /* Secondary/accent lanes */
  --accent:      var(--c5);
  --on-accent:   var(--on-c5);

  /* Surfaces & text */
  --bg:          var(--neutral-0);
  --surface:     var(--neutral-50);
  --surface-2:   var(--neutral-100);
  --elevated:    var(--neutral-0);
  --text:        var(--neutral-900);
  --text-dim:    var(--neutral-700);
  --text-inverse: #fff;

  /* Borders & outlines */
  --border:      var(--neutral-300);
  --border-strong: var(--neutral-400);
  --ring:        var(--brand);
  --ring-focus:  var(--c1-a20); /* nice soft brand-colored focus */

  /* States (hover/active/disabled) */
  --hover:       color-mix(in oklab, var(--brand) 85%, white);
  --active:      color-mix(in oklab, var(--brand) 85%, black);
  --disabled:    var(--neutral-300);
  --on-disabled: var(--neutral-600);

  /* Gradients (premade) */
  --grad-hero:   linear-gradient(135deg, var(--brand), var(--accent));
  --grad-subtle: linear-gradient(180deg, color-mix(in oklab, var(--brand) 12%, white), transparent);

  /* Shadows (consistent elevation) */
  --shadow-sm:  0 1px 2px rgba(0,0,0,.08);
  --shadow-md:  0 4px 10px rgba(0,0,0,.12);
  --shadow-lg:  0 12px 24px rgba(0,0,0,.18);

  /* Radii, spacing, and blur are not “colors” but keep themes looking cohesive */
  --radius-sm:  6px;
  --radius:     10px;
  --radius-lg:  16px;
  --border-w:   1px;

  --space-1: .25rem;
  --space-2: .5rem;
  --space-3: .75rem;
  --space-4: 1rem;

  --backdrop-blur: blur(10px);

  /* Selection, scrollbar, link */
  --selection-bg: var(--brand-75);
  --selection-fg: var(--on-brand);
  --link:         var(--brand);
  --link-hover:   var(--hover);
}
```

> If `color-mix()` isn’t available everywhere you deploy, have the generator precompute those mixed colors and write them as hex into variables like `--brand-hover`, `--brand-active`.

# 3) Dark mode override (optional but easy win)

Just remap semantic tokens; you don’t need a second palette.

```css
@media (prefers-color-scheme: dark) {
  :root {
    --bg:        var(--neutral-900);
    --surface:   var(--neutral-800);
    --surface-2: var(--neutral-700);
    --text:      var(--neutral-0);
    --text-dim:  var(--neutral-300);
    --border:    var(--neutral-700);
    --ring:      var(--brand-75);
    --selection-bg: var(--brand-50);
    --selection-fg: var(--on-brand);
    /* Optionally use --brand-50 as default brand in dark for lower glare */
  }
}
```

# 4) What your generator should write

- `--c1..--c6` from the final chosen palette
- `--c*-75`, `--c*-50` (lightness steps)
- `--on-c*` (black/white for contrast)
- Precomputed **mixes** if you want to avoid `color-mix()`
- Optional **alpha** variants where you actually use them (e.g., `--brand-a12`, `--brand-a20`)

Then (either once, or per-theme) set the **semantic** mapping:

```css
:root {
  --brand: var(--c1);
  --on-brand: var(--on-c1);
  --accent: var(--c5);
  --on-accent: var(--on-c5);
}
```

# 5) Quick usage examples

Buttons:

```css
.button {
  background: var(--brand);
  color: var(--on-brand);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  border: var(--border-w) solid transparent;
}
.button:hover { background: var(--hover); }
.button:active { background: var(--active); }
.button:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.button--secondary { background: var(--accent); color: var(--on-accent); }
```

Cards / surfaces:

```css
.card {
  background: var(--surface);
  color: var(--text);
  border: var(--border-w) solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
}
```

Borders:

```css
.input {
  background: var(--elevated);
  color: var(--text);
  border: var(--border-w) solid var(--border);
  border-radius: var(--radius);
}
.input:focus {
  border-color: var(--ring);
  box-shadow: 0 0 0 3px var(--ring-focus);
}
```

Hero gradient:

```css
.hero {
  background: var(--grad-hero);
  color: var(--on-brand);
}
```

Text selection & link:

```css
::selection { background: var(--selection-bg); color: var(--selection-fg); }
a { color: var(--link); }
a:hover { color: var(--link-hover); }
```

# 6) Minimal JS hook from your generator

You’re already setting `--color-*`. Add a tiny writer for the shade + contrast tokens:

```js
function setVar(name, value){ document.documentElement.style.setProperty(name, value); }

// For each chosen hex:
function writeColorSet(i, hex) {
  setVar(`--c${i}`, hex);

  // compute HSL and write 75/50 (your existing code can do this)
  const [h,s,l] = hexToHsl(hex);
  setVar(`--c${i}-75`, hslToHex(h, s, Math.min(100, l + 15))); // tweak to taste
  setVar(`--c${i}-50`, hslToHex(h, s, Math.min(100, l + 30)));

  // compute on-color (your current contrast logic)
  setVar(`--on-c${i}`, getReadableTextColor(hex)); // returns #000 or #fff
}

// After writing c1..c6, map semantic:
setVar('--brand', 'var(--c1)');
setVar('--on-brand', 'var(--on-c1)');
setVar('--accent', 'var(--c5)');
setVar('--on-accent', 'var(--on-c5)');
```

------

## TL;DR

- Yes: keep **6 colors** and generate **100/75/50** variants (that’s plenty).
- Add **on-color** text tokens for contrast.
- Provide a small **neutral** scale.
- Ship semantic tokens for **brand, accent, bg/surfaces, text, borders, ring, gradients, shadows, radii, selection, link**.
- Optional: **dark mode remap**.
- Your generator only needs to write the base tokens + a few helpers; the site reads **semantic tokens** so you can recolor without touching component CSS.