# TechAeros Store Builder — Fable Spec

---

## BLOCKS

BLOCK: HeroBanner | TIER: free | VARIANTS: 4
PROPS: variant:select:classic:classic|split|minimal|spotlight, title:text:"Welcome to my store":max 80 chars, subtitle:textarea:"":max 160 chars, bgImage:text:"":valid image URL, ctaLabel:text:"Browse Assets":max 24 chars, ctaHref:text:"#products":relative or https, align:select:center:left|center, overlayOpacity:number:0.55:0–0.9 step 0.05, height:select:md:sm|md|lg, paddingX:number:24:0–128, paddingY:number:64:0–160, bgColor:custom:#0b0f1a:hex
VARIANTS:
- classic — full-bleed bg image, dark overlay, centered title/CTA
- split — text left, image right in rounded frame
- minimal — no image, gradient bg, oversized typography
- spotlight — floating glass card over blurred bgImage
RESPONSIVE: split stacks column-reverse on mobile; title uses clamp(1.75rem,5vw,3.5rem); height sm/md/lg = 40/55/75vh desktop, min 320px mobile
DATA: static
EDGE_CASES: missing bgImage falls back to gradient from bgColor; title clamped to 2 lines; empty ctaLabel hides button
COMPONENT_FILE: HeroBanner/index.tsx

---

BLOCK: StoreBio | TIER: free | VARIANTS: 3
PROPS: variant:select:card:card|inline|cover, showAvatar:radio:true:boolean, showStats:radio:true:boolean, bioOverride:textarea:"":max 500 chars empty=API bio, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- card — centered card with avatar, name, verified badge, bio, stat chips
- inline — horizontal row, avatar left, stats right
- cover — store banner image with overlapping avatar, bio below
RESPONSIVE: inline collapses to stacked center on mobile; stat chips wrap; avatar 96px desktop / 72px mobile
DATA: api:GET /api/stores/:storeId
EDGE_CASES: missing avatar renders initials circle; API failure hides stats and uses bioOverride only; cover without banner falls back to card
COMPONENT_FILE: StoreBio/index.tsx

---

BLOCK: AnnouncementBar | TIER: free | VARIANTS: 2
PROPS: variant:select:static:static|marquee, text:text:"🎉 New assets just dropped!":max 140 chars, icon:select:megaphone:lucide name list, textColor:custom:#ffffff:hex, dismissible:radio:false:boolean, paddingX:number:16:0–128, paddingY:number:10:0–64, bgColor:custom:#6366f1:hex
VARIANTS:
- static — single centered line with icon
- marquee — continuously scrolling text loop
RESPONSIVE: text truncates with ellipsis on static mobile; marquee speed constant across breakpoints
DATA: static
EDGE_CASES: empty text renders nothing; marquee disabled under prefers-reduced-motion (falls back to static); dismissal stored in sessionStorage, hidden client-side only after mount
COMPONENT_FILE: AnnouncementBar/index.tsx

---

BLOCK: Heading | TIER: free | VARIANTS: 3
PROPS: variant:select:plain:plain|accent|eyebrow, text:text:"Section Title":max 80 chars, level:select:h2:h2|h3|h4, align:select:left:left|center|right, textColor:custom:#f8fafc:hex, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:16:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- plain — bare heading
- accent — heading with short accent underline bar
- eyebrow — small uppercase accent label above heading
RESPONSIVE: font-size clamp per level; align forced center on mobile only if variant=eyebrow
DATA: static
EDGE_CASES: empty text renders nothing; level controls semantics, size controlled by variant+level pair
COMPONENT_FILE: Heading/index.tsx

---

