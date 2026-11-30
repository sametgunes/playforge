# 🎮 PlayForge — Autonomous Game & Tool Factory

A fully autonomous **Next.js** portal that publishes high-traffic, English-language
mini-games and useful web tools — and **ships a brand-new one every single day**,
completely on autopilot. Built for ad revenue (AdSense / Adsterra / Monetag).

- ⚡ Fast, dark-themed portal with category filter & search
- 🕹️ 3 ready-to-play apps out of the box (Reaction/CPS test, Neon Memory Matrix, Image Compressor)
- 🤖 Daily GitHub Action that invents, codes, build-tests, self-fixes and publishes a new tool via **Gemini**
- 📈 SEO built in: per-page metadata, "How to play" articles, FAQ schema (JSON-LD), sitemap & robots
- 💰 Drop-in ad slots that switch on automatically when you add an env var

---

## 🟢 Zero-cost quick start (live today, no money needed)

You can run this **without spending a cent**:

1. **Deploy free on Vercel** → you get a free `your-project.vercel.app` address.
2. **Earn with Adsterra or Monetag** → both accept a `*.vercel.app` subdomain, so you can show ads immediately.
3. **Google AdSense later** → AdSense requires your *own* custom domain (`.com`/`.net`, ~\$10–12/year). Buy one **after** the site earns enough to pay for itself. Nothing forces you to do this on day one.

So: launch on the free Vercel domain + Adsterra/Monetag **today**, upgrade to a custom domain + AdSense **later** with the money you've made.

---

## 1. Run it locally

```bash
npm install
npm run dev        # http://localhost:3000
```

```bash
npm run build      # production build (what the daily bot verifies against)
npm start          # serve the production build
```

---

## 2. Deploy to Vercel (free)

