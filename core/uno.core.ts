// The core UnoCSS layer: the shortcut vocabulary the shipped blocks in core/blocks/ are written
// against, plus the brand-color → theme mapping. It lives in the PACKAGE, not in each client's
// uno.config.ts, so bumping the core dependency updates the shortcuts with the components that
// consume them. Before this, the set was copy-pasted into every client repo and drifted silently
// (a client's uno.config.ts and its core blocks could disagree about a width).
//
// Deliberately free of a `unocss` import: shortcuts are plain `Record<string, string>` and the
// theme is a plain object, so the package needs no new peer dependency and stays loadable from
// any config style. The site does the `defineConfig` call.
//
// Shared measures — the container widths and the section rhythm — read `--layout-*` tokens from
// core/styles/tokens.css, so one token override retunes every block at once. Per-block values
// (a radius, a shadow, a font size) are literals right here on purpose: they differ block by
// block, so a shared token would fit none of them. Either way a site overrides by redefining the
// shortcut key in its src/uno.ts (site keys win on collision) — no !important, ever.

/**
 * Palette keys the core shortcuts resolve as theme colors. UnoCSS emits NOTHING for an unknown
 * color name, so a key that reaches a shortcut without a value is a silently unstyled block
 * rather than an error - which is why this list exists and why resolveThemeColors checks against
 * it at build time.
 *
 * A site no longer has to DECLARE all of them: core ships a neutral value for every key (see
 * NEUTRAL_PALETTE_DEFAULTS), so `brand.colors` carries only what this brand wants to differ.
 */
export const REQUIRED_PALETTE_KEYS = [
  'primary',
  'primary-soft',
  'accent',
  'secondary',
  'body',
  'section-bg',
  'surface',
  'surface-alt',
  'surface-tint',
  'border',
  'heading',
  'eyebrow',
  'muted',
  'text-primary',
  'text-secondary',
  'button-primary',
  'button-primary-text',
  'button-secondary',
  'button-secondary-text',
] as const

/**
 * A complete, deliberately neutral value for every REQUIRED_PALETTE_KEYS entry.
 *
 * These are the values the reference site used to spell out in its own cms.config.ts, moved here
 * unchanged (dashboard #1195): they were already chosen to carry no brand - "a client's brand must
 * never leak in here", as that file put it - so they are exactly what a site with no opinion
 * should get. Nothing renders differently because of the move.
 *
 * A site overrides any subset in `brand.colors`, and the CMS sets nine of them per client at
 * build time (Layout.astro emits `--color-*` from /api/branding, which wins over the theme value).
 * So this is the bottom rung of three, not a design decision imposed on anyone.
 *
 * TWO ENTRIES ARE A `var()` CHAIN, NOT A HEX (dashboard#1941). `heading` and `eyebrow` are roles
 * the CMS has no branding field for, so before this they painted the neutral `#151516` / `#3b5aff`
 * on every client site whatever that client's brand was - measured on allteck, whose branding says
 * `#080808`: every heading off by a shade nobody could see, and every eyebrow across twelve blocks
 * core's neutral BLUE, which reads as a deliberate accent. There was no MCP call that could fix it;
 * the only route was hand-writing the key into that repo's cms.config.ts and opening a PR.
 *
 * Deriving them here rather than in Layout.astro is what makes the fix reach the fleet. Both
 * consumers of this record put its values straight into a CSS value slot - `resolveThemeColors`
 * wraps each as `var(--color-<key>, <value>)`, and Layout.astro spreads the record into the `:root`
 * block it emits - so a `var()` chain resolves at use time against `--color-text-primary` /
 * `--color-primary`, which that SAME `:root` block already carries from /api/branding. Layout.astro
 * is a per-site file (core ships no layout, and "Update starter" bumps the package pin rather than
 * syncing files), so a derivation written there would fix newly provisioned repos only; written
 * here it travels to every client on a core release + pin bump, with no per-repo edit.
 *
 * The precedence above is unchanged: a site's own `brand.colors` hex and a CMS branding override
 * both REPLACE the key in the merge, so a repo that hand-wrote `heading` as a workaround keeps its
 * value and can drop it later. Band scopes are unaffected too - `.section-band.is-dark` and
 * `.surface-light` redefine both roles at a more specific selector (core/styles/tokens.css), so the
 * inverted-band contrast work from #1693 still wins. The inner hex keeps the chain valid where no
 * `:root` block was emitted at all.
 *
 * The other eight roles the CMS still cannot reach - `surface`, `surface-alt`, `surface-tint`,
 * `section-bg`, `border`, `muted`, `body`, `primary-soft` - are unchanged here: they need branding
 * fields, which is a dashboard-side change, not a default.
 */
export const NEUTRAL_PALETTE_DEFAULTS: Record<(typeof REQUIRED_PALETTE_KEYS)[number], string> = {
  primary: '#3b5aff',
  'primary-soft': '#8296ff',
  accent: '#ff5c21',
  secondary: '#101841',
  body: '#ffffff',
  'section-bg': '#f3f7fb',
  surface: '#ffffff',
  'surface-alt': '#f5f6f8',
  'surface-tint': '#eceff5',
  border: '#e3e5ea',
  // Derived, not neutral - see the note above. The hex each falls back to is the neutral this
  // entry used to be, so a site with no branding at all renders exactly as it did.
  heading: 'var(--color-text-primary, #151516)',
  eyebrow: 'var(--color-primary, #3b5aff)',
  muted: '#757575',
  'text-primary': '#151516',
  'text-secondary': '#4a4a57',
  'button-primary': '#3b5aff',
  'button-primary-text': '#ffffff',
  'button-secondary': '#101841',
  'button-secondary-text': '#ffffff',
}

/**
 * Shortcuts covering exactly the blocks shipped in core/blocks/. A site adding its own block types
 * adds its own shortcuts alongside these — spread AFTER this set so its keys win — and never edits
 * this one.
 */