BLOCK: RichText | TIER: free | VARIANTS: 1
PROPS: content:textarea:"Tell your story…":markdown subset (bold, italic, links, lists, h3) max 4000 chars, align:select:left:left|center, textColor:custom:#cbd5e1:hex, maxWidth:number:720:320–1200, paddingX:number:24:0–128, paddingY:number:32:0–160, bgColor:custom:transparent:hex|transparent
RESPONSIVE: maxWidth caps line length; 16px base mobile, 17px desktop, prose spacing scale
DATA: static
EDGE_CASES: markdown sanitized server-side, raw HTML stripped; external links forced rel=noopener target=_blank
COMPONENT_FILE: RichText/index.tsx

---

BLOCK: Spacer | TIER: free | VARIANTS: 1
PROPS: height:number:48:8–240 step 8, mobileHeight:number:24:0–240 0=same as height, paddingX:number:0:0–128, paddingY:number:0:0–160, bgColor:custom:transparent:hex|transparent
RESPONSIVE: uses mobileHeight below md breakpoint
DATA: static
EDGE_CASES: renders aria-hidden div; visible dashed outline only in editor
COMPONENT_FILE: Spacer/index.tsx

---

BLOCK: Divider | TIER: free | VARIANTS: 3
PROPS: variant:select:line:line|gradient|icon, color:custom:#334155:hex, thickness:number:1:1–8, widthPct:number:100:20–100 step 10, icon:select:sparkles:lucide name list, paddingX:number:24:0–128, paddingY:number:24:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- line — solid horizontal rule
- gradient — fading-edges gradient line
- icon — line split by centered icon
RESPONSIVE: widthPct respected at all breakpoints, centered
DATA: static
EDGE_CASES: icon variant ignores thickness >4
COMPONENT_FILE: Divider/index.tsx

---

BLOCK: ProductGrid | TIER: free | VARIANTS: 3
PROPS: variant:select:grid:grid|masonry|compact, columns:select:3:2|3|4, maxItems:number:8:1–24, sortBy:select:newest:newest|popular|price-asc|price-desc, category:select:all:options fetched from store categories, showPrice:radio:true:boolean, showRating:radio:true:boolean, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- grid — uniform cards with thumbnail, name, price, rating
- masonry — variable-height cards, thumbnail aspect preserved
- compact — dense horizontal list rows, small thumbs
RESPONSIVE: columns map 4→2→1 and 3→2→1 (desktop→tablet→mobile); compact stays 1-col always
DATA: api:GET /api/stores/:storeId/products?sort=&category=&limit=
EDGE_CASES: zero products renders EmptyState illustration; missing thumbnail uses placeholder; out-of-stock badge overlays card; uses shared ProductCard child component
COMPONENT_FILE: ProductGrid/index.tsx

---

BLOCK: CTASection | TIER: free | VARIANTS: 3
PROPS: variant:select:banner:banner|boxed|split, title:text:"Ready to level up your game?":max 80 chars, subtitle:text:"":max 140 chars, buttonLabel:text:"Shop Now":max 24 chars, buttonHref:text:"#products":relative or https, buttonIcon:select:arrow-right:lucide name list, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:56:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- banner — full-width gradient strip, inline title + button
- boxed — rounded card with centered content
- split — title/subtitle left, button right
RESPONSIVE: split and banner stack centered on mobile; button full-width below 480px
DATA: static
EDGE_CASES: empty buttonLabel hides button leaving text-only section
COMPONENT_FILE: CTASection/index.tsx

---

BLOCK: ImageBlock | TIER: free | VARIANTS: 2
PROPS: variant:select:plain:plain|framed, src:text:"":valid image URL required, alt:text:"":max 120 chars, caption:text:"":max 140 chars, rounded:select:md:none|md|xl, maxWidth:number:960:320–1280, align:select:center:left|center|right, href:text:"":optional link, paddingX:number:24:0–128, paddingY:number:32:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- plain — bare image, caption below
- framed — border, shadow, caption bar inside frame
RESPONSIVE: width 100% up to maxWidth; next/image with sizes attr
DATA: static
EDGE_CASES: missing src shows editor placeholder, renders nothing in Render; broken image onError swaps to placeholder
COMPONENT_FILE: ImageBlock/index.tsx

---