1. Push this project to a **GitHub** repo.
2. Go to **[vercel.com](https://vercel.com)** → **Add New… → Project** → import the repo.
3. Framework preset: **Next.js** (auto-detected). Click **Deploy**.
4. You now have a live `https://your-project.vercel.app`.
5. (Recommended) In **Vercel → Project → Settings → Environment Variables**, add:
   - `NEXT_PUBLIC_SITE_URL` = `https://your-project.vercel.app`

> Every time the daily bot pushes a commit, Vercel redeploys automatically.

---

## 3. Turn on ads (any one of these is enough)

Ad slots are **off** until you provide an env var — then they appear automatically
(top banner, sidebar, and post-play). Set these in **Vercel → Environment Variables**
(and in `.env.local` for local testing):

| Network | Variable | Value |
| --- | --- | --- |
| **Adsterra / Monetag / PropellerAds** | `NEXT_PUBLIC_AD_SCRIPT_URL` | the `<script src="…">` URL the network gives you |
| **Monetag/Adsterra popunder (optional, site-wide)** | `NEXT_PUBLIC_AD_POPUNDER_URL` | the popunder/zone script URL |
| **Google AdSense** (needs custom domain) | `NEXT_PUBLIC_ADSENSE_ID` | `ca-pub-XXXXXXXXXXXXXXXX` |

**Adsterra/Monetag (works on the free Vercel domain):**
1. Sign up, add your site (`your-project.vercel.app`).
2. Create a **Banner** (and optionally a **Popunder**) ad unit.
3. Copy the script URL and paste it into `NEXT_PUBLIC_AD_SCRIPT_URL`.
4. Redeploy. Ads go live.

**Google AdSense (do this later, needs your own domain):**
1. Buy a domain and point it at your Vercel project (Vercel → Settings → Domains).
2. Apply at **[adsense.google.com](https://adsense.google.com)** with that domain.
3. Once approved, set `NEXT_PUBLIC_ADSENSE_ID` and redeploy.

---

## 4. Turn on the daily autopilot (the important part)

The generator lives in [`scripts/generate-daily-tool.mjs`](scripts/generate-daily-tool.mjs)
and runs via [`.github/workflows/daily-generator.yml`](.github/workflows/daily-generator.yml)
**every day at 06:00 UTC** (and on-demand).

### Get a free Gemini API key
1. Open **[Google AI Studio → API keys](https://aistudio.google.com/apikey)**.
2. Click **Create API key** (free tier is enough to start).
3. Copy the key.

### Add it as a GitHub secret
1. In your GitHub repo: **Settings → Secrets and variables → Actions → New repository secret**.
2. Name: `GEMINI_API_KEY` — Value: *(paste your key)* → **Add secret**.

### Make sure the bot can push
- GitHub repo → **Settings → Actions → General → Workflow permissions** → select **Read and write permissions** → **Save**.

That's it. Each run the bot will:
1. Pull trending topics from **Hacker News** + **Reddit**.
2. Ask Gemini to invent & code a new mini-game/tool.
3. Write it, register it, and run `npm run build`.
4. If the build fails, send the error back to Gemini to fix (up to 3 tries).
5. On a clean build, **commit & push** → Vercel redeploys → new tool is live.

**Trigger it now (don't wait for 6 AM):**
GitHub repo → **Actions → Daily Tool Generator → Run workflow**.

### Which Gemini model?
The script defaults to **`gemini-3.8-flash`** with automatic fallback to
**`gemini-3.5-flash-lite`** (newer AI Studio accounts sometimes restrict older
`2.5` models). To change it, add a repo **variable** (Settings → Variables → Actions):
`GEMINI_MODEL` and/or `GEMINI_FALLBACK_MODEL`.

### Run the generator locally (optional)
```bash
# PowerShell
$env:GEMINI_API_KEY="your_key"; $env:NO_PUSH="1"; npm run generate
```
`NO_PUSH=1` makes it build & commit locally without pushing — handy for testing.

---

## 5. Project structure

```
src/
  app/
    layout.tsx            # global shell, SEO defaults, JSON-LD
    page.tsx              # home portal (hero + filterable grid)
    play/[slug]/page.tsx  # per-tool page: fullscreen app + article + FAQ schema
    sitemap.ts            # auto sitemap from the registry
    robots.ts             # auto robots.txt
  components/
    AdSlot.tsx            # AdSense / Adsterra / Monetag slots (env-gated)
    ToolGrid.tsx          # category filter + search
    ToolPlayer.tsx        # lazy-loads each tool
    ToolCard.tsx, SiteHeader.tsx, SiteFooter.tsx
  tools/
    registry.ts           # ⭐ source of truth — tool METADATA (no functions, serializable)
    loaders.ts            # slug → dynamic import() map (kept separate so it can cross to client)
    types.ts
    reaction-cps/ memory-matrix/ image-compressor/   # launch apps
scripts/
  generate-daily-tool.mjs # the autonomous engine
.github/workflows/
  daily-generator.yml     # the daily schedule
```

### Add a tool by hand
1. Create `src/tools/<slug>/Component.tsx` — a default-export React **client**
   component (`"use client";` at the top), no props.
2. Add one metadata entry to the `tools` array in
   [`src/tools/registry.ts`](src/tools/registry.ts).
3. Add one line to the `loaders` map in
   [`src/tools/loaders.ts`](src/tools/loaders.ts):
   `"<slug>": () => import("./<slug>/Component"),`

The home page, routing, sitemap and SEO all update automatically. (The daily bot
does all three of these steps for you.)

> **Why two files?** Next.js can't pass a function from a Server Component to a
> Client Component, so tool *metadata* (serializable) lives in `registry.ts` and
> the *loader functions* live in `loaders.ts`, matched by slug.

### Test the pipeline without an API key
```bash
# PowerShell — generates a built-in sample "Mock Dice Roller", builds, but doesn't push
$env:MOCK_TOOL="1"; $env:NO_PUSH="1"; npm run generate
```
Delete `src/tools/mock-dice-roller-*` and its two registry/loader lines afterwards
if you don't want to keep it.

---

## 6. FAQ

**Do I need a credit card?** No. Vercel (free), Adsterra/Monetag (free, pay you),
and the Gemini free tier cover day one.

**Will bad AI code break my site?** The generator only commits if `npm run build`
passes. A failed build is rolled back automatically, so `main` always builds.

**How do I stop the daily job?** Disable the workflow in the repo's **Actions** tab,
or delete `.github/workflows/daily-generator.yml`.

---

## 7. Troubleshooting

### `npm install` fails with `SELF_SIGNED_CERT_IN_CHAIN` (corporate network / VPN)
If your company inspects HTTPS traffic (e.g. FortiGate, Zscaler, Netskope), npm
and the build won't trust the proxy's certificate. Fix it by exporting your
machine's trusted roots to a PEM file and pointing the tools at it:

```powershell
# Export all trusted root CAs (includes your corporate proxy cert) to a PEM file
$out = "$PWD\corporate-ca.pem"
$sb = New-Object System.Text.StringBuilder
Get-ChildItem Cert:\LocalMachine\Root, Cert:\CurrentUser\Root | ForEach-Object {
  $b = $_.Export('Cert')
  [void]$sb.AppendLine("-----BEGIN CERTIFICATE-----")
  [void]$sb.AppendLine([Convert]::ToBase64String($b,'InsertLineBreaks'))
  [void]$sb.AppendLine("-----END CERTIFICATE-----")
}
Set-Content $out $sb.ToString() -Encoding ascii

# Point npm, Node and git at it
npm config set cafile "$out"
$env:NODE_EXTRA_CA_CERTS = "$out"          # needed for `next build` (font/asset fetches)
git config --global http.sslCAInfo "$out"  # only needed to push from this machine
```

`corporate-ca.pem` contains only public certificates (no secrets) but is specific
to your machine — it's already in `.gitignore`. **You don't need any of this on
Vercel or GitHub Actions** — their build servers aren't behind an inspecting proxy.

### Build works but a generated tool looks broken
The build gate catches compile/type errors, not logic bugs. If the AI ships a dull
or buggy tool, just delete its folder in `src/tools/` plus its two lines in
`registry.ts` and `loaders.ts`, commit, and it's gone.

---

Built with Next.js (App Router), TypeScript and Tailwind CSS.