export const coreShortcuts: Record<string, string> = {
  // ── Containers ──────────────────────────────────────────────────────────────
  // The only place in core allowed to set a max-width. A section is full-bleed (background +
  // vertical rhythm) and delegates its measure to an inner element carrying one of these.
  'container-global': 'w-[90%] max-w-[var(--layout-container)] mx-auto',
  'container-wide': 'w-[90%] max-w-[var(--layout-container-wide)] mx-auto',
  'container-narrow': 'w-[90%] max-w-[var(--layout-container-narrow)] mx-auto',
  'container-prose': 'w-[90%] max-w-[var(--layout-container-prose)] mx-auto',
  // Vertical rhythm between sections.
  'section-y': 'py-[var(--layout-space-y)]',
  // The site's display face, set by `--font-primary` in the site's stylesheet. The explicit
  // `inherit` fallback keeps the declaration valid on a site that defines no brand font.
  'font-brand': '[font-family:var(--font-primary,inherit)]',

  // ── Shared typography primitives ────────────────────────────────────────────
  // ONE eyebrow treatment for every block. The same semantic label used to have five different
  // looks in core — 20px/normal (`section-eyebrow`, 10 blocks), 13px/bold (`faq-eyebrow`),
  // 14px/semibold (`cta-eyebrow`), a 12px chip (`promo-split-eyebrow`) and a hardcoded copy in
  // CtaBanner's markup. Blocks now compose this and add only their own spacing or panel color, so
  // a site retunes every eyebrow on the page by redefining this one key.
  eyebrow: '[font-size:calc(13px*var(--type-scale,1))] font-bold uppercase tracking-[0.08em] text-eyebrow',
  // Resetting a <ul>/<ol> that is only there for semantics, and a centred row of buttons — both
  // appeared verbatim in three blocks each before being named here.
  'list-reset': 'list-none p-0 m-0',
  'actions-row': 'flex flex-wrap justify-center gap-4',

  // ── Section bands (the shared `background` select) ──────────────────────────
  // Every block carrying the `background` field emits `section-band` plus one modifier from
  // lib/background.ts (`is-light` / `is-muted` / `is-tint` / `is-brand` / `is-dark`; `default`
  // emits nothing).
  // Six blocks used to drop the value on the floor — an editor picked "Dark", the panel saved it
  // and the page rendered white (#1498).
  //
  // The FILL lives here rather than in a stylesheet because it competes with plain utilities a
  // section shortcut may already carry (`section-pricing-table` has `bg-section-bg`): a Uno
  // utility is unlayered, so an `@layer core` rule could never win. The `[&.is-x]:` compound is
  // one specificity step above the utility, which is what makes it stick — the form
  // `section-pricing-table` already proved. The text-ROLE tokens are the other half and live in
  // core/styles/tokens.css, where nothing competes with them.
  //
  // Every value is a `--band-*` token with a neutral fallback — bar the brand band's fill, which is
  // the palette's own `primary` — so a site retunes a band by declaring a custom property (seam 2)
  // or by redefining this one key (seam 1). Core carries no brand values: `is-brand` pairs `primary`
  // with the color a client already maintains for text on it (`button-primary-text`, the default
  // behind `--band-brand-text`) rather than assuming white over an unknown brand.
  //
  // `is-tint` is the brand WASH and `is-brand` the brand SOLID — the distinction dashboard#1940
  // exists for. The tint sets a fill and NOTHING else: no `color`, and no role re-mapping in
  // tokens.css either, because `--band-tint-bg` is mixed towards `--color-surface` and therefore
  // lands on the page's own side of the theme, where the light roles already read. Inverting a band
  // is what `is-dark` and `is-brand` are for.
  //
  // Written as arbitrary PROPERTIES (`[background-color:…]`) rather than arbitrary values
  // (`bg-[…]`): `text-[var(--x)]` is ambiguous — UnoCSS has to guess color vs font-size from the
  // bracket — and guessing wrong here is exactly the silent-no-op failure this change exists to
  // remove. `font-brand` already ships in this form.
  'section-band':
    '[&.is-light]:[background-color:var(--band-light-bg,#fff)] ' +
    '[&.is-muted]:[background-color:var(--band-muted-bg,#f2f2f2)] ' +
    '[&.is-tint]:[background-color:var(--band-tint-bg,#f5f6f8)] ' +
    '[&.is-brand]:bg-primary [&.is-brand]:[color:var(--band-brand-text,#fff)] ' +
    '[&.is-dark]:[background-color:var(--band-dark-bg,#000)] [&.is-dark]:[color:var(--band-dark-text,#fff)] ' +
    // The shared `text_size` select rides on this shortcut for the same reason it rides on the
    // `background` one: the same blocks carry both, `section-band` is already written out in every
    // one of their templates, and a second shortcut would be one more literal each of them could
    // forget (see lib/textSize.ts). Each step sets `--type-scale`, which every core font size
    // multiplies by (`calc(14px*var(--type-scale,1))`, enforced by verify:core-styles check 8), and
    // scales the section's own inherited size too, so text that sets no size of its own follows.
    // Nothing is emitted for `default`, so an unsized block is untouched.
    '[&.is-size-sm]:[--type-scale:0.9] [&.is-size-sm]:[font-size:calc(1em*0.9)] ' +
    '[&.is-size-lg]:[--type-scale:1.15] [&.is-size-lg]:[font-size:calc(1em*1.15)] ' +
    '[&.is-size-xl]:[--type-scale:1.3] [&.is-size-xl]:[font-size:calc(1em*1.3)]',

  // ── Section header alignment (the shared `align` select) ────────────────────
  // The `is-align-left` / `is-align-center` modifiers from lib/align.ts (`default` emits
  // nothing). Seven blocks declare the field and NONE of them read it — an editor picked
  // "Centered", the panel saved it and the page was unchanged (#1643), the same silent no-op
  // `background` was until #1498.
  //
  // SELF-TARGETING, unlike `section-band`. The band paints the element it sits on, so one
  // modifier on the <section> is the whole rule; alignment moves a cluster INSIDE the section,
  // and writing that as `[&.is-align-left_.section-header]:` on the section would make every
  // rule a descendant selector — which also reaches a nested block's header, where a hero
  // aligned one way and a block inside it aligned the other resolve by source order rather than
  // by which one the editor set. So the modifier goes on the aligned element itself, and these
  // three keys say which axis that element aligns on:
  //
  //   align-text    a text box            → text-align, inherited by the eyebrow/heading/intro
  //   align-column  a flex COLUMN         → align-items (its children's horizontal position)
  //   align-row     a flex ROW            → justify-content (ditto, main axis)
  //
  // Three keys and not one, because a flex column and a flex row put the horizontal axis in
  // different properties: `justify-center` on a column distributes VERTICALLY, and `items-start`
  // on a button row would stop the buttons stretching to a shared height. A single bundle would
  // quietly do both wherever it landed.
  //
  // `[&.is-align-x]:` compounds rather than plain utilities — and NOT for the reason `section-band`
  // gives. Specificity is not what is load-bearing here: UnoCSS puts shortcuts in a layer at -10
  // and utilities at 0 (`DEFAULT_LAYERS` in @unocss/core), so a bare `text-left` would already beat
  // the `text-center` these elements carry from their own shortcut. The cascade is not the problem.
  //
  // EXTRACTION is. UnoCSS emits a rule only for a class name it finds in scanned source, and the
  // extractor does not reach `lib/*.ts`. Measured on this tree: a utility name added to
  // `lib/align.ts` generated no CSS, while the same name in a `.astro` class attribute did. So the
  // obvious simplification — have `alignClass()` return `text-center` / `justify-start` outright —
  // puts a class in the HTML that nothing styles. `justify-start` is the case that bites: it occurs
  // in no `.astro` file anywhere, so a left-aligned hero would keep its buttons centred, silently,
  // which is the defect #1643 existed to remove.
  //
  // The split is the fix. What gets extracted is the KEY below (`align-text`), carried as a literal
  // by the components; the `is-align-*` half never needs extracting, because these definitions bake
  // it into the generated selector. A `safelist` is the other way to make the names reachable, and
  // was rejected for being a hand-maintained list that drifts out of step with the renderers in
  // silence — the same failure wearing a different hat.
  //
  // `packages/cms-starter-core/tests/align.test.ts` generates CSS from the three keys ALONE and
  // asserts all six rules come out, so this cannot be simplified back without a red test.
  'align-text': '[&.is-align-left]:text-left [&.is-align-center]:text-center',
  'align-column': '[&.is-align-left]:items-start [&.is-align-center]:items-center',
  'align-row': '[&.is-align-left]:justify-start [&.is-align-center]:justify-center',

  // ── Section reveal (the shared `reveal` select) ─────────────────────────────
  // The `is-reveal` / `is-reveal-off` modifiers from lib/reveal.ts (`default` emits nothing).
  // EIGHT blocks declared the field and none of them read it — an editor picked "Fade in on
  // scroll", the panel saved it and the page was unchanged (#1985), the third instance of the
  // silent no-op `background` was until #1498 and `align` until #1643.
  //
  // SELF-TARGETING like the align keys, and carried as the literal key `section-reveal` by each
  // block's <section> for the same extraction reason spelled out above: UnoCSS does not scan
  // `lib/*.ts`, so what has to appear in a `.astro` class attribute is this KEY. The `is-reveal*`
  // half never needs extracting — these definitions bake it into the generated selector.
  //
  // `is-reveal` on its own paints NOTHING. It is a marker the observer in core/SectionReveal.astro
  // selects on, and the hidden state arrives only as `is-reveal-armed`, which that script is the
  // sole writer of. A section whose JS never ran therefore looks exactly like one that was never
  // revealing, instead of being invisible forever.
  //
  // Only `is-revealed` carries a transition. CSS takes the transition from the AFTER-change style,
  // so removing `is-reveal-armed` and adding `is-revealed` together animates opacity and transform
  // in — while ARMING, which adds a class with no transition on it, is instant and cannot be seen
  // as a fade-out. Putting the transition on `is-reveal` instead would do exactly that.
  //
  // `is-reveal-off` pins the end state. Core animates nothing by default, so it suppresses nothing
  // here yet; it is the value's hook, and a site that reveals these bands from its own CSS gets
  // "not this section" for free by respecting it rather than inventing a second spelling.
  //
  // OPACITY ONLY, no `translate-y-0`. Nothing ever translates a section that is not armed, so the
  // identity transform had nothing to undo — and it is not free: any `transform`, even at identity,
  // makes the element a stacking context and a containing block for `position: fixed` descendants.
  // That would leave the value meaning "No animation" as the one that quietly changes the band's
  // layout semantics while `default` leaves them alone, inside bands whose consumers are client
  // sites writing their own CSS.
  'section-reveal':
    '[&.is-reveal-armed]:opacity-0 [&.is-reveal-armed]:translate-y-6 ' +
    '[&.is-revealed]:opacity-100 [&.is-revealed]:translate-y-0 ' +
    '[&.is-revealed]:transition-[opacity,transform] [&.is-revealed]:duration-700 ' +
    '[&.is-revealed]:ease-out [&.is-revealed]:motion-reduce:transition-none ' +
    '[&.is-reveal-off]:opacity-100 [&.is-reveal-off]:transition-none',

  // ── Hero block ──────────────────────────────────────────────────────────
  // Hero used to nest three arbitrary measures (1080 / 1040 / 990) inside each other. One
  // container is enough: the inner rows sit inside it and centre their own content.
  'container-hero': 'container-global pt-[100px]',
  // `isolate` establishes a stacking context: without it, the `-z-1` background layer in
  // HeroBackground.astro (or a site's own override, e.g. a video background) escapes to the
  // nearest ancestor stacking context and paints BEFORE this section's own background, so an
  // opaque `section-band` hero background hides it completely (dashboard#2136).
  'section-hero': 'relative isolate overflow-hidden bg-transparent',
  'hero-wrapper': 'flex flex-col items-stretch pb-12 pt-[60px]',
  'hero-col': 'flex flex-col items-stretch text-center gap-8',
  'hero-text': 'flex flex-col items-center gap-3',
  'hero-ctas': 'actions-row',
  // The CTA card (dashboard#1711, renamed from `advisor_*`): a picture, a strong line and a
  // quiet one, standing in the CTA row beside the buttons. Usually the person to talk to — the
  // shortcut names stopped saying so when the fields did, because the same pill carries a partner
  // mark or a badge just as well. Structure only, in core's own tokens: a site that wants the
  // redesign's dark-hero variant redefines these five keys, the primary styling seam.
  //
  // Deliberately shaped like `team-photo` / `team-name` / `team-role` below rather than a second
  // vocabulary: a picture over two lines of text is the same thing in both places, and the
  // `[&_img]` pattern is what makes the photo fill a round frame whatever its aspect.
  'hero-cta-card':
    'inline-flex items-center gap-3 no-underline ' +
    'rounded-full border border-solid border-border p-[6px] pr-6 ' +
    'transition-colors duration-300 hover:bg-section-bg',
  'hero-cta-card-photo':
    'flex items-center justify-center shrink-0 w-10 h-10 rounded-full overflow-hidden bg-section-bg ' +
    '[&_img]:block [&_img]:w-full [&_img]:h-full [&_img]:object-cover',
  'hero-cta-card-text': 'flex flex-col text-left leading-[1.25]',
  'hero-cta-card-title': 'font-bold [font-size:calc(14px*var(--type-scale,1))] text-text-primary',
  'hero-cta-card-subtitle': '[font-size:calc(12px*var(--type-scale,1))] text-text-secondary',
  // The reassurance line under the buttons ("100% free, no credit card required") — its own field
  // precisely so it sits BELOW the CTA rather than in the subheading above it (dashboard#1354).
  'hero-cta-note': '[font-size:calc(14px*var(--type-scale,1))] text-muted m-0',
  // Retained for CLIENT OVERRIDES only: core's own hero stopped emitting these when the
  // reference site's hardcoded animations came out of it. diligently.pl's Hero override still
  // uses both, so deleting them here would silently restyle that site on its next core bump.
  // They come out together with a core-owned Lottie component (dashboard#1647).
  'buttons-lottie-group': 'flex flex-row justify-between items-center self-stretch gap-4 max-md:justify-center',
  // Hidden until the animation loads (see the reveal listeners in the component). The 220x220 box
  // stays reserved so revealing shifts nothing, and lottie-player's error-emoji fallback stays
  // suppressed when the /documents/*.json assets are absent.
  'image-hero-lottie':
    'flex-none w-[220px] h-[220px] self-start max-md:hidden ' +
    'opacity-0 transition-opacity duration-300 [&.is-loaded]:opacity-100',
  // Multi-column hero — structure only. Whatever a column holds (an image, a form, buttons) brings
  // its own styling. `flex-[1_1_0]` so the inline flex-grow from the layout token decides the split;
  // without the 0 basis the tracks would size to their content first. The stack breakpoint is Uno's
  // `lg` rather than the 991px this inherited from a Webflow export.
  'hero-2col': 'flex flex-row items-center justify-center gap-10 pt-[5vh] pb-[10vh] ' + 'max-lg:flex-col max-lg:gap-12',
  // `-own` / `-track` rather than `-left` / `-right` (dashboard#1632): the hero's own text is a
  // track the editor MOVES, so a positional name would be wrong for every mirrored hero.
  //
  // `max-lg:order-first` is the one thing the desktop order does not decide. On a phone the row
  // stacks, and the heading is the page `<h1>` — a mirrored hero that pushed a form above it
  // would read as a form with a caption. Desktop order is authored; phone order is not.
  'hero-2col-own': 'flex-[1_1_0] text-center max-lg:w-full max-lg:order-first',
  'hero-2col-track': 'flex-[1_1_0] min-w-0 max-lg:w-full',

  // The hero's own background photo (dashboard#1925), positioned exactly like `carousel-bg`
  // below — both are a full-bleed picture sitting behind a section's content. No scrim rule
  // ships alongside it: `section-hero.has-bg` (see HeroBackground.astro) is the seam a SITE
  // styles for contrast, crop or a minimum height; core only positions the pixels.
  'hero-bg': 'absolute inset-0 w-full h-full object-cover',

  // ── Buttons (button_group block + shared CTAs) ─────────────────────────────
  'btn-primary':
    'inline-flex items-center justify-center gap-2 ' +
    'bg-button-primary text-button-primary-text border-[3px] border-solid border-button-primary rounded-[8px] ' +
    'px-7 py-4 font-bold [font-size:calc(20px*var(--type-scale,1))] leading-6 tracking-[0.01em] ' +
    'no-underline cursor-pointer select-none ' +
    'transition-colors duration-300 ' +
    'hover:bg-transparent hover:text-button-primary',

  'btn-outline':
    'inline-flex items-center justify-center gap-2 ' +
    'bg-transparent text-button-primary border-[3px] border-solid border-button-primary rounded-[8px] ' +
    'px-7 py-4 font-bold [font-size:calc(20px*var(--type-scale,1))] leading-6 tracking-[0.01em] ' +
    'no-underline cursor-pointer select-none ' +
    'transition-colors duration-500 ' +
    'hover:bg-button-primary hover:text-button-primary-text',

  'btn-secondary':
    'inline-flex items-center justify-center gap-2 ' +
    'bg-button-secondary text-button-secondary-text border-[3px] border-solid border-button-secondary rounded-[8px] ' +
    'px-7 py-4 font-bold [font-size:calc(20px*var(--type-scale,1))] leading-6 tracking-[0.01em] ' +
    'no-underline cursor-pointer select-none ' +
    'transition-colors duration-300 ' +
    'hover:bg-transparent hover:text-button-secondary',

  'btn-white':
    'inline-flex items-center justify-center ' +
    'bg-white text-black border-[3px] border-solid border-white rounded-[8px] ' +
    'px-7 py-4 font-bold [font-size:calc(16px*var(--type-scale,1))] leading-6 tracking-[0.01em] ' +
    'no-underline cursor-pointer select-none ' +
    'transition-colors duration-500 ' +
    'hover:bg-transparent hover:text-white',

  // ── Navbar CTAs ────────────────────────────────────────────────────────────
  'navbar-cta-primary':
    'inline-flex items-center justify-center gap-2 ' +
    'bg-button-primary text-button-primary-text rounded-[8px] px-4 py-2 ' +
    'font-bold no-underline cursor-pointer select-none ' +
    'transition-opacity duration-300 hover:opacity-90',
  'navbar-cta-secondary':
    'inline-flex items-center justify-center gap-2 ' +
    'bg-button-secondary text-button-secondary-text rounded-[8px] px-4 py-2 ' +
    'font-bold no-underline cursor-pointer select-none ' +
    'transition-opacity duration-300 hover:opacity-90',

  // ── Image block ───────────────────────────────────────────────────────────
  'section-image': 'py-8 container-narrow',

  // ── Button group block ─────────────────────────────────────────────────────
  'section-buttons': 'py-8 container-narrow actions-row',

  // Social links (dashboard: social-links-block) - a row of profile anchors in the content flow,
  // start-aligned like body copy rather than centred like the CTA row above: it usually sits
  // beside a contact block or under a heading, not on its own between sections. The glyph takes
  // `currentColor`, so the anchor's colour IS the icon's; hover and focus move both to the brand.
  // The three variants share one paint - only the label's visibility differs, which the markup
  // decides with `sr-only` - so a client restyles them apart via `[data-variant=...]`.
  'social-links': 'py-4 container-narrow',
  'social-links-list': 'list-reset flex flex-wrap items-center gap-4',
  'social-link':
    'inline-flex items-center gap-2 text-text-primary no-underline transition-colors ' +
    'hover:text-primary focus-visible:text-primary focus-visible:outline focus-visible:outline-2 ' +
    'focus-visible:outline-offset-2 focus-visible:outline-primary',
  'social-link-icon': 'w-6 h-6 shrink-0',
  'social-link-label': '[font-size:calc(15px*var(--type-scale,1))] leading-[1.4]',

  // ── Rich content block ───────────────────────────────────────────────────────
  // THE PAIR IS THE RULE, and every caller has to honour both halves: `section-content` is a
  // full-bleed band carrying vertical rhythm and NO measure, and the measure goes on an inner
  // `content-inner`. v0.3.0 moved it here from the band ("`section-content` | No longer carries the
  // container; the measure moved to `content-inner`") and migrated RichContent; Heading, Paragraph
  // and the starter's two page types were left putting their content straight inside the band, so
  // their text ran edge to edge on any site whose stylesheet had no opinion (dashboard#1852). Put
  // the container back on `section-content` and RichContent double-nests at 90% of 90%, and a band
  // background stops being full-bleed — which is why the fix is at the call sites, not here.
  'section-content': 'section-y',
  'content-inner': 'container-narrow',

  // ── Custom HTML block ───────────────────────────────────────────────────────
  // The `full_width` variant skips this and bleeds edge to edge. This replaced an inline style
  // built from `cmsConfig.layout.containerWidth` — the one place a width bypassed the Uno layer.
  'custom-html-inner': 'container-global',
  // The eyebrow this block's own panel description has always promised, rendered from dashboard#1693.
  // It reuses `section-eyebrow` rather than restating the treatment, and adds the ONE thing that
  // does not carry over: SectionHeader spaces its eyebrow with `gap-2` on a flex column, and
  // RichContent's `.content-inner` is plain block flow, where `rich-heading` has a bottom margin
  // and no top one — so without this the label would sit flush against the heading.
  'rich-eyebrow': 'section-eyebrow mb-2',
  'rich-heading': '[font-size:calc(40px*var(--type-scale,1))] font-bold leading-[1.2] mb-6',
  // `[&_a]:underline` (dashboard#1952): global.css's `a { color: inherit }` (dashboard#1847) left a
  // link the client authors in here — the one anchor core does not already style — indistinguishable
  // from the running text around it, failing WCAG 1.4.1 (colour is not even in play; there was none
  // to begin with). The conservative fix: restore the underline and nothing else. No colour token —
  // `link-inline`/`quote-source-link`/the footer already spell out a brand colour where one is
  // wanted, and picking one here is a design call this shortcut has no basis to make on its own.
  'rich-body':
    '[font-size:calc(18px*var(--type-scale,1))] font-normal leading-[1.7] text-text-secondary [&_p]:mb-4 [&_p:last-child]:mb-0 [&_img]:max-w-full [&_img]:h-auto [&_a]:underline',

  // ── Paragraph block: the `variant` select ───────────────────────────────────
  // The `is-note` modifier from lib/variant.ts (`default` emits nothing). `paragraph` declared the
  // field and no renderer read it, so "Note" was a control that changed nothing (dashboard#1693) —
  // the same silent no-op `background` was until #1498 and `align` until #1643. smbp forked the
  // whole component to get this one class.
  //
  // SELF-TARGETING and compound, like the `align-*` keys and for the same mechanism: what the
  // extractor sees is this KEY, carried as a literal in Paragraph.astro's template, while the
  // `is-note` half never needs extracting because the definition below bakes it into the generated
  // selector. `variantClass()` lives in lib/, which UnoCSS does not scan — so a bare utility
  // returned from there would be a class nothing styles.
  //
  // The values are core's own neutral tokens (`surface-alt` over `surface`, the same nesting
  // `cookie-consent__panel` uses; `p-6` + `rounded-[12px]` as on `features-card`) — a visible box
  // rather than an empty hook, because a note that looks like running prose on any site that has
  // not styled it is exactly the dead control this key exists to end. NOT a new `--note-*` token
  // namespace: core/styles/tokens.css calls `--band-*` "the one exception, and a narrow one", so a
  // site retunes this by redefining the key (styling-contract seam 1).
  //
  // `border` is paired with `border-solid` deliberately: browsers default `border-style` to `none`,
  // which collapses the width to 0 and paints no border at all.
  'paragraph-variant':
    '[&.is-note]:bg-surface-alt [&.is-note]:border [&.is-note]:border-solid [&.is-note]:border-border ' +
    '[&.is-note]:rounded-[12px] [&.is-note]:p-6',

  // ── Features block ───────────────────────────────────────────────────────
  // A grid of numbered step cards at the content width (#2511). It used to be a 720px single
  // column with the cards alternating sides (`features-card-top`/`-bottom` = `self-start`/
  // `self-end`): tall, hard to scan, and redrawn as a grid by nearly every site that used it
  // (rocksoft, kwalitet-pl, allteck, raw-operations each undid it in their own layer). The grid is
  // the default now, so a site keeps a zigzag or a timeline only as a deliberate custom section.
  //
  // `features-card-top`/`-bottom` stay as keys and in the markup: they are a seam sites style
  // against (core-styling-seams), and `self-stretch` is what a grid item wants anyway, so cards in
  // one row share a height. The badge takes the brand accent; it renders only when the step has a
  // number (Features.astro), so an unnumbered step no longer shows an empty square.
  'section-features': 'section-y',
  'features-inner': 'container-global',
  'features-component': 'flex flex-col gap-10 w-full',
  'features-steps': 'grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-5',
  'features-card': 'flex flex-col items-start gap-4 p-6 h-full bg-surface rounded-[12px]',
  'features-card-top': 'self-stretch',
  'features-card-bottom': 'self-stretch',
  'features-number-badge': 'flex items-center justify-center shrink-0 w-12 h-12 bg-accent rounded-[8px]',

  // ── FAQ block ───────────────────────────────────────────────────────────────
  // A single-open accordion, or the same cards always open (`faq-item-static`, at the end of this
  // group). Full content width, like every other section: the smbp design pins
  // FAQ at the same measure as its neighbours and the question list at `max-width: none`
  // (smbp-preview.dc.html:296/305). A site wanting a reading measure remaps `faq-inner` to
  // `container-prose`. Only the parts no utility can express (::marker, the <details> open state,
  // keyframes) stay in the component's scoped CSS.
  'section-faq': 'section-y',
  'faq-inner': 'container-global',
  'faq-header': 'mb-7',
  // With a CTA the heading block and the link sit on one baseline-aligned row, wrapping on narrow
  // viewports; without one the row is a plain block and changes nothing.
  'faq-header-row': 'flex flex-wrap items-end justify-between gap-4',
  // A quiet pill: this is the way out for someone the answers did not help, not the section's
  // primary action. A site that wants its own button remaps this one key.
  'faq-action':
    'inline-flex items-center gap-2 shrink-0 whitespace-nowrap no-underline cursor-pointer ' +
    'rounded-full border border-solid border-border px-[18px] py-[10px] ' +
    'bg-surface text-heading font-semibold [font-size:calc(14px*var(--type-scale,1))] ' +
    'transition-colors hover:border-primary hover:text-primary',
  'faq-eyebrow': 'eyebrow m-0 mb-[0.6rem]',
  'faq-heading':
    'm-0 font-brand font-bold [font-size:calc(32px*var(--type-scale,1))] leading-[1.15] tracking-[-0.02em] text-heading',
  'faq-intro': 'mt-2 mb-0 max-w-[60ch] [font-size:calc(16px*var(--type-scale,1))] leading-[1.5] text-muted',
  'faq-list': 'flex flex-col gap-3 list-reset',
  'faq-item':
    'bg-surface border border-solid border-border rounded-[16px] overflow-hidden ' +
    'shadow-[0_4px_16px_rgb(0_0_0_/_4%)] transition-colors duration-200 hover:border-primary-soft',
  'faq-summary':
    'flex items-center gap-[1.1rem] px-6 py-5 cursor-pointer list-none ' +
    'transition-colors duration-150 hover:bg-surface-alt',
  'faq-question':
    'flex-1 min-w-0 font-brand font-semibold [font-size:calc(17px*var(--type-scale,1))] leading-[1.35] text-heading',
  'faq-chevron':
    'flex items-center justify-center shrink-0 w-[34px] h-[34px] rounded-full ' +
    'bg-surface-tint text-primary transition-transform duration-200 motion-reduce:transition-none',
  // The hairline above the answer is a ::before rather than a border so it can be inset from the
  // padding edge; `animate-*` carries the reveal, disabled under reduced motion.
  'faq-answer-wrap':
    'pt-1 px-6 pb-[22px] before:content-[""] before:block before:h-px before:mb-4 before:bg-border ' +
    'motion-reduce:animate-none',
  // `[&_a]:underline` (dashboard#1952 follow-up): `item.answer` is CMS rich text — the same
  // `RichText`/`set:html` path as `rich-body` above, and the same WCAG 1.4.1 gap without it.
  'faq-answer':
    '[font-size:calc(15.5px*var(--type-scale,1))] leading-[1.7] max-w-[74ch] text-text-secondary [&_a]:underline',
  // The `list` layout adds ONE key, worn alongside `faq-item` — it is the same card, minus the
  // disclosure. Deliberately not a second card definition: a site that remaps `faq-item`,
  // `faq-question` or `faq-answer` (most do) must not have to discover a parallel set of keys to
  // keep the two layouts looking alike. All this adds is what the summary and answer-wrap were
  // providing in the accordion — the padding, and the gap between question and answer.
  'faq-item-static': 'flex flex-col gap-[0.6rem] px-6 py-5',

  // ── Columns block ───────────────────────────────────────────────────────────
  // The container sits on the grid (the inner element), not on the <section>. Tracks come from
  // block data through the inline `--cols` custom property; below `md` they collapse to one column
  // in authoring order.
  //
  // The measure is a property with the page container as its fallback, so the block's `width`
  // setting can narrow the row to the prose band from the component's inline style — swapping
  // `container-global` for `container-prose` would put two `max-w-[…]` utilities on one element
  // and leave the winner to emission order.
  'section-columns': 'py-8',
  'columns-grid':
    'w-[90%] max-w-[var(--columns-measure,var(--layout-container))] mx-auto ' +
    'grid gap-8 items-start grid-cols-[var(--cols)] max-md:grid-cols-1',
  // `mobile_reverse`, applied only while the row is stacked. The per-column `--col-order` comes
  // from the component; above `md` this never applies, so grid placement stays in authoring order.
  'columns-reverse-mobile': 'max-md:[&>*]:[order:var(--col-order)]',

  // ── Testimonials block ──────────────────────────────────────────────────────
  // Stacked cards at a reading measure are the default; `.is-slider` on the wrapper switches the
  // same markup into a sliding track, and `.is-row` into a wrapping side-by-side row. Both
  // switches ride `[.is-x_&]:` variants so the whole block stays in this file — the ancestor
  // class is set by the renderer, not by a stylesheet.
  //
  // Unlike the cards block below, core DOES paint these two — that is this block's own recorded
  // decision, and the `[.is-x_&]:` compound inside a real key is the one legal way to do it (see
  // the Cards note: a bare `is-row` KEY would be a class name mapping to nothing, the #1035
  // silence). `row` sat in the schema with no rule here at all until #1850, which is exactly the
  // shape that note warns about, arrived at from the other side.
  'testimonial-mask': '[.is-slider_&]:overflow-hidden [.is-slider_&]:w-[88%] [.is-slider_&]:mx-auto',
  // `.is-row` drops the prose cap the stacked default sits on — a row of four at a reading
  // measure is the bug it was reported as — and switches the track to an AUTO-FIT GRID, the same
  // shape `cards-grid` below uses for the same problem.
  //
  // Grid rather than `flex-wrap` + a slide basis (the first cut of #1850): a growing flex item has
  // no cap, so on any viewport where the four the issue was filed for do NOT fit — 1152px of
  // container at the 1280px laptop width holds three — the wrapped orphan stretches to the full
  // row and sits as one 1152px slab under three 368px cards. An auto-fit track keeps every column
  // an equal `1fr`, so a partly-filled last line stays card-sized. Still no media query and no
  // item count anywhere in the CSS: the column count falls out of the container width against the
  // per-block minimum below. (A row of ONE is still one full-width card — `auto-fit` collapses the
  // empty tracks — which is the render Testimonials.astro documents for that choice.)
  //
  // The `280px` minimum is a per-block literal, like `cards-grid`'s `minmax(240px,1fr)`: it is the
  // width below which a quote plus its attribution stops reading as a card, which differs block by
  // block, so a shared token would fit neither.
  'testimonial-track':
    'mx-auto w-full max-w-[var(--layout-container-prose)] flex flex-col gap-6 ' +
    '[.is-slider_&]:flex-row [.is-slider_&]:gap-0 [.is-slider_&]:max-w-none ' +
    '[.is-slider_&]:transition-transform [.is-slider_&]:duration-500 ' +
    '[.is-row_&]:grid [.is-row_&]:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] [.is-row_&]:max-w-none',
  // The row adds nothing here: an auto-fit grid sizes its own children, so a slide needs no width,
  // no basis and no `grow`. Only the slider's fixed-width track does.
  'testimonial-slide': '[.is-slider_&]:w-full [.is-slider_&]:shrink-0',

  // ── Carousel block ──────────────────────────────────────────────────────────
  // A scroll-snap track, not a transformed strip: the slides stay reachable by scroll and swipe
  // with no JavaScript at all, and the browser owns the gesture. The scrollbar is hidden because
  // the dots and arrows already say where you are — the scroller itself is the mechanism, not the
  // control.
  'section-carousel': 'relative overflow-hidden',
  'carousel-track':
    'flex w-full [scroll-snap-type:x_mandatory] overflow-x-auto ' +
    '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ' +
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ' +
    // Crossfade: a stack, not a scroller. Every slide occupies the SAME grid cell
    // (`grid-template-areas: "stack"` paired with each slide's own `grid-area: stack` below), so
    // the row's height comes from whichever slide is tallest — no JS-measured height needed —
    // instead of a flex row nobody scrolls.
    '[[data-crossfade]_&]:grid [[data-crossfade]_&]:[grid-template-areas:"stack"] ' +
    '[[data-crossfade]_&]:overflow-visible',
  'carousel-slide':
    'relative w-full shrink-0 [scroll-snap-align:start] flex flex-col justify-center ' +
    '[[data-crossfade]_&]:[grid-area:stack] [[data-crossfade]_&]:opacity-0 ' +
    '[[data-crossfade]_&]:transition-opacity [[data-crossfade]_&]:duration-700 ' +
    '[[data-crossfade]_&]:motion-reduce:transition-none ' +
    // `aria-hidden="false"` is the script's one flag for "this is the current slide" — see
    // Carousel.astro — so it doubles as the fade's visibility switch. Only meaningful under
    // `[data-crossfade]`: outside it the attribute is never set, so this never matches.
    //
    // No `pointer-events` pair here: `inert` on the non-active slide (Carousel.astro) already
    // blocks pointer interaction, focus and find-in-page in one attribute — a CSS copy of the
    // same rule would just be a second mechanism claiming the same job.
    '[&[aria-hidden="false"]]:opacity-100',
  // The picture sits behind the slide's blocks, cropped to whatever height the tallest slide sets.
  'carousel-bg': 'absolute inset-0 w-full h-full object-cover',
  // Contrast for text over a photograph. A token so a site can retune or remove it (the
  // component-level seam, like --hero-c1) without overriding the block.
  'carousel-scrim': 'absolute inset-0 [background:var(--carousel-scrim,rgba(0,0,0,0.35))]',
  'carousel-content': 'relative w-full',
  // Hidden until the script marks the section ready: a control that cannot work must not be shown.
  'carousel-controls': 'hidden [[data-carousel-ready]_&]:block',
  'carousel-arrow':
    'absolute top-1/2 -translate-y-1/2 z-1 w-11 h-11 flex items-center justify-center ' +
    'rounded-[8px] border-none cursor-pointer bg-text-primary text-body ' +
    '[&.is-prev]:left-4 [&.is-next]:right-4',
  'carousel-dots': 'absolute bottom-4 left-0 right-0 z-1 flex justify-center gap-2',
  'carousel-dot':
    'w-3 h-3 p-0 rounded-full border-none cursor-pointer bg-text-primary opacity-40 ' +
    '[&[aria-current="true"]]:opacity-100 [&[aria-current="true"]]:bg-primary',

  // ── Tabs block ──────────────────────────────────────────────────────────────
  // The selected state rides `[aria-selected='true']` rather than a class: the tab strip's source
  // of truth is the ARIA attribute the script already maintains, so styling it directly keeps the
  // two from drifting.
  'section-tabs': 'py-12',
  'tabs-inner': 'container-narrow',
  tablist: 'flex flex-wrap gap-1 mb-6 border-b-2 border-b-solid border-b-section-bg',
  tab:
    'appearance-none bg-none border-none px-[1.1rem] py-3 [font:inherit] font-semibold cursor-pointer ' +
    'text-text-secondary border-b-2 border-b-solid border-b-transparent -mb-0.5 ' +
    'hover:text-primary [&[aria-selected="true"]]:text-primary ' +
    '[&[aria-selected="true"]]:border-b-primary',
  tabpanel: '[&[hidden]]:hidden',

  // ── Quote block ─────────────────────────────────────────────────────────────
  // `quote-text` is handed to the RichText child, so it styles that component's own element —
  // which is why this block needs no scoped CSS to reach into it.
  'section-quote': 'section-y',
  'quote-inner': 'container-narrow',
  'quote-has-image': 'grid gap-10 items-center md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]',
  'quote-figure': 'm-0',
  'quote-image': 'block w-full h-auto rounded-[12px]',
  'quote-source-tag': 'eyebrow m-0 mb-3',
  'quote-headline': 'm-0 mb-4 [font-size:calc(clamp(1.75rem,3vw,2.5rem)*var(--type-scale,1))] font-bold leading-[1.2]',
  'quote-lede': 'm-0 mb-6 [font-size:calc(1.125rem*var(--type-scale,1))] leading-[1.7] text-text-secondary',
  // A leading rule plus oversized type sets the pull-quote apart from prose.
  //
  // `border-0` FIRST, exactly as the separators below do it, and it is load-bearing: `border-l-4`
  // sets only the left width, while `border-solid` — needed to make that edge visible at all —
  // sets the style on ALL FOUR sides. The other three then fall back to CSS's initial
  // `border-width: medium`, which is 3px, and the pull-quote draws a full box in the brand colour
  // instead of a leading rule. Shipped that way on every site rendering a `quote` block until
  // core's conformance floor caught it (diligently-dashboard#1699 follow-up).
  'quote-mark': 'm-0 pl-6 border-0 border-l-4 border-solid border-primary',
  // `[&_a]:underline` (dashboard#1952 follow-up): the quote itself is CMS rich text, same gap as
  // `rich-body` — `quote-source-link` below already carries its own underline, this is the body.
  'quote-text':
    '[font-size:calc(clamp(1.35rem,2.5vw,1.75rem)*var(--type-scale,1))] font-medium leading-[1.4] [&_p]:mb-3 [&_p:last-child]:mb-0 [&_a]:underline',
  'quote-cite': 'flex flex-wrap items-baseline gap-x-3 gap-y-1 mt-6 [font-size:calc(1rem*var(--type-scale,1))]',
  'quote-attribution': 'font-bold',
  'quote-source-link': 'text-primary underline underline-offset-2',

  // ── Separator block ─────────────────────────────────────────────────────────
  // Each variant resets the <hr> border and states its own, in one shortcut, so the reset cannot
  // lose a cascade race against the variant that follows it.
  'section-separator': 'container-narrow py-6',
  separator: 'mx-auto',
  'separator-default': 'w-[100px] border-0 border-t-2 border-solid border-t-muted',
  'separator-wide': 'w-full border-0 border-t border-solid border-t-muted',
  'separator-dots':
    'w-full h-6 border-0 flex items-center justify-center gap-3 text-muted ' +
    "before:content-['•••'] before:tracking-[0.5rem] before:[font-size:calc(1.25rem*var(--type-scale,1))] before:leading-[1]",

  // ── Shared section header (used across several blocks) ─────────────────────
  // Kept as its own key because ten blocks and any site override already reference it; it is now
  // an alias so the treatment has a single definition.
  'section-eyebrow': 'eyebrow',
  // The larger text sizes let a long word break instead of widening the page: at 1.3x a 40px
  // heading is 52px and one word of it ("alternatives?") is wider than a 375px phone's column.
  // `[.is-size-lg_&]` only matches INSIDE a block set to that size, so a block left on Default is
  // untouched, and it is scoped to the heading because `anywhere` also shrinks min-content, which
  // would let columns collapse if it sat on the whole section.
  'section-heading':
    'font-brand font-bold [font-size:calc(40px*var(--type-scale,1))] leading-[1.2] ' +
    '[.is-size-lg_&]:[overflow-wrap:anywhere] [.is-size-xl_&]:[overflow-wrap:anywhere]',
  // `[&_a]:underline` (dashboard#1952 follow-up): shared key, but Testimonials feeds it CMS rich
  // text (`item.quote` via RichText) — same gap as `rich-body`. A no-op everywhere else, since a
  // plain `<p>{intro}</p>` never contains an `<a>`.
  'section-intro': '[font-size:calc(18px*var(--type-scale,1))] text-text-secondary leading-[1.7] [&_a]:underline',
  // The box for the optional illustration under a section heading (core/SectionHeader.astro). Core
  // sizes it and stops: what goes inside is whichever player the SITE mounts on
  // `[data-animation-src]`, so the box has to reserve its space before anything is in it.
  'section-animation': 'block w-[220px] h-[220px] mt-2',
  // The client's own glyph above the eyebrow (core/HeadingIcon.astro, dashboard#1968). ONE size
  // for every block that carries the part, retunable by a site here — the answer to "core's
  // glyphs are drawn at the call site's size" (`h-7 w-7` in Documents, `w-5 h-5` in PricingTable),
  // which is how a universal part would have inherited three different answers.
  //
  // Sized on the BOX and not on the drawing: `sanitizeIcon` strips `width`/`height` off the pasted
  // root precisely so this is the only thing deciding it, and the `[&>svg]` child selector then
  // fills the box whatever the paste's own `viewBox` was. `text-[color:inherit]` is not needed —
  // the glyph is forced to `currentColor`, so it inherits the heading's colour by construction.
  'section-heading-icon': 'block w-9 h-9 [&>svg]:w-full [&>svg]:h-full',
  // Centred by default. With an `action` slot filled it becomes a row — heading block left, action
  // right, wrapping on narrow viewports — which is why the text gets its own wrapper.
  'section-header': 'text-center mb-12 flex flex-col items-center gap-2',
  'section-header-text': 'flex flex-col items-center gap-2',
  'section-header-with-action':
    'flex-row flex-wrap items-end justify-between text-left [&>.section-header-text]:items-start',
  'link-inline': 'text-text-primary underline hover:no-underline',

  // ── Pricing teaser block ──────────────────────────────────────────────────
  'pricing-teaser-inner': 'container-narrow',

  // ── Highlights block ──────────────────────────────────────────────────────
  'highlights-inner': 'container-prose',

  // ── Pricing table block ───────────────────────────────────────────────────
  // Only the block's own default fill lives here now: the `background` select is painted by the
  // shared `section-band` shortcut above, like the five other blocks that carry the field.
  //
  // What used to be here — `[&.is-dark]:bg-secondary [&.is-dark]:text-white` — read "dark" as the
  // SECONDARY BRAND COLOR, which happens to be dark only because the neutral palette defaults it
  // to #101841. It is client-editable with no such guarantee, so a client whose secondary is
  // #ffffff (client 22) got white text on a white "dark" band — the #1475 defect class, a token
  // used for a role it does not promise (#1498).
  'section-pricing-table': 'bg-section-bg',
  // Tab button carries its own active styling via `.is-active` variants, so the
  // client script only toggles that one class (single source of truth).
  'pricing-tab':
    'font-bold [font-size:calc(14px*var(--type-scale,1))] px-6 py-2 rounded-full border-2 border-current bg-transparent ' +
    'transition-colors duration-200 cursor-pointer flex items-center gap-2 ' +
    '[&.is-active]:bg-button-primary [&.is-active]:text-button-primary-text [&.is-active]:border-button-primary',
  // Tier illustration. Full card width, its own aspect kept — these are drawings sized by the
  // designer, so no crop and no fixed height; the margin below matches the card's own gap.
  'pricing-plan-image': 'block w-full h-auto mb-2',
  'pricing-card': 'bg-white text-text-primary rounded-[16px] p-7 flex flex-col gap-4 border border-border',
  'pricing-chip':
    'self-start [font-size:calc(11px*var(--type-scale,1))] font-bold tracking-[0.12em] uppercase text-text-secondary border border-border rounded-full px-3 py-1',
  'pricing-badge':
    'self-start [font-size:calc(12px*var(--type-scale,1))] font-semibold bg-primary text-button-primary-text rounded-full px-3 py-1',
  'pricing-price': '[font-size:calc(36px*var(--type-scale,1))] font-bold leading-[1.1]',
  // `price_size: small` — a step down from the price's own size, and never wrapping. Which
  // sections take it is an editorial choice with no rule behind it (#1416), so it is a modifier
  // on top of `pricing-price` rather than a second price style.
  //
  // NOTE: this key sets NO font size, on purpose. Before `--type-scale` it declared `text-[32px]`,
  // and `pricing-price`'s `text-[36px]` always won the tie, so a `small` price has rendered at
  // 36px with `whitespace-nowrap` only. Giving it a size that wins would resize every `small`
  // price on every client at its next core update, so the rendering is kept exactly as it was.
  // `price_size: small` shrinking the price is a separate, visible change: its own issue.
  'pricing-price-sm': 'whitespace-nowrap',
  // The plan's `fine_print`, in whichever of its three slots the plan names. One shortcut so the
  // note reads the same wherever it lands — the slot decides position, not typography.
  'pricing-fine-print': '[font-size:calc(12px*var(--type-scale,1))] text-text-secondary leading-[1.5]',
  // `description_height: fixed` — every card's blurb the same height, so the prices below them
  // line up across the row. A floor and not a cap: clipping a longer blurb an editor writes later
  // is worse than a card being a line taller. Released below `md`, where one card per row means
  // there is nothing to line up.
  'pricing-description-fixed': 'md:min-h-[7.5rem]',
  // A bundle's nested plans (`sub_plans`) — the offers a card contains. An INDENTED LIST, not
  // nested cards: the parent is already a card, and a card inside a card needs a second set of
  // surface/padding decisions core has no answer for. The left rule plus inset says "these belong
  // to the plan above" with one border, and re-uses the card's own gap so the group reads as one
  // more row of card content rather than a new region.
  // `list-reset` because the wrapper is a <ul>: a bundle's offers are a list in exactly the sense
  // the card's feature list is, and so are Gallery's and Team's tiles — all four carry it.
  'pricing-sub-plans': 'flex flex-col gap-3 pl-4 border-l-2 border-gray-200 list-reset',
  'pricing-sub-plan': 'flex flex-col gap-1',
  // Name and price on one line — the price is the reason a sub-plan is listed separately at all,
  // so it sits beside the name rather than under it.
  'pricing-sub-plan-head': 'flex items-baseline justify-between gap-3',
  'pricing-sub-plan-name': '[font-size:calc(14px*var(--type-scale,1))] font-semibold text-text-primary',
  'pricing-sub-plan-price': '[font-size:calc(14px*var(--type-scale,1))] font-bold whitespace-nowrap',
  // A nested offer's own CTA. Deliberately a text link, not `btn-primary`: the parent card's
  // button stays the card's main action, the same reasoning the section's closing CTAs use.
  'pricing-sub-plan-cta':
    'self-start [font-size:calc(13px*var(--type-scale,1))] font-semibold underline underline-offset-2',
  // `example_logos` — the client-mark row under a card. `items-center` because these are logos of
  // differing aspect, and a fixed height with `w-auto` is what keeps a wide wordmark and a square
  // badge reading as one row; the top rule separates them from the feature list above.
  'pricing-logos': 'flex flex-wrap items-center gap-4 border-t border-gray-200 pt-4 list-reset',
  'pricing-logo': 'block h-8 w-auto max-w-[7rem] object-contain',

  // ── Hours & location block ────────────────────────────────────────────────
  'section-hours-location': 'bg-section-bg',

  // ── Promo split block ─────────────────────────────────────────────────────
  // Values ported from the smbp design handoff (export_smbp_preview, "ODK" home section);
  // colors stay brand-token driven (`secondary` panel + white/alpha text) so the same core
  // renderer rethemes per site.
  //
  'section-promo-split': 'section-y',
  // The container is its own node so the panel keeps its styling when a site remaps the measure —
  // and it takes the documented `-inner` name, leaving the styled grid as `-panel`. The 1180px this
  // used to hardcode was a client's design value; the width is the shared one now.
  'promo-split-inner': 'container-global',
  // Panel: grid-template-columns minmax(0,1.05fr) minmax(0,.95fr); radius 24px;
  // shadow 0 18px 42px rgba(31,36,32,.13). The 2-col split is applied by the renderer only
  // when an image is set (a copy-only panel stays single-column).
  'promo-split-panel': 'grid bg-secondary rounded-[24px] overflow-hidden shadow-[0_18px_42px_rgba(31,36,32,0.13)]',
  // Copy column: padding 48px 46px (reduced on mobile), left-aligned, vertically centered.
  'promo-split-content': 'flex flex-col items-start justify-center p-7 md:px-[46px] md:py-12',
  // The shared eyebrow, worn as a chip: rgba(255,255,255,.12) pill, 7px 14px, tinted for the dark
  // panel. Size and color come after `eyebrow` so they win.
  'promo-split-eyebrow':
    'eyebrow inline-flex items-center gap-2 bg-white/12 rounded-full px-3.5 py-[7px] ' +
    '[font-size:calc(12px*var(--type-scale,1))] text-white/85',
  // Heading: clamp(30px,3.4vw,40px)/1.08, -0.02em, white, 20px above.
  'promo-split-heading':
    '[font-size:calc(clamp(30px,3.4vw,40px)*var(--type-scale,1))] font-bold leading-[1.08] tracking-[-0.02em] text-white mt-5',
  // Body: 16.5px/1.6, tinted white (#c4d6c6 in the handoff → white/75 on the token panel),
  // measure capped at 46ch.
  'promo-split-body': '[font-size:calc(16.5px*var(--type-scale,1))] leading-[1.6] text-white/75 max-w-[46ch] mt-4',
  // CTA: white pill 13px 22px, bold 15px, panel-colored text, arrow icon; lifts on hover.
  'promo-split-cta':
    'inline-flex items-center gap-[9px] bg-white text-secondary rounded-full px-[22px] py-[13px] ' +
    'font-bold [font-size:calc(15px*var(--type-scale,1))] no-underline cursor-pointer mt-7 ' +
    'transition duration-200 hover:bg-white/90 hover:-translate-y-px',
  // Photo column: bleeds to the panel edge; min-height 360px (280px stacked on mobile).
  'promo-split-media': 'relative min-h-[280px] md:min-h-[360px]',
  'promo-split-image': 'absolute inset-0 w-full h-full object-cover',

  // ── Team block ──────────────────────────────────────────────────────────────
  'section-team': 'section-y',
  'team-inner': 'container-global',
  'team-grid': 'grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-6 gap-y-10 list-reset',
  'team-card': 'flex flex-col items-center text-center',
  'team-photo':
    'flex items-center justify-center w-40 h-40 rounded-full overflow-hidden bg-section-bg ' +
    '[&_img]:block [&_img]:w-full [&_img]:h-full [&_img]:object-cover',
  'team-photo-placeholder': 'font-brand font-bold [font-size:calc(48px*var(--type-scale,1))] leading-[1] text-muted',
  'team-name': 'mt-5 font-bold [font-size:calc(20px*var(--type-scale,1))] leading-[1.3] text-text-primary',
  'team-role': 'mt-1 [font-size:calc(16px*var(--type-scale,1))] leading-[1.5] text-text-secondary',

  // ── Cards block ──────────────────────────────────────────────────────────
  // One block, five layouts (context/changes/unify-cards-block/, then #1692). Core carries what
  // every layout agrees on — the grid, the media/marker slots, the label/value typography. The
  // DIFFERENCES between layouts are the site layer's: the renderer emits `is-cards` / `is-tiles` /
  // `is-steps` / `is-stats` / `is-bento` on the section purely as a hook to style against.
  //
  // Core deliberately ships no per-variant look (#1035). Eight shortcuts used to sit here written
  // as descendant selectors (`'.is-cards .card'`), which a shortcut key cannot be — the key IS a
  // class name — so they generated nothing while reading in the source like working style. Anything
  // needing a real descendant selector is not a shortcut; it belongs in a site stylesheet.
  // `verify:core-styles` now fails on a selector-shaped key so the same silence cannot return.
  //
  // So a NEW layout value adds no key here — #1692 added two and this list did not move. There is
  // no such thing as a "neutral" one: a key is a class name, and one mapping to nothing either
  // emits nothing or emits an empty rule, which is the #1035 silence wearing a different hat. The
  // only legal way to paint a modifier from core is the `[&.is-x]:` compound inside a real key, as
  // `section-band` does — and that IS core holding an opinion, which is exactly what cards does
  // not do. A site paints these five in its own `src/uno.ts` (seam 1, docs/starter.md).
  'section-cards': 'section-y',
  'cards-inner': 'container-global',
  'cards-grid': 'grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-[18px] list-reset mt-6',
  card: 'flex items-start gap-[14px] h-full no-underline',
  'card-media':
    'shrink-0 flex items-center justify-center w-10 h-10 rounded-[11px] bg-section-bg text-primary ' +
    '[&>svg]:w-5 [&>svg]:h-5 [&>img]:w-full [&>img]:h-full [&>img]:object-contain',
  'card-marker':
    'shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-primary text-white font-bold [font-size:calc(15px*var(--type-scale,1))]',
  'card-label': 'font-semibold text-text-primary',
  'card-value': 'mt-1 leading-[1.5] text-text-secondary whitespace-pre-line',
  // Names the person in `card-media` when the picture is a portrait. Quieter than `card-label`
  // on purpose — the two sit in the same column, and a name typeset like the heading reads as a
  // second heading. Smaller and secondary is the same treatment Testimonials gives a role line.
  'card-caption': '[font-size:calc(14px*var(--type-scale,1))] text-text-secondary',

  // ── Gallery block ────────────────────────────────────────────────────────
  // Square-ish tiles on an auto-fill grid, so the column count follows the measure instead of
  // being pinned to a number a narrower page cannot honour. A site retunes any of these.
  'section-gallery': 'section-y',
  'gallery-inner': 'container-global',
  'gallery-note': '[font-size:calc(14px*var(--type-scale,1))] text-muted m-0',
  'gallery-grid': 'grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4 list-reset mt-5',
  // Enlarge-on-click (Gallery.astro). Shortcuts, not scoped CSS, for the same reason every other
  // class in this block is one — and because a viewport clamp written in a component's <style>
  // trips the styling contract, which reads any `max-width` there as a content measure.
  // `select-none`: dragging across a photo would otherwise select it and paint the selection
  // highlight over the image — visible as a tinted block behind it, and easy to trigger because
  // the tile and the enlarged view are both things people click and drag on.
  'gallery-zoom': 'block w-full h-full p-0 border-0 bg-transparent cursor-zoom-in select-none',
  // Fills the viewport rather than shrinking to the photo, so the area AROUND the photo belongs
  // to the dialog — that is what makes "click outside to dismiss" a real target instead of a few
  // stray pixels. `max-w`/`max-h` override the UA's own dialog clamp.
  // `hidden` first, `grid` only while [open]: a bare `display: grid` here OVERRIDES the UA's
  // `dialog:not([open]) { display: none }`, so the closed dialog stays laid out at 100vw × 100dvh
  // and swallows every click on the page behind it. Invisible, and it breaks the whole page —
  // smbp's pricing-tab test caught it as a click that timed out on an element it could see.
  'gallery-dialog':
    'hidden [&[open]]:grid w-[100vw] h-[100dvh] max-w-[100vw] max-h-[100dvh] p-0 border-0 ' +
    'bg-transparent place-items-center [&::backdrop]:bg-black/80',
  'gallery-dialog-figure': 'block w-auto h-auto max-w-[92vw] max-h-[92dvh] select-none',
  // 44px: the smallest target comfortably hittable on a phone.
  'gallery-dialog-button':
    'fixed flex items-center justify-center w-11 h-11 border-0 rounded-full bg-black/55 text-white cursor-pointer',
  // `[&_img]`, a DESCENDANT selector, not `[&>img]`: the tile's photo is wrapped in the zoom
  // button, so a direct-child rule stopped matching the moment the lightbox landed and the tiles
  // silently lost `object-fit: cover` — photos stretched to the tile instead of filling it.
  'gallery-tile':
    'relative h-[200px] rounded-[14px] overflow-hidden border border-solid border-border ' +
    '[&_img]:w-full [&_img]:h-full [&_img]:object-cover',

  // ── Videos block ─────────────────────────────────────────────────────────
  // Wider tiles than the gallery's (a video poster is 16:9, and a 240px floor would give a strip
  // of thumbnails too small to read a play mark on), and the same auto-fill idea so the column
  // count follows the measure rather than a number a narrower page cannot honour. A site retunes
  // any of these; core paints no brand values here.
  'section-videos': 'section-y',
  'videos-inner': 'container-global',
  'videos-grid': 'grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5 list-reset mt-6',
  'video-card': 'flex flex-col gap-3 no-underline text-text-primary',
  // `aspect-video` rather than a fixed height: the poster IS 16:9 on both hosts, so the box that
  // reserves space for it should be too — a fixed height would letterbox or crop every card.
  'video-card-media':
    'relative flex items-center justify-center aspect-video rounded-[14px] overflow-hidden ' +
    'border border-solid border-border bg-section-bg ' +
    '[&>img]:absolute [&>img]:inset-0 [&>img]:w-full [&>img]:h-full [&>img]:object-cover',
  // The mark that says "this is a video" — the whole reason `cards` with an image could not do
  // this job. White on a scrim so it reads over any frame the host chose for the poster; those
  // two are the exempt non-brand colours, not a palette decision core has no business making.
  // No hover motion: a shared engine animating a client's tiles is the call `cta-badge` already
  // decided against, and a site adds one by redefining this key.
  'video-card-play':
    'relative flex items-center justify-center w-14 h-14 rounded-full bg-black/55 text-white ' +
    '[&>svg]:w-7 [&>svg]:h-7 [&>svg]:ml-[2px]',
  'video-card-label': 'font-semibold text-text-primary',

  // ── Video section, banner layout (VideoSection.astro, `layout: banner`) ─────
  // A poster on one side and the header cluster on the other: ~60/40 from `lg` up, stacked below it
  // with the poster FIRST (source order is the visual order, so the focus order matches).
  'section-video-banner': 'section-y',
  'video-banner-inner':
    'container-global grid grid-cols-1 gap-8 items-center ' + 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12',
  'video-banner-media': 'flex flex-col gap-3 min-w-0',
  // A <button>, so it is reachable and operable from the keyboard and announced as something you
  // activate. `aspect-video` reserves the box before the image arrives (no layout shift); `group`
  // lets the play circle react to the BUTTON's hover, press and focus. 44px+ target by construction.
  'video-banner-poster':
    'relative block w-full p-0 m-0 border-0 rounded-[14px] overflow-hidden aspect-video ' +
    'bg-secondary cursor-pointer select-none ' +
    '[&>img]:absolute [&>img]:inset-0 [&>img]:w-full [&>img]:h-full [&>img]:object-cover ' +
    'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-primary',
  // No poster: a plain panel in the brand's dark colour, so the play circle still has a stage.
  'video-banner-placeholder': 'absolute inset-0 bg-secondary',
  // 72px circle in the brand colour with a DARK glyph. White on a light brand blue fails the 3:1
  // non-text contrast (white on #51B6E0 is 2.3:1; black on it is 9.1:1) and black still passes on
  // the neutral palette's #3b5aff (4.1:1). `text-black` rather than a text-role token because the
  // band modifiers re-map those roles to LIGHT on dark and brand bands, and the circle sits on the
  // poster, not on the band. A site with a dark brand colour redefines this key.
  'video-banner-play':
    'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center ' +
    'w-[72px] h-[72px] rounded-full bg-primary text-black shadow-[0_4px_16px_rgba(0,0,0,0.35)] ' +
    'transition-transform duration-200 motion-reduce:transition-none ' +
    'group-hover:scale-110 group-active:scale-95 [&>svg]:w-8 [&>svg]:h-8 [&>svg]:ml-[3px]',
  'video-banner-duration':
    'absolute right-3 bottom-3 px-2.5 py-1 rounded-full bg-black/70 text-white ' +
    '[font-size:calc(14px*var(--type-scale,1))] font-semibold leading-none tabular-nums',
  'video-banner-fallback': 'text-primary underline',
  // The header is the shared SectionHeader, left-aligned; its bottom margin (it expects content
  // below) would just push the body away from the heading here.
  'video-banner-text': 'flex flex-col gap-4 items-start text-left min-w-0 [&_.section-header]:mb-0',
  'video-banner-body': 'm-0 [font-size:calc(1.125rem*var(--type-scale,1))] [line-height:1.75rem]',
  // The lightbox. Size and motion are in VideoSection.astro's scoped CSS (a viewport clamp is not a
  // utility). `max-w-none max-h-none` retire the UA's own dialog clamp, which would otherwise
  // fight the 16:9 maths; `m-auto` + the UA's fixed `inset: 0` keep it centred.
  'video-dialog':
    'p-0 m-auto border-0 rounded-[14px] overflow-hidden bg-black text-white max-w-none max-h-none ' +
    '[&::backdrop]:bg-black/80',
  'video-dialog-player': 'block w-full h-full bg-black object-contain',
  // 44px, top right, over the frame. Native controls live at the bottom, so it never covers them.
  'video-dialog-close':
    'absolute top-3 right-3 z-10 flex items-center justify-center w-11 h-11 border-0 rounded-full ' +
    'bg-black/60 text-white cursor-pointer hover:bg-black/80 active:bg-black ' +
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',

  // ── CTA banner block ──────────────────────────────────────────────────────
  // The fill is the shared band's now, not this block's (#1933). `section-band` + the `is-dark`
  // the renderer defaults to resolve to `background-color: #000; color: #fff` — the two
  // declarations that used to be spelled `bg-black text-white` here — so an existing banner is
  // byte-identical, while a light band finally has somewhere to come from.
  'section-cta': 'section-band py-20',
  'cta-content': 'flex flex-col gap-4 text-center',
  'cta-actions': 'actions-row mt-8',
  'cta-badges': 'flex flex-wrap justify-center gap-2',
  // Optional highlight tags (`badges` repeater). The pill was white-on-`white/12`, which is only a
  // pill on a dark fill; `currentColor` says the same thing in a way that survives the band —
  // 40%/12% of whatever the band set the text to. It used to pulse on a self-contained keyframe; a
  // shared engine has no business animating a client's badge, so the motion is gone rather than
  // tokenized.
  'cta-badge':
    'inline-block px-3 py-1 rounded-full border border-solid ' +
    '[border-color:color-mix(in_srgb,currentColor_40%,transparent)] ' +
    '[background-color:color-mix(in_srgb,currentColor_12%,transparent)] ' +
    '[font-size:calc(0.75rem*var(--type-scale,1))] [line-height:1rem] font-bold uppercase tracking-[0.03em]',
  'cta-inner': 'container-prose text-center',
  // `text-white` and `text-gray-300` were the dark band's values written as literals. The role
  // tokens carry the same two colours there (`--band-dark-eyebrow` falls back to #fff,
  // `--band-dark-text-secondary` IS #b3b3b3 = gray-300) and follow the band everywhere else.
  'cta-eyebrow': 'eyebrow mb-4',
  'cta-heading': 'font-brand font-bold [font-size:calc(36px*var(--type-scale,1))] leading-[1.2] mb-4',
  'cta-body': '[font-size:calc(18px*var(--type-scale,1))] text-text-secondary mb-8',
  'btn-primary-white':
    'inline-flex items-center justify-center ' +
    'bg-primary text-black border-[3px] border-primary rounded-[8px] ' +
    'px-7 py-4 font-bold [font-size:calc(20px*var(--type-scale,1))] leading-6 ' +
    'no-underline cursor-pointer ' +
    'transition-colors duration-300 ' +
    'hover:bg-transparent hover:text-primary',

  // ── Protected zone block (ProtectedZone.astro) ──────────────────────────────
  // A sign-in card, then the signed-in document list, on core's neutral tokens; a site restyles any
  // piece by redefining its key in src/uno.ts. BEM-style names like the consent banner's, so a site
  // override that keeps them in its own markup keeps this look.
  //
  // `[&[hidden]]:hidden` on every key client.ts toggles, for the reason given on `cookie-consent`
  // below (and in client.ts's header). Every control carries `protected-zone__focus`: the
  // conformance suite fails a control that takes focus and shows nothing.
  'protected-zone__focus':
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  'section-protected-zone': 'section-y',
  'protected-zone__inner': 'container-narrow',
  'protected-zone__card':
    'flex flex-col gap-6 rounded-[12px] border border-solid border-border bg-surface p-6 sm:p-8 [&[hidden]]:hidden',
  'protected-zone__form': 'flex flex-col gap-4 w-full max-w-[28rem] [&[hidden]]:hidden',
  'protected-zone__field': 'flex flex-col gap-1.5',
  'protected-zone__label': '[font-size:calc(14px*var(--type-scale,1))] font-semibold text-text-primary',
  // 16px text: anything smaller makes iOS Safari zoom the page on focus.
  'protected-zone__input':
    'w-full rounded-[8px] border border-solid border-border bg-surface px-3 py-2.5 ' +
    '[font-size:calc(16px*var(--type-scale,1))] leading-6 text-text-primary protected-zone__focus',
  // `border-0` before the one side, so `border-solid` does not frame the other three at 3px.
  'protected-zone__error':
    'm-0 rounded-[8px] border-0 border-l-4 border-solid border-primary bg-surface-alt px-3 py-2 ' +
    '[font-size:calc(14px*var(--type-scale,1))] leading-[1.5] text-text-primary [&[hidden]]:hidden',
  'protected-zone__submit':
    'self-start inline-flex items-center justify-center gap-2 rounded-[8px] border-2 border-solid ' +
    'border-button-primary bg-button-primary px-5 py-2.5 [font-size:calc(16px*var(--type-scale,1))] font-semibold leading-6 ' +
    'text-button-primary-text cursor-pointer transition-opacity duration-200 hover:opacity-90 ' +
    'disabled:cursor-wait disabled:opacity-60 protected-zone__focus',
  'protected-zone__forgot':
    '[font-size:calc(14px*var(--type-scale,1))] leading-[1.6] text-text-secondary [&_p]:m-0 [&_p+p]:mt-2 [&_a]:underline',
  'protected-zone__notice': 'm-0 rounded-[8px] bg-surface-alt p-4 text-text-secondary [&[hidden]]:hidden',
  // The password reset: a status line above the sign-in form, the forms' one-line explanation, the
  // row a form's two buttons share, and the text button ("Forgot your password?", "Back").
  'protected-zone__info':
    'm-0 rounded-[8px] bg-surface-alt px-3 py-2 [font-size:calc(14px*var(--type-scale,1))] leading-[1.5] ' +
    'text-text-primary [&[hidden]]:hidden',
  'protected-zone__hint': 'm-0 [font-size:calc(14px*var(--type-scale,1))] leading-[1.6] text-text-secondary',
  'protected-zone__buttons': 'flex flex-wrap items-center gap-x-4 gap-y-3',
  'protected-zone__link':
    'self-start appearance-none border-0 bg-transparent p-0 [font-size:calc(14px*var(--type-scale,1))] leading-6 ' +
    'text-primary underline cursor-pointer protected-zone__focus',
  'protected-zone__loading': 'm-0 text-text-secondary [&[hidden]]:hidden',
  'protected-zone__documents': 'flex flex-col gap-4 [&[hidden]]:hidden',
  'protected-zone__bar': 'flex flex-wrap items-center justify-between gap-3',
  'protected-zone__account': 'flex flex-wrap items-center gap-3',
  'protected-zone__collection': 'contents',
  'protected-zone__user': 'm-0 [font-size:calc(14px*var(--type-scale,1))] text-text-secondary',
  'protected-zone__logout':
    'inline-flex items-center justify-center rounded-[8px] border-2 border-solid border-button-primary ' +
    'bg-transparent px-4 py-1.5 [font-size:calc(14px*var(--type-scale,1))] font-semibold leading-5 text-button-primary cursor-pointer ' +
    'transition-colors duration-200 hover:bg-button-primary hover:text-button-primary-text protected-zone__focus',
  'protected-zone__list-heading':
    'm-0 font-brand font-bold [font-size:calc(24px*var(--type-scale,1))] leading-[1.3] text-heading protected-zone__focus',
  'protected-zone__list': 'list-reset flex flex-col gap-3 [&[hidden]]:hidden',
  'protected-zone__empty': 'm-0 text-text-secondary [&[hidden]]:hidden',
  'protected-zone__row':
    'flex flex-col gap-3 rounded-[12px] border border-solid border-border bg-surface p-4 ' +
    'sm:flex-row sm:items-center sm:gap-4',
  'protected-zone__row-icon': 'hidden sm:block w-6 h-6 shrink-0 text-text-secondary',
  'protected-zone__document-icon': 'w-full h-full',
  'protected-zone__row-body': 'min-w-0 flex-1 flex flex-col gap-1',
  'protected-zone__row-title': 'm-0 font-semibold text-text-primary break-words',
  'protected-zone__row-description': 'm-0 [font-size:calc(14px*var(--type-scale,1))] leading-[1.5] text-text-secondary',
  'protected-zone__row-meta':
    'm-0 flex flex-wrap gap-x-3 gap-y-1 [font-size:calc(13px*var(--type-scale,1))] text-text-secondary',
  'protected-zone__type': 'font-semibold',
  'protected-zone__row-actions': 'flex flex-wrap shrink-0 gap-2',
  'protected-zone__action':
    'inline-flex items-center gap-1.5 rounded-[8px] border border-solid border-border bg-surface px-3 py-1.5 ' +
    '[font-size:calc(14px*var(--type-scale,1))] font-semibold leading-5 text-text-primary no-underline transition-colors duration-200 ' +
    'hover:border-primary hover:text-primary protected-zone__focus',
  'protected-zone__action-icon': 'w-4 h-4 shrink-0',

  // ── Cookie consent banner (CookieConsent.astro, #521 / #1191) ──────────────
  // The component itself ships no visual CSS by design (like Footer.astro); these are the theme's
  // default look, on the site's own brand tokens, so a fresh client isn't stuck with a bare
  // unstyled bar the moment consent is switched on. A site overrides by redefining any of these
  // keys in its own src/uno.ts — site keys win on collision, no !important. `btn-primary`/
  // `btn-outline` above are sized for hero CTAs (px-7 py-4, 20px type) and would dwarf a slim
  // banner, so this is its own compact scale rather than a reuse.
  //
  // `[&[hidden]]:hidden` (the same fix `tabpanel` already needed, above) is load-bearing, not
  // decorative: `flex` and the browser's own `[hidden]{display:none}` are BOTH single-class/
  // attribute specificity, so on a tie the later-loaded stylesheet wins — and this one loads
  // after the UA sheet. Without it, CookieConsent.astro's open()/close() (el.hidden = …) sets
  // the DOM attribute correctly, every click handler fires, consent really is recorded — the
  // banner just never visually leaves the screen. Confirmed live on the Diligently client
  // (dashboard #1191): `computedDisplay` stayed `flex` with `hidden` already true. This
  // shortcut's own compound selector always wins regardless of load order.
  // The outer box is a COLUMN now (#1226): granular mode stacks __top above __panel, so the
  // row-split that used to live here directly moved onto __top, which is the only child in
  // simple mode — same computed layout for every client that never turns granular on.
  // `border-0` before `border-t`, for the reason spelled out on `quote-mark` above: `border-solid`
  // sets the style on all four sides, and the three without an explicit width fall back to CSS's
  // initial `medium` = 3px. A full-width fixed bar then draws a border down both edges and along
  // the bottom of the viewport. Found by the same conformance check that caught `quote-mark`, but
  // only on review — this template's fixtures leave consent off, so the banner never renders here
  // and the check had nothing to look at. It would have surfaced on the first client with consent
  // enabled.
  'cookie-consent':
    'fixed inset-x-0 bottom-0 z-50 flex flex-col gap-4 ' +
    'border-0 border-t border-solid border-border bg-surface p-5 shadow-[0_-8px_24px_rgb(0_0_0_/_10%)] ' +
    'sm:p-6 ' +
    '[&[hidden]]:hidden',

  'cookie-consent__top': 'flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6',

  // Title + message column (#2495). Takes over the `sm:flex-1` the message used to carry, so the
  // bar splits text | buttons exactly as before; the title only renders here once authored.
  'cookie-consent__text': 'flex flex-col gap-1 sm:flex-1',
  'cookie-consent__title':
    'm-0 [font-size:calc(15px*var(--type-scale,1))] font-semibold leading-snug text-text-primary outline-none',

  'cookie-consent__message':
    'm-0 [font-size:calc(14px*var(--type-scale,1))] leading-relaxed text-text-primary sm:flex-1',

  // One visible focus ring for every control in both layouts (WCAG 2.4.7). The text colour, not the
  // brand colour: it is the one role guaranteed to contrast with the surface the banner sits on,
  // whereas a light brand (Diligently's #ffcf00 on white is ~1.5:1) would draw an invisible ring.
  'cookie-consent__focus':
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary',

  // The link is the TEXT colour and always underlined (#2495). It used to be `text-primary`, which on
  // a light brand colour failed WCAG 1.4.3 (contrast) outright and 1.4.1 (colour as the only cue)
  // with it: measured on Diligently, #ffcf00 on white is ~1.5:1 against the 4.5:1 required. The
  // underline is what marks it as a link now, and semibold sets it apart from the sentence around it.
  'cookie-consent__link':
    'font-semibold text-text-primary underline decoration-1 underline-offset-3 hover:decoration-2 cookie-consent__focus',

  'cookie-consent__actions': 'flex flex-row flex-wrap shrink-0 items-center gap-3',

  // The third, granular-only button in __actions (#1226) — deliberately the lightest-weight of
  // the three: a bare text link, not a bordered button, so Reject/Accept stay the visually
  // dominant choice and Customize reads as the slower, secondary path.
  'cookie-consent__customize':
    'cursor-pointer border-0 bg-transparent p-0 [font-size:calc(14px*var(--type-scale,1))] font-semibold text-text-secondary underline ' +
    'underline-offset-2 hover:text-text-primary cookie-consent__focus',

  'cookie-consent__button':
    'inline-flex items-center justify-center gap-2 ' +
    'rounded-[8px] border-[2px] border-solid px-4 py-2 ' +
    '[font-size:calc(14px*var(--type-scale,1))] font-semibold leading-5 no-underline cursor-pointer select-none ' +
    'transition-colors duration-200 cookie-consent__focus',

  // Same footprint as --reject below (equal size and weight) — the "not a dark pattern" the
  // component's own comment calls for; only fill vs outline differs, not prominence.
  'cookie-consent__button--accept':
    'bg-button-primary text-button-primary-text border-button-primary ' +
    'hover:bg-transparent hover:text-button-primary',

  'cookie-consent__button--reject':
    'bg-transparent text-button-primary border-button-primary ' +
    'hover:bg-button-primary hover:text-button-primary-text',

  // ── Granular category panel (#1226, opt-in — settings.cookie_consent_granular) ─────────────
  // Needs its own `[&[hidden]]:hidden` for the identical reason `.cookie-consent` itself does two
  // shortcuts up: it is a second element on the SAME page independently toggling its own `hidden`
  // attribute (customizeBtn reveals it), so it is just as exposed to the flex/[hidden] specificity
  // tie — the fix does not inherit from the parent.
  //
  // No divider rule of its own: the banner already draws a border-top against the page, and a
  // second hairline 4px below it read as a stray line rather than as structure. The panel is a
  // tinted, rounded tray instead — a filled block groups the three category rows as one settings
  // surface and gives the confirm button a floor to sit on, which the bare rule never did.
  'cookie-consent__panel': 'flex flex-col gap-3 rounded-[12px] bg-surface-alt p-4 ' + '[&[hidden]]:hidden',

  // Each category is a card ON that tray (surface over surface-alt, the inverse of the nesting
  // one level up), so a row reads as one unit — label, toggle and description belong together
  // and the checkbox has an obvious region to sit in instead of floating on shared background.
  'cookie-consent__category': 'flex flex-col gap-1 rounded-[8px] bg-surface px-4 py-3',

  // `min-h` keeps the necessary row (badge, no checkbox) the same height as the two toggle rows,
  // so the tray reads as three even bands. `:has(input)` narrows the pointer cursor to the rows
  // that really are <label>s — the necessary row carries this same class on a plain <div> with
  // nothing to toggle, and a pointer there would promise an interaction that does not exist.
  'cookie-consent__category-header':
    'flex flex-row items-center justify-between gap-3 min-h-[24px] [&:has(input)]:cursor-pointer',

  'cookie-consent__category-label': '[font-size:calc(14px*var(--type-scale,1))] font-semibold text-text-primary',

  // Necessary has no toggle — this badge is what a visitor sees in its place, so the row still
  // reads as "on" rather than looking broken or unfinished next to two real checkboxes.
  'cookie-consent__category-badge':
    'rounded-full bg-surface-alt px-2 py-1 [font-size:calc(11px*var(--type-scale,1))] font-semibold uppercase tracking-[0.04em] text-muted',

  'cookie-consent__category-description':
    'm-0 [font-size:calc(13px*var(--type-scale,1))] leading-relaxed text-text-secondary',

  // A real, accessible native checkbox — not a hand-rolled switch graphic. `accent-primary` is
  // the one-line way to put the client's own brand color on it without owning ::before/::after
  // pseudo-element styling for a fake track+thumb.
  'cookie-consent__toggle': 'h-[20px] w-[20px] shrink-0 cursor-pointer accent-primary cookie-consent__focus',

  // Stops the confirm button stretching to the panel's full width — .cookie-consent__panel is a
  // column flex container, whose default cross-axis stretch would otherwise apply to every child
  // including this one, and the category rows above DO want that stretch (so their own
  // `justify-between` header has the full width to split across).
  'cookie-consent__allow-selection': 'self-start',

  // ── Cookie consent, modal layout (#2495, opt-in — settings.cookie_consent_layout = modal) ───
  // A centred card over a dimmed, slightly blurred page; on a phone a bottom sheet instead, because
  // that is where the thumb is and a centred card on a 375px screen is a card with no margins. The
  // controls inside (buttons, link, granular panel) keep the bar's `cookie-consent__*` keys, so a
  // site that restyled a button restyled it for both layouts. Only the frame and the arrangement
  // have their own keys here. Every value is a palette token, so the card takes the client's brand
  // with no edit, and the motion is `motion-safe:` only (WCAG 2.3.3 / prefers-reduced-motion).
  //
  // The backdrop needs the same `[&[hidden]]:hidden` as `cookie-consent` above, for the same reason.
  // The z-index is Cookiebot's order of magnitude, not a token: a sticky navbar (99 on this
  // template) or a chat widget (often near the 32-bit ceiling) painted ABOVE the dimmed layer reads
  // as usable, even though `inert` already stops it taking a click.
  'cookie-consent-modal':
    'fixed inset-0 z-[2147483600] flex items-end justify-center sm:items-center sm:p-6 ' +
    'bg-[rgb(0_0_0_/_55%)] backdrop-blur-[2px] ' +
    'motion-safe:animate-fade-in motion-safe:animate-duration-200 motion-safe:animate-ease-out ' +
    '[&[hidden]]:hidden',
  // `overscroll-contain` keeps a long granular panel's scroll from chaining into the locked page.
  'cookie-consent-modal__dialog':
    'flex flex-col gap-5 w-full max-h-[85vh] overflow-y-auto overscroll-contain ' +
    'rounded-t-[16px] sm:rounded-[16px] sm:max-w-[34rem] bg-surface p-6 sm:p-8 ' +
    // The bottom sheet clears the iPhone home indicator; the centred card from `sm` up does not need to.
    'pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-8 ' +
    'shadow-[0_24px_64px_rgb(0_0_0_/_25%)] ' +
    'motion-safe:animate-fade-in-up motion-safe:animate-duration-300 motion-safe:animate-ease-out',
  'cookie-consent-modal__top': 'flex flex-col gap-6',
  'cookie-consent-modal__text': 'flex flex-col gap-3',
  // Focused programmatically when the dialog opens (so a screen reader starts at the top and Tab
  // lands on the first button), never by the visitor — hence no ring of its own.
  'cookie-consent-modal__title':
    'm-0 font-brand font-bold [font-size:calc(22px*var(--type-scale,1))] leading-[1.25] text-heading outline-none',
  'cookie-consent-modal__message':
    'm-0 [font-size:calc(15px*var(--type-scale,1))] leading-relaxed text-text-secondary',
  // Reject and Accept side by side at EQUAL width from `sm` up, stacked full-width below it; every
  // button at least 44px tall (WCAG 2.5.5 target size). Equal footprint is the point: the fill vs
  // outline difference is the only thing that separates them, never size or position.
  'cookie-consent-modal__actions': 'grid grid-cols-1 gap-3 sm:grid-cols-2 [&>button]:min-h-[44px]',
  // Customize (granular mode) spans the row under the two choices, as the slower, secondary path —
  // the same text-link weight it has on the bar. It is LAST in the markup too, not moved there with
  // `order`, so Tab reaches it where the eye does (WCAG 2.4.3).
  'cookie-consent-modal__customize':
    'sm:col-span-2 justify-self-center cursor-pointer border-0 bg-transparent px-2 py-0 ' +
    '[font-size:calc(14px*var(--type-scale,1))] font-semibold text-text-secondary underline underline-offset-2 ' +
    'hover:text-text-primary cookie-consent__focus',

  // ── Site footer (Footer.astro, dashboard#1852) ─────────────────────────────
  // Same decision as the consent banner above, for the same reason and one step later. Footer.astro
  // emits semantic class hooks and no visual CSS, and the site layer it defers to — `src/styles/
  // site.css` — ships EMPTY, so `.site-footer` et al. had no rule anywhere in a generated repo:
  // every provisioned site ended in a black-on-white column of browser-default bullet lists at the
  // viewport edge. "The client will write it" is not a default, it is a bill, and it was being sent
  // to every client at once. Measured before this landed: raw-operations' `site.css` was still the
  // verbatim 4-line "intentionally empty" comment, while rebelia had paid the bill by hand.
  //
  // Here rather than in the starter's site.css because site files are copied ONCE, at provisioning,
  // and never re-synced (dashboard#1694) — a fix there reaches future clients only, and leaves the
  // live ones that actually have this defect with it forever. A core shortcut reaches them all on
  // the next pin bump, and a site still overrides any key below in its own src/uno.ts, where site
  // keys win on collision with no !important.
  //
  // Every value is a palette token, so the footer inherits a client's brand with no edit at all —
  // and inverts correctly on a dark-themed one, which a literal could not.
  'site-footer':
    'section-y bg-surface-alt border-0 border-t border-solid border-border ' +
    'text-text-secondary [font-size:calc(0.95rem*var(--type-scale,1))] leading-relaxed footer-anchors',
  // Its own key rather than more classes on `site-footer`, so a site that wants a different band
  // redefines one and keeps the other — the split `cookie-consent__link` already has. Descendant
  // selectors because the anchors come from CMS data, not from a class core can put on them.
  'footer-anchors':
    '[&_a]:text-text-primary [&_a:hover]:text-primary [&_a:hover]:underline ' +
    '[&_a:focus-visible]:text-primary [&_a:focus-visible]:underline',
  'footer-inner': 'container-global grid gap-8',
  'footer-brand': 'max-h-12 w-auto justify-self-start',
  'footer-columns': 'grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-x-8 gap-y-6',
  'footer-column-heading': 'text-heading font-semibold mb-2',
  'footer-links': 'list-reset [&>li+li]:mt-1.5',
  // The last register in the footer, and it gets the hairline rather than a heading it has no room
  // for. Core renders each social link's label as the bare provider key (`facebook`), so the
  // capital belongs here — a site that wants icons redefines this key against `[data-social]`.
  'footer-social': 'list-reset flex flex-wrap gap-4 pt-6 border-0 border-t border-solid border-border [&_a]:capitalize',
  // `company_text` is CMS rich text — one or more <p>, which the site's global.css resets to
  // `margin: 0`, so consecutive paragraphs would collide without this.
  // `[&_a]:underline` (dashboard#1952 follow-up): `footer-anchors` above (via `site-footer`)
  // already gives a link in here a colour change on hover/focus, but nothing at rest — still a
  // WCAG 1.4.1 gap, same as `rich-body`.
  'footer-legal': '[&>p+p]:mt-2 [&_a]:underline',
}