BLOCK: SocialLinks | TIER: free | VARIANTS: 3
PROPS: variant:select:row:row|buttons|cards, links:array:[]:items {platform:select discord|youtube|x|twitch|tiktok|github|roblox|website, url, label max 30} max 8, size:select:md:sm|md|lg, iconColor:custom:#cbd5e1:hex, align:select:center:left|center, paddingX:number:24:0–128, paddingY:number:32:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- row — bare icon row with hover lift
- buttons — labeled pill buttons with platform icons
- cards — platform cards showing label/handle
RESPONSIVE: row wraps; buttons stack 2-col mobile; cards 4→2→1
DATA: static
EDGE_CASES: invalid/non-https URLs filtered out at render; unknown platform falls back to globe icon; empty links renders nothing
COMPONENT_FILE: SocialLinks/index.tsx

---

BLOCK: FeaturedProduct | TIER: pro | VARIANTS: 3
PROPS: variant:select:showcase:showcase|banner|card, productId:custom:"":product picker field required, badgeText:text:"Featured":max 20 chars, badgeIcon:select:star:lucide name list, showGallery:radio:true:boolean, ctaLabel:text:"View Asset":max 24 chars, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:56:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- showcase — large media left, title/price/description/CTA right
- banner — wide horizontal strip, thumb + name + price + CTA
- card — single oversized centered card with glow border
RESPONSIVE: showcase stacks media-first on mobile; banner wraps to 2-row layout
DATA: api:GET /api/products/:id
EDGE_CASES: deleted/unpublished product renders nothing in Render but shows warning placeholder in editor; showGallery falls back to single thumb if <2 images
COMPONENT_FILE: FeaturedProduct/index.tsx

---

BLOCK: ProductCarousel | TIER: pro | VARIANTS: 2 [COMPLEX]
PROPS: variant:select:cards:cards|spotlight, title:text:"Featured Assets":max 60 chars, maxItems:number:12:3–20, sortBy:select:popular:newest|popular|price-asc|price-desc, autoplay:radio:false:boolean, intervalMs:number:4000:2000–10000 step 500, showArrows:radio:true:boolean, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- cards — scroll-snap horizontal card row with arrow controls
- spotlight — center slide scaled up, side slides dimmed
RESPONSIVE: 4 visible desktop / 2.5 tablet / 1.2 mobile (peek); arrows hidden on touch, swipe native
DATA: api:GET /api/stores/:storeId/products?sort=&limit=
EDGE_CASES: <3 products falls back to static centered row; autoplay pauses on hover/focus and disabled under prefers-reduced-motion; uses shared Carousel + ProductCard children
COMPONENT_FILE: ProductCarousel/index.tsx

---

BLOCK: ImageGallery | TIER: pro | VARIANTS: 3
PROPS: variant:select:grid:grid|masonry|filmstrip, images:array:[]:items {src, alt, caption} max 12, columns:select:3:2|3|4, gap:number:12:4–32, rounded:select:md:none|md|xl, lightbox:radio:true:boolean, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- grid — uniform aspect tiles
- masonry — CSS columns waterfall
- filmstrip — horizontal scroll-snap strip
RESPONSIVE: columns 4/3→2→2, filmstrip shows 1.3 tiles mobile; lightbox swipe-enabled on touch
DATA: static
EDGE_CASES: empty array shows editor placeholder, renders nothing live; lightbox is client-only portal mounted after hydration; uses shared Lightbox child component
COMPONENT_FILE: ImageGallery/index.tsx

---

BLOCK: VideoEmbed | TIER: pro | VARIANTS: 2
PROPS: variant:select:plain:plain|cinematic, url:text:"":YouTube/Vimeo URL only validated, title:text:"":max 80 chars, maxWidth:number:880:320–1280, rounded:select:xl:none|md|xl, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- plain — bare 16:9 embed
- cinematic — accent glow, title caption, dark vignette frame
RESPONSIVE: 16:9 aspect-ratio box, full width to maxWidth
DATA: static
EDGE_CASES: non-whitelisted URL renders warning in editor, nothing live; lazy facade pattern — static thumbnail + play button SSR, iframe injected on click
COMPONENT_FILE: VideoEmbed/index.tsx

