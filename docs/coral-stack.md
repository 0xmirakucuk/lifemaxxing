# Coral Stack (second theme)

The default visual style; the original Lavender theme stays selectable
(Settings → Appearance → Lavender / Coral). The choice is stored on the device only
(`kv: theme_style`) and is not synced. Light, dark and system all work with it.

Tokens live in `src/theme/tokens.ts` (`palettes.coral`); layout pieces in
`src/components/CoralStack.tsx`. `useTheme().coral` is true when it is active.

![Coral Stack, light and dark](screenshots/coral-stack.png)

## Decisions

| Topic | Decision |
|---|---|
| Ground | Flat warm stone `#E3E1D8` (dark: charcoal `#161513`). No accent glow. |
| Accent | Ink (`#141311` / `#F2EFE8`) does the work: progress rings, bars, selected chips and segments. |
| Coral `#F67462` | Only the one loud action (Start focus via `Button variant="peach"`), the streak flame and the level sparkle. No coral CTA on Home. |
| Cards | Soft, low-chroma tints of each Life Area color: `areaTint(color, scheme)`. Dark uses deep tints with light text. |
| Layout | Home is one tucked stack (`CardStack` / `StackCard`): Today, Level, then today's quests. Each card overlaps the one above by its 32pt radius. No shadows. |
| Glass | Top bar (avatar, search, "+"), tab bar and bottom sheets. The "+" is plain glass, not tinted. Focus has no top bar. |
| Type | Google Sans Flex (400/500/600/700) via `@expo-google-fonts/google-sans-flex`. `Txt` maps the weight to the matching face; inputs set the family too. |
| Controls | Segmented: hairline ink capsule, selected option filled ink. Secondary actions: `Button variant="outline"` and `IconButton tone="outline"`. |
| Focus | Faint coral-tinted ground (`focusBg`) with the sparkle as a watermark (`focusMark`), thin ink ring, regular-weight timer. |
| Add sheet | 2×2 grid of tinted tiles. |
| Welcome | The reference splash: value words in tone-on-tone coral, the sparkle, "Lifemaxx." in ink, coral "Get started". Onboarding steps follow the tokens (ink Continue, ink checks). |

## Palette

| Token | Light | Dark |
|---|---|---|
| `bg` | `#E3E1D8` | `#161513` |
| `surface` | `#F6F5F0` | `#22201D` |
| `surfaceAlt` | `#EAE8E0` | `#2C2A26` |
| `text` / `accent` | `#141311` | `#F2EFE8` |
| `textMuted` | `#6A665D` | `#A29D93` |
| `border` | `#D6D3C9` | `#34312C` |
| `cta` (coral) | `#F67462` | `#F67462` |
| `peach` (flame, sparkle) | `#E65F4C` | `#F67462` |
| `focusBg` / `focusMark` | `#EFE6DF` / `#E8D3C8` | `#2A1A16` / `#4D2A21` |

## Not yet restyled

The illustrated hero banners (Area detail, Goal detail, Achievements) keep their
dark art scenes in both styles. Other screens follow the Coral tokens and font
but keep their Lavender layouts (grouped lists).