/**
 * A site's `brand.colors` as UnoCSS theme colors, and the guard that the palette is complete:
 *
 *   export default defineConfig({
 *     presets: [presetUno()],
 *     content: { filesystem: [...] },
 *     theme: { colors: resolveThemeColors(cmsConfig.brand.colors) },
 *     shortcuts: { ...coreShortcuts, ...siteUno.shortcuts },
 *   })
 *
 * Each color resolves to a CSS custom property with the site value as fallback, so a build-time
 * palette injected from the CMS API (see Layout.astro) rethemes everything without touching
 * components.
 *
 * A site's palette is merged OVER core's neutral defaults, so it declares only the keys it wants
 * to differ (dashboard #1195) and a partial palette can no longer render an unstyled block. Keys
 * the site adds beyond the required set pass through untouched, as they always did.
 *
 * The throw is kept, but it can now only fire on a key added to REQUIRED_PALETTE_KEYS without a
 * matching NEUTRAL_PALETTE_DEFAULTS entry - i.e. a core authoring mistake, not a site's problem.
 * tests/uno.core.test.ts pins the two lists in sync so that stays theoretical.
 *
 * Keep `theme` an inline object literal at the call site: assigning a pre-typed one makes
 * TypeScript infer UnoCSS's Theme generic from it, which then rejects `presetUno()`.
 */
export function resolveThemeColors(colors: Record<string, string>): Record<string, string> {
  const merged: Record<string, string> = { ...NEUTRAL_PALETTE_DEFAULTS, ...colors }

  const missing = REQUIRED_PALETTE_KEYS.filter((key) => !(key in merged))
  if (missing.length > 0) {
    throw new Error(
      `Core palette keys have no value: ${missing.join(', ')}. Core blocks reference these as ` +
        'theme colors and UnoCSS emits nothing for an unknown color name, so the affected blocks ' +
        'would render unstyled. Every REQUIRED_PALETTE_KEYS entry needs a NEUTRAL_PALETTE_DEFAULTS ' +
        'value in core/uno.core.ts; a site may then override any subset in cms.config.ts.',
    )
  }

  return Object.fromEntries(Object.entries(merged).map(([key, value]) => [key, `var(--color-${key}, ${value})`]))
}