---

BLOCK: FAQAccordion | TIER: pro | VARIANTS: 2
PROPS: variant:select:bordered:bordered|minimal, title:text:"Frequently Asked Questions":max 60 chars, items:array:2 sample QAs:items {question max 120, answer max 600} max 12, allowMultiple:radio:false:boolean, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- bordered — each item a rounded card with chevron
- minimal — flat list with divider lines
RESPONSIVE: single column all breakpoints, maxWidth 760 centered
DATA: static
EDGE_CASES: empty items renders nothing; answers render sanitized line breaks only; built on shadcn Accordion, first item open by default in editor only
COMPONENT_FILE: FAQAccordion/index.tsx

---

BLOCK: FeatureList | TIER: pro | VARIANTS: 3
PROPS: variant:select:grid:grid|list|centered, title:text:"":max 60 chars, items:array:3 samples:items {icon:lucide select, heading max 40, text max 160} max 8, columns:select:3:2|3|4, iconColor:custom:#6366f1:hex, iconStyle:select:circle:plain|circle|square, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- grid — icon-top cards in columns
- list — icon-left rows, single column
- centered — narrow centered stack, large icons
RESPONSIVE: grid columns →2 tablet →1 mobile; list rows keep icon-left at all sizes
DATA: static
EDGE_CASES: unknown icon name resolves to sparkles via resolveIcon fallback
COMPONENT_FILE: FeatureList/index.tsx

---

BLOCK: StatsBar | TIER: pro | VARIANTS: 3
PROPS: variant:select:strip:strip|cards|minimal, autoStats:radio:true:boolean, manualStats:array:[]:items {value max 12, label max 24, icon:lucide select} max 6, countUp:radio:true:boolean, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:40:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- strip — single row with vertical separators
- cards — individual stat cards with icons
- minimal — large numbers, tiny labels, no chrome
RESPONSIVE: 4-across desktop → 2x2 grid mobile
DATA: api:GET /api/stores/:storeId (when autoStats)
EDGE_CASES: countUp animates only after IntersectionObserver fires post-mount, SSR renders final values; autoStats failure falls back to manualStats; both empty renders nothing
COMPONENT_FILE: StatsBar/index.tsx

---

BLOCK: ReviewsWall | TIER: pro | VARIANTS: 3
PROPS: variant:select:wall:wall|carousel|spotlight, source:select:api:api|manual, manualItems:array:[]:items {author max 40, text max 300, rating 1–5} max 9, maxItems:number:6:1–9, minRating:number:4:1–5, showAvatars:radio:true:boolean, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- wall — masonry quote cards with star rows
- carousel — horizontal sliding testimonial cards
- spotlight — one large rotating quote with author line
RESPONSIVE: wall 3→2→1 columns; spotlight quote text clamps to 4 lines mobile
DATA: api:GET /api/stores/:storeId/reviews?minRating=&limit=
EDGE_CASES: zero qualifying reviews falls back to manualItems, both empty renders nothing; long review text clamped with line-clamp; api reviews always attributed to real buyer username
COMPONENT_FILE: ReviewsWall/index.tsx

---

BLOCK: ContactCard | TIER: pro | VARIANTS: 2
PROPS: variant:select:card:card|strip, title:text:"Get in touch":max 60 chars, note:textarea:"":max 200 chars, methods:array:[]:items {type:select email|discord|x|website, value, label max 30} max 5, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- card — centered card, methods as icon rows
- strip — horizontal band, methods inline
RESPONSIVE: strip stacks on mobile; method rows full-width tap targets 44px min
DATA: static
EDGE_CASES: email type renders mailto link; empty methods renders title+note only
COMPONENT_FILE: ContactCard/index.tsx

---

