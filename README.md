# Beyond Service: Web App

The official web app for **Beyond Service: Trial of the Gods**, a game by
**Goondu Games Studio**. The frontend only: game data comes from Goondu's Beyond Service API,
through the typed adapters in `src/lib/api/`, and nothing runs on sample data except the Hedera
section's mock mode (see below). What changed, day by day, is in [CHANGELOG.md](CHANGELOG.md).

## Getting started

```bash
npm install
cp .env.example .env   # then fill it in, see below
npm run dev
```

The app runs on http://localhost:3000 and redirects to the default locale at `/en`.

### Environment

Copy `.env.example` to `.env`, and set the same names in the host's environment (Vercel). The
`NEXT_PUBLIC_` ones are built into the site, so changing one on Vercel needs a redeploy.

| Variable | What it does | Unset |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | The Beyond Service API | **Required.** The dev server and the build stop |
| `NEXT_PUBLIC_SITE_URL` | Where the site is deployed, for canonicals, share cards and the sitemap | The Vercel production URL, else `localhost:3000` |
| `NEXT_PUBLIC_HEDERA_MODE` | `live` or `mock`, see [Hedera](#hedera) | The Hedera pages show Coming Soon |
| `NEXT_PUBLIC_HEDERA_NETWORK` | `mainnet` on the live site. Must match the API's network | Testnet |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | HashPack wallets (a project from cloud.reown.com) | Players can't link a wallet |
| `NEXT_PUBLIC_MAGIC_PUBLISHABLE_KEY` | Magic wallets (from dashboard.magic.link) | Players can't link a wallet |
| `NEXT_PUBLIC_MAP_STYLE` | The Active Player Map's MapLibre style | OpenFreeMap's dark style, no key needed |
| `GOOGLE_TRANSLATE_API_KEY` | `npm run translate`, local only | Nothing is translated |

### Branches and deploys

| Branch | Deploys to | API |
|---|---|---|
| `dev` | Staging | `https://backend-a5um.onrender.com` (the dev API) |
| `main` | Production, www.beyondservicegame.com | `https://api.beyondservicegame.com` |

Work goes to `dev` first, then to `main`. The two APIs have separate databases, and the dev one
usually gets a change first: **check that production has an endpoint before merging code that needs
it.** Editors publish content straight to `main` from `/admin`, so merge `main` back into `dev` now
and then.

> **17 December 2026:** `dev` carries the Hedera work that needs the API changes of 15 and 17
> December. Production doesn't have them yet, so `dev` waits to be merged into `main` until it does.

The API sleeps when idle, so a build after a quiet spell can take a minute longer while it wakes. If
it's down during a build, the deploy still goes through: the pages that need it are made on their
first visit instead.

## The game backend

Every call goes through `src/lib/api/client.ts`, which checks each reply with Zod. What anyone sees is
read on the server, at build and again when a page revalidates (hourly; five minutes for a
tournament's page and the Community page). What belongs to the player is read in the browser with
their token, through TanStack Query.

- **Accounts** (`/v1/auth/*`): sign up, sign in, confirm email, forgot and reset password. Create
  Account asks for a name, email and password, and takes a referral code from an invite link
  (`/en/sign-up?ref=<code>`). The emails carry a 6-digit code, entered on `/confirm-email` or
  `/reset-password`. Tokens live in this browser (`src/lib/api/session.ts`); `authedRequest` sends
  them and refreshes once on a 401. There is no Google sign-in: the API has none.
- **Profile** (`/v1/player/*`, `/v1/files/upload`): name, username, region, avatar, tournament
  rankings, the player's invite link, and connecting their Beyond Service game account, by the same
  email or through Google Play Games.
- **Seeds** (`/v1/points`, `/v1/rewards`): the community points. Usable Seeds are redeemed for
  discount codes used at checkout; Legacy Seeds are every Seed ever earned. Reading and sharing
  comics, bringing friends and playing the game earn them.
- **Notifications** (`/v1/notifications`): the bell beside the avatar.
- **Tournaments** (`/v1/tournaments/*`, `/v1/leaderboards`), on `/tournament` (was `/competition`, which redirects): the list, a
  tournament's page and bracket, the leaderboard, and registering. A player picks the **region**
  they compete in when they register (a region is a league, not where someone lives) and confirms
  they are 18 or older. A tournament can be open only to players who own a Hedera exclusive.
- **Community** (`/v1/notes`): a note goes up as soon as it's posted. It is checked in the browser
  first (`src/lib/community/filter.ts`) against the team's word list (`/v1/moderation/rules`), then
  again by the API, which takes down what breaks a rule. Waiting on the backend: notes carry no like
  count, so likes start at 0 on every visit.
- **Active Player Map** (`/v1/regions/active`): a pin for each region that admins place in the
  admin's Regions page, with how many of its players are active now. Nobody is identified.
- **Store and comics** (`/v1/products`, `/v1/cart`, `/v1/shipping/*`, `/v1/orders/*`,
  `/v1/payments/init`, `/v1/comics`): products, cart, shipping prices by state and local government,
  checkout through Paystack (or in HBAR through NOWPayments, with Hedera on), and the reader for
  comics the player owns.

## Hedera

Players link a wallet, collect exclusives (skins, weapons, characters, trophies) as NFTs on the
Hedera network, and receive HBAR tournament prizes. It is optional everywhere: nothing else on the
site needs a wallet.

`NEXT_PUBLIC_HEDERA_MODE` decides what runs:

- `live`: the real `/v1/hedera/*` endpoints.
- `mock`: in-browser sample data, for design work. Nothing touches Hedera. Add `?mock=<scenario>` to
  any page to force a failure for that tab, such as `mintfail`, `unpaid` or `refunded` (the full list
  is at the top of `src/lib/api/hedera-mock.ts`), and `?mock=off` to stop.
- Unset: every Hedera page shows Coming Soon, and checkout and the profile show no Hedera parts. A
  tournament that needs an exclusive still says so, because the API refuses the entry either way.

| Page | What it is |
|---|---|
| `/hedera` | What Hedera exclusives are. Public |
| `/hedera/store` | The Hedera Game Store: exclusives and bundles, filtered by type, rarity and season |
| `/hedera/hub` | The player's Seeds, HBAR, wallet, exclusives and prizes |
| `/hedera/connect` | Link a wallet: HashPack, or one made with an email through Magic |
| `/hedera/exclusives` | My Hedera Assets: what they own, and what they've earned and can claim |
| `/hedera/checkout`, `/hedera/order` | Buying, then the receipt, which follows the payment, the mint and any refund |
| `/hedera/prize` | An HBAR prize, with an identity check (ID pictures) above a set amount |
| `/hedera/activity` | Claims, orders, prizes and refunds |

**Paying.** Game store purchases are paid on NOWPayments' page, never from the linked wallet. The NFT
is then minted to that wallet. A HashPack wallet has to approve an item's collection before it can
receive it, so the site asks for that before payment; Magic wallets aren't asked.

Screens import only `src/lib/api/hedera.ts`, which picks live or mock. Wallets sit behind one
interface in `src/lib/wallet/`. The store, prizes, seasons and refunds are run from the
[admin](https://github.com/GoonduInteractive/bs-admin).

## Scripts

| Script | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run test:filter` | Tests for the Community Wall's note filter |
| `npm run translate` | Machine-translate the Igbo (see [Igbo translation](#igbo-translation)) |
| `npm run cms` | Local Decap proxy, for editing content without logging in (see [Content editing](#content-editing)) |

## Stack

Next.js 16 (App Router, static generation) · TypeScript strict · Tailwind CSS v4 · Lenis · GSAP with
ScrollTrigger · Decap CMS · TanStack Query · Axios · Zod · MapLibre · Hedera SDK with HashPack
(WalletConnect) and Magic. Teko for display, Host Grotesk for body.

English and Igbo are the `[locale]` in the address, with the copy in `src/messages/en.json` and
`ig.json`. An Igbo line starting `TODO ig:` hasn't been translated yet.

All theme tokens live in `src/app/globals.css` under `@theme`. This is Tailwind v4, so there is
no `tailwind.config.ts`.

## Content editing

Decap CMS at `/admin` edits **news articles** and their **categories**, the **characters** (the
roster, each detail page and the cards on The Game page), the **team** and **partners** on the About
page, the **legal** pages, and the **Hall of Ascension** (the season champions on Competition).
Everything game-side (leaderboards, tournaments, community, store, players) comes from the API and is
run from the [admin](https://github.com/GoonduInteractive/bs-admin), not here.

A character, team member, partner or champion has a **Show on the site** switch. With no
champion switched on, the Hall of Ascension shows Coming Soon. Off, they have no card and no
page; on the Characters it is how the six set-aside characters wait for their profiles from the
character bible. How a portrait is cropped is set per picture file in code (`src/lib/characters.ts`,
`src/lib/team.ts`), not in the editor. A new picture gets a sensible default crop.

A team member can have a line under **A little about them**: a torn note that slides up over their
portrait. A character's **Core abilities section** can be hidden without deleting what's written.

A news article's cover is either the picture on its own or a **torn banner**: a coloured band
carrying a volume tag, a cover title and an author line, torn down its edge, with the picture
beside it. Choose under *Cover style*; *Band colour* picks from the site's palette, and *Cover fit*
says whether the picture fills the cover (a designed banner) or is shown whole (a character cut-out).
Its categories come from *News categories*, where editors can add their own.

**An article's address never follows its title.** It is set from the first title and stays when the
title changes. To change it, rename the article's files in `src/content/news/en/` and `ig/`, and add
the old and new names to `RENAMED_ARTICLES` in `next.config.ts` so old links keep working. Publish or
discard any draft of that article in `/admin` first, or saving it brings the old file back.

Every entry is written in both English and Igbo, side by side, and lands as markdown in
`src/content/<collection>/en/` and `src/content/<collection>/ig/`. Pictures go to
`public/assets/news/`, `public/assets/characters/`, `public/assets/about/`,
`public/assets/partners/` and `public/assets/hall/`. Publishing opens a
pull request against `main`, which is production, and the site rebuilds on Vercel when it merges.

### Login

The site is on Vercel, so editors sign in with **GitHub** rather than Netlify Identity. Anyone
with write access to this repository can edit. The GitHub sign-in needs a small OAuth gateway
that runs as its own Vercel project; this repository holds no server code for it. It is set up, at
the address in `backend.base_url` in `public/admin/config.yml`. To set it up again from scratch:

1. Fork [daresaydigital/decap-cms-oauth](https://github.com/daresaydigital/decap-cms-oauth) and
   deploy the fork to Vercel as a new project. Note its URL, e.g. `https://bs-cms-auth.vercel.app`.
2. On GitHub, create an OAuth App (Settings → Developer settings → OAuth Apps, on the
   GoonduInteractive organisation). Homepage URL: the site. **Authorization callback URL:
   `https://<gateway>/callback`.**
3. In the gateway's Vercel project, set the environment variables `OAUTH_GITHUB_CLIENT_ID` and
   `OAUTH_GITHUB_CLIENT_SECRET` from that OAuth App, then redeploy it.
4. In `public/admin/config.yml`, set `backend.base_url` to the gateway's URL.

### Editing locally

```bash
npm run dev   # the site, in one terminal
npm run cms   # the local proxy, in another
```

Open http://localhost:3000/admin and choose the local login. Entries are written straight into
the working tree, so commit them like any other change. Nothing touches GitHub.

### The Igbo tab

Every entry has an English and an Igbo tab, and Decap will not publish until both are filled.
Write the English, then on the Igbo tab click **Fill in from another locale** and publish. The
Igbo is machine-translated after the publish lands (see below). Anything you write or correct
in Igbo yourself is kept and never overwritten.

## Igbo translation

`npm run translate` machine-translates the Igbo locale from the English with Google's Cloud
Translation API: both `src/messages/ig.json` and the CMS content under `src/content/*/ig/`.
It is incremental: only what is untranslated is sent. In `ig.json` that means a key that is
missing or still carries the `TODO ig:` placeholder; in CMS content it means an Igbo field that
is empty or identical to the English. A committed ledger (`scripts/translate/ledger.json`)
records every string the machine wrote, so a hand-edited string is recognised and left alone,
and a string whose English changed is translated again.

The ledger doubles as the review list: everything in it is machine output. Google's Igbo is
rough on tone marks and idiom, so an Igbo speaker should read through it and correct in place.
Corrections stick.

| Command | Does |
|---|---|
| `npm run translate` | Translate whatever is untranslated, messages and content |
| `npm run translate -- --messages` / `--content` | One or the other |
| `npm run translate -- --dry-run` | List what would be sent, without calling the API |
| `npm run translate -- --check` | Exit 1 if anything is untranslated |

**Setup, once:** in Google Cloud, create a project, enable the *Cloud Translation API*, and
create an API key restricted to it. Put it in `.env` as `GOOGLE_TRANSLATE_API_KEY=…` for local
runs, and add it as the repository secret `GOOGLE_TRANSLATE_API_KEY` on GitHub. The free tier
covers 500,000 characters a month; the whole English message file is about 61,000.

**Automatically:** the `Translate Igbo` workflow (`.github/workflows/translate.yml`) runs on
every push to `main` or `dev` that touches `src/messages/en.json` or `src/content/`, and commits
the Igbo back. Editors publish to `main`, so an article's Igbo follows its publish without anyone
asking for it; `dev` is covered too, for copy changed in development.

## Sound

The site plays in two layers. One background bed runs under every page and never changes; while
the visitor is in one of the four gates, that gate's own track plays **on top of** it — the two are
composed to be heard together. Everywhere else hears the bed alone. The toggle (bottom left, and on
the entry screen) turns it on or off everywhere.

Sound is **on by default**, but browsers hold it back until the visitor's first tap or key, which in
practice is the language choice on the entry screen. A gate's track is downloaded the first time
someone stands in that gate with sound on, and nothing more is downloaded once they turn it off.

| File | Where it plays |
|---|---|
| `public/audio/bgs.mp3` | Everywhere, always |
| `public/audio/gate-1.mp3` | Over the bed: Ọnụ Ụzọ 1 and The Game |
| `public/audio/gate-2.mp3` | Over the bed: Ọnụ Ụzọ 2 and The Characters |
| `public/audio/gate-3.mp3` | Over the bed: Ọnụ Ụzọ 3 and Community |
| `public/audio/gate-4.mp3` | Over the bed: Ọnụ Ụzọ 4 and Competition |

