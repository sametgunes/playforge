# ⚡ Quick Setup — run PlayForge anywhere

This project is 100% portable. Nothing is tied to any specific computer. Use it
on a new laptop, at home, or in **GitHub Codespaces** — all the same.

> On GitHub Codespaces the environment (Node 20 + `npm install`) sets itself up
> automatically thanks to `.devcontainer/devcontainer.json`. Just open the repo
> in a Codespace and skip to step 3.

## 1. Get the code

```bash
git clone https://github.com/sametgunes/playforge.git
cd playforge
```

## 2. Install dependencies

```bash
npm install
```

## 3. (Optional) Add environment variables

The site runs fine **without** any env vars. Add them only to enable extra features.
Create a file named `.env.local` in the project root:

```bash
# .env.local  (this file is git-ignored — never committed)

# Your live URL (used for sitemap/SEO). Optional for local dev.
NEXT_PUBLIC_SITE_URL=https://playforge-hub.vercel.app

# Enable ads: paste your Adsterra / Monetag / AdSense script URL here.
NEXT_PUBLIC_AD_SCRIPT_URL=

# Only needed if you want to RUN the daily generator locally.
# (In production this lives as a GitHub Actions secret, not here.)
GEMINI_API_KEY=
```

| Variable | What it does | Required? |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for SEO / sitemap | No (defaults to localhost) |
| `NEXT_PUBLIC_AD_SCRIPT_URL` | Turns on ad slots (Adsterra/Monetag) | No |
| `NEXT_PUBLIC_ADSENSE_ID` | Turns on Google AdSense ads | No |
| `GEMINI_API_KEY` | Lets you run the daily tool generator locally | Only for local generation |

## 4. Run it

```bash
npm run dev      # http://localhost:3000
```

```bash
npm run build    # production build check
npm start        # serve the production build
```

## 5. (Optional) Generate a new tool locally

```bash
# Needs GEMINI_API_KEY in .env.local, or set it inline:
#   PowerShell:  $env:GEMINI_API_KEY="..."; $env:NO_PUSH="1"; npm run generate
#   bash:        GEMINI_API_KEY=... NO_PUSH=1 npm run generate
npm run generate
```

Use `MOCK_TOOL=1` to test the pipeline without an API key (adds a sample dice tool).

---

## 🏢 Only if you're on a corporate network (SSL inspection)

If `npm install` fails with `SELF_SIGNED_CERT_IN_CHAIN` (e.g. FortiGate/Zscaler),
see the **Troubleshooting** section in [README.md](README.md). **Home computers,
Codespaces, and normal networks do NOT need this.**

---

That's it. Push to `main` and Vercel redeploys automatically; the daily GitHub
Action keeps shipping a new game every day on its own.