BLOCK: Columns | TIER: pro | VARIANTS: 4 [COMPLEX]
PROPS: variant:select:50-50:50-50|66-33|33-66|thirds, gap:number:24:8–64 step 8, verticalAlign:select:top:top|center|bottom, paddingX:number:24:0–128, paddingY:number:32:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- 50-50 — two equal DropZones
- 66-33 — wide left, narrow right
- 33-66 — narrow left, wide right
- thirds — three equal DropZones
RESPONSIVE: all column layouts stack to single column on mobile, left zone first
DATA: static
EDGE_CASES: zones keyed col-0/col-1/col-2 stable across variant switches (switching thirds→50-50 orphans col-2 content — surface warning in editor); Columns disallowed inside Columns, depth 1 only
COMPONENT_FILE: Columns/index.tsx

---

BLOCK: CountdownDeal | TIER: elite | VARIANTS: 2 [COMPLEX]
PROPS: variant:select:banner:banner|card, title:text:"Limited-Time Offer":max 60 chars, endsAt:custom:"":datetime-local field ISO string required, expiredText:text:"This offer has ended":max 80 chars, productId:custom:"":product picker optional, ctaLabel:text:"Grab the Deal":max 24 chars, ctaHref:text:"":relative or https, accentColor:custom:#f59e0b:hex, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:#1a1325:hex|transparent
VARIANTS:
- banner — horizontal strip, title left, flip-digit timer right
- card — centered card, timer above CTA, optional product thumb
RESPONSIVE: timer digit boxes shrink 64px→44px mobile; banner stacks
DATA: static (optional api:GET /api/products/:id)
EDGE_CASES: SSR renders static target date text, ticking starts after mount (mounted flag) to avoid hydration mismatch; past endsAt renders expiredText; invalid date renders nothing in Render
COMPONENT_FILE: CountdownDeal/index.tsx

---

BLOCK: DiscordInvite | TIER: elite | VARIANTS: 2
PROPS: variant:select:card:card|banner, serverName:text:"My Studio Discord":max 50 chars, inviteUrl:text:"":must match discord.gg or discord.com/invite, description:text:"":max 120 chars, memberText:text:"":max 30 chars, showOnlineDot:radio:true:boolean, accentColor:custom:#5865F2:hex, paddingX:number:24:0–128, paddingY:number:40:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- card — Discord-style server card with join button
- banner — slim full-width strip with inline join button
RESPONSIVE: card maxWidth 480 centered; banner stacks on mobile
DATA: static
EDGE_CASES: non-Discord URL blocked by field validation, renders nothing live; memberText is manual (no live fetch — CORS/ToS)
COMPONENT_FILE: DiscordInvite/index.tsx

---

BLOCK: NewsletterSignup | TIER: elite | VARIANTS: 2
PROPS: variant:select:inline:inline|card, title:text:"Get notified on new drops":max 60 chars, subtitle:text:"":max 120 chars, buttonLabel:text:"Subscribe":max 20 chars, placeholder:text:"you@email.com":max 40 chars, successMessage:text:"You're in! 🎉":max 60 chars, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- inline — single-row input + button strip
- card — boxed centered form with title/subtitle
RESPONSIVE: inline collapses to stacked input/button mobile
DATA: api:POST /api/stores/:storeId/subscribers
EDGE_CASES: client email regex validation pre-submit; duplicate email returns friendly already-subscribed state; hidden honeypot field rejects bots; submit disabled while pending; no fetch on mount (no hydration mismatch)
COMPONENT_FILE: NewsletterSignup/index.tsx

---

BLOCK: TeamShowcase | TIER: elite | VARIANTS: 3
PROPS: variant:select:grid:grid|row|spotlight, title:text:"Meet the Team":max 60 chars, members:array:[]:items {name max 40, role max 40, avatarUrl, socialUrl optional} max 12, columns:select:4:3|4, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- grid — avatar cards in columns
- row — compact horizontal avatar strip with tooltips
- spotlight — first member large, rest in small grid
RESPONSIVE: grid 4→3→2; row wraps; spotlight stacks lead-first mobile
DATA: static
EDGE_CASES: missing avatarUrl renders initials circle; empty members renders nothing
COMPONENT_FILE: TeamShowcase/index.tsx

---

BLOCK: Timeline | TIER: elite | VARIANTS: 2
PROPS: variant:select:vertical:vertical|horizontal, title:text:"Roadmap":max 60 chars, items:array:3 samples:items {date max 20, heading max 60, text max 200, icon:lucide select, status:select done|active|planned} max 10, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- vertical — left rail with status-colored nodes
- horizontal — desktop horizontal track with cards above/below
RESPONSIVE: horizontal collapses to vertical below lg breakpoint
DATA: static
EDGE_CASES: status drives node color (done=green, active=accent pulse, planned=muted); empty items renders nothing
COMPONENT_FILE: Timeline/index.tsx

---

BLOCK: BadgeShowcase | TIER: elite | VARIANTS: 2
PROPS: variant:select:row:row|grid, autoBadges:radio:true:boolean, manualBadges:array:[]:items {icon:lucide select, label max 24, color hex} max 8, size:select:md:sm|md|lg, paddingX:number:24:0–128, paddingY:number:32:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- row — centered horizontal badge chips
- grid — badge tiles with icon + label stacked
RESPONSIVE: row wraps; grid 4→2 mobile
DATA: api:GET /api/stores/:storeId (badge flags, when autoBadges)
EDGE_CASES: auto badges merged before manual, deduped by label; API failure shows manual only; both empty renders nothing
COMPONENT_FILE: BadgeShowcase/index.tsx

---

BLOCK: LogoMarquee | TIER: elite | VARIANTS: 2
PROPS: variant:select:marquee:marquee|static, title:text:"Trusted by creators at":max 60 chars, logos:array:[]:items {src, alt max 40, href optional} max 12, speed:select:normal:slow|normal|fast, grayscale:radio:true:boolean, paddingX:number:24:0–128, paddingY:number:40:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- marquee — infinite auto-scrolling logo loop
- static — centered wrapping logo grid
RESPONSIVE: logo height 40px desktop / 28px mobile; marquee duplicates track for seamless loop
DATA: static
EDGE_CASES: prefers-reduced-motion forces static; <4 logos forces static; grayscale lifts to color on hover
COMPONENT_FILE: LogoMarquee/index.tsx

---

BLOCK: AudioPreview | TIER: pro | VARIANTS: 2
PROPS: variant:select:waveform:waveform|minimal, title:text:"":max 60 chars, src:text:"":valid audio URL required (mp3/ogg/wav/flac), showDuration:radio:true:boolean, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:32:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- waveform — native <audio> styled player with progress bar, play/pause, time display, volume slider, rendered in a card
- minimal — small inline play/pause pill with title and duration, no card chrome
RESPONSIVE: waveform player full-width up to 720px max; minimal pill wraps text on mobile
DATA: static (src is a CDN URL to an audio file, same as product asset URLs)
EDGE_CASES: invalid/non-whitelisted src shows editor placeholder, renders nothing live; player is client-only (mounted flag) to avoid SSR audio API errors; autoplay never enabled; keyboard accessible (Space = play/pause)
COMPONENT_FILE: AudioPreview/index.tsx

---

BLOCK: 3DModelViewer | TIER: elite | VARIANTS: 2 [LOW PRIORITY]
PROPS: variant:select:plain:plain|showcase, src:text:"":valid .glb or .gltf URL required, alt:text:"":max 80 chars, autoRotate:radio:true:boolean, cameraControls:radio:true:boolean, skyboxImage:text:"":optional HDR/EXR URL for environment lighting, accentColor:custom:#6366f1:hex, height:number:480:240–720, paddingX:number:24:0–128, paddingY:number:48:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- plain — bare model-viewer canvas in rounded container
- showcase — model-viewer with title/alt caption bar and loading spinner overlay
RESPONSIVE: height prop in px desktop; mobile min-height 300px, touch-rotate enabled
DATA: static (src is a CDN URL to a .glb file)
EDGE_CASES: uses <model-viewer> web component (Google, Apache 2.0) loaded via CDN script tag; client-only render (SSR shows placeholder); invalid src shows error state; large files show skeleton while loading; editor renders placeholder image, not the full model-viewer (too heavy for panel)
COMPONENT_FILE: ModelViewer/index.tsx
IMPLEMENTATION_NOTE: Load <script type="module" src="https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js"> lazily in useEffect, only when block is mounted. Declare global JSX type for <model-viewer> element.

---

BLOCK: Tabs | TIER: elite | VARIANTS: 2 [COMPLEX]
PROPS: variant:select:underline:underline|pills, tabs:array:2 sample tabs:items {label max 24, icon:lucide select optional} max 5, accentColor:custom:#6366f1:hex, paddingX:number:24:0–128, paddingY:number:40:0–160, bgColor:custom:transparent:hex|transparent
VARIANTS:
- underline — text tabs with sliding accent underline
- pills — rounded pill buttons
RESPONSIVE: tab bar horizontally scrollable on mobile with edge fade
DATA: static
EDGE_CASES: one DropZone per tab keyed tab-0..tab-4 by index (not label); deleting a tab orphans its zone — editor warning required; all panels SSR-rendered and CSS-hidden (no conditional mount); first tab active by default
COMPONENT_FILE: Tabs/index.tsx

---

## IMPLEMENTATION NOTES

- **Puck 0.18 + React 19**: Never use defaultProps (removed in React 19). Define defaults only in Puck `defaultProps` config. Wrap `<Puck>` in a client-only route; `<Render>` is safe in Server Components.

- **SSR data pattern (critical)**: Do NOT fetch in blocks with useEffect. Fetch once server-side, pass via Puck's `metadata` prop on `<Render metadata={{store, products, reviews}}>`. Blocks read `puck.metadata`. In the editor, use `resolveData` per-block. Zero hydration mismatches, zero waterfalls.

- **Blocks needing useEffect**: CountdownDeal (ticking), StatsBar countUp, AnnouncementBar dismissal, ImageGallery lightbox, NewsletterSignup submit. Pattern: SSR renders static final state; `mounted` flag (set in useEffect) enables animation/interactivity. Never branch markup on `typeof window`.

- **Hydration gotchas**: No Date.now()/Math.random() in render. CountdownDeal computes remaining time only post-mount. Marquee/carousel autoplay starts post-mount. suppressHydrationWarning is a last resort.

- **Keys**: Never use array index as React key for items that animate/reorder. Derive key from content hash or add hidden `_id` via field `defaultItemProps`.

- **Zones**: Use `<DropZone zone="col-0">` (Puck 0.18 API). Zone names must be stable string literals per slot index, never derived from user-editable labels. Restrict nesting with `allow`/`disallow` props. No Columns/Tabs inside themselves.

- **Color picker**: `type:'custom'`, render `<input type="color">` plus a hex text input and a "transparent" toggle. Store as string ('#rrggbb' | 'transparent'). Shared component: `fields/ColorField.tsx`.

- **Icon pattern**: `type:'select'` with a curated ~40-name option list. Resolve via `lib/resolveIcon.ts` — a static `Record<string, LucideIcon>` map (NOT dynamic import from lucide barrel — kills tree-shaking). Fallback: sparkles.

- **Responsive pattern**: Pure Tailwind breakpoint classes from typed props via class-map objects (e.g. `colsMap = {2:'sm:grid-cols-2', 3:'sm:grid-cols-2 lg:grid-cols-3'}`). Never template-string Tailwind classes (purge breaks). Arbitrary values only for user colors/padding via inline `style`.

- **Variant switching**: One component file per block. `switch` over internal layout subcomponents declared in the same file, all sharing one props interface.

- **Scale/sizing**: Every block renders `<SectionWrapper paddingX paddingY bgColor>` — full-bleed background, inner `mx-auto max-w-[1200px]` content rail. Padding props applied via inline style with mobile clamp.

- **Tier gating**: Filter `config.components` server-side per store tier before passing to `<Puck>` and `<Render>`. Validate saved JSON on save — strip blocks above tier (hides on downgrade, does not delete).

- **Hardest blocks** (budget extra time): Tabs, Columns, ProductCarousel, CountdownDeal, ImageGallery.

---

## FOLDER STRUCTURE

```
store-builder/
├── index.ts
├── config.tsx
├── types.ts
├── blocks/
│   ├── HeroBanner/index.tsx
│   ├── StoreBio/index.tsx
│   ├── AnnouncementBar/index.tsx
│   ├── Heading/index.tsx
│   ├── RichText/index.tsx
│   ├── Spacer/index.tsx
│   ├── Divider/index.tsx
│   ├── ProductGrid/index.tsx
│   ├── FeaturedProduct/index.tsx
│   ├── ProductCarousel/index.tsx
│   ├── CTASection/index.tsx
│   ├── CountdownDeal/index.tsx
│   ├── ImageBlock/index.tsx
│   ├── ImageGallery/index.tsx
│   ├── VideoEmbed/index.tsx
│   ├── FAQAccordion/index.tsx
│   ├── FeatureList/index.tsx
│   ├── StatsBar/index.tsx
│   ├── ReviewsWall/index.tsx
│   ├── SocialLinks/index.tsx
│   ├── ContactCard/index.tsx
│   ├── DiscordInvite/index.tsx
│   ├── NewsletterSignup/index.tsx
│   ├── TeamShowcase/index.tsx
│   ├── Timeline/index.tsx
│   ├── BadgeShowcase/index.tsx
│   ├── LogoMarquee/index.tsx
│   ├── Columns/index.tsx
│   ├── Tabs/index.tsx
│   ├── AudioPreview/index.tsx
│   └── ModelViewer/index.tsx
├── shared/
│   ├── SectionWrapper.tsx
│   ├── ProductCard.tsx
│   ├── Carousel.tsx
│   ├── Lightbox.tsx
│   ├── EmptyState.tsx
│   ├── SkeletonCard.tsx
│   └── StarRating.tsx
├── fields/
│   ├── ColorField.tsx
│   ├── IconField.tsx
│   ├── ProductPickerField.tsx
│   └── DateTimeField.tsx
├── lib/
│   ├── resolveIcon.ts
│   ├── tierGates.ts
│   ├── api.ts
│   ├── validators.ts
│   └── sanitizeMarkdown.ts
└── render/
    ├── StorePageRender.tsx
    └── getStoreMetadata.server.ts
```

---

## TIER GATES

```js
{
  free:  ["HeroBanner","StoreBio","AnnouncementBar","Heading","RichText","Spacer","Divider","ProductGrid","CTASection","ImageBlock","SocialLinks"],
  pro:   [...free, "FeaturedProduct","ProductCarousel","ImageGallery","VideoEmbed","FAQAccordion","FeatureList","StatsBar","ReviewsWall","ContactCard","Columns","AudioPreview"],
  elite: [...pro, "CountdownDeal","DiscordInvite","NewsletterSignup","TeamShowcase","Timeline","BadgeShowcase","LogoMarquee","Tabs","ModelViewer"]
}
```

---

## CHILD COMPONENT FLAGS

- ProductGrid / FeaturedProduct / ProductCarousel → `shared/ProductCard.tsx` + `StarRating.tsx`
- ProductCarousel / ReviewsWall (carousel variant) → `shared/Carousel.tsx`
- ImageGallery → `shared/Lightbox.tsx`
- ProductGrid / ReviewsWall empty states → `shared/EmptyState.tsx`
- All blocks → `shared/SectionWrapper.tsx`
