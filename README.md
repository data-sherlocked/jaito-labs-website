# Jaito Labs website

A fast static website for Jaito Labs, with no frameworks and no dependencies. A small Node script builds the pages from `src/` into `site/`, which is what gets deployed.

**Pages:** Home, Software, Hardware, Products, About (team and FAQ), Plan a project (the project planner), Test our apps (tester sign-up), Privacy, 404.

## Quick start

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm run dev
```

This builds the site and opens a preview at http://localhost:8080. After changing anything in `src/`, run `npm run build` (or `node build.mjs`) and refresh.

## What to edit

You only need two files for day-to-day changes. Rebuild after editing either one.

### `src/site.config.json`: contact details and settings

| Key | What it does |
| --- | --- |
| `siteUrl` | Your real domain, such as `https://www.jaitolabs.com`. Used for share links, the sitemap and search engines. **Placeholder: change it.** On Netlify, Vercel and GitHub Pages the build uses the address the host gives it instead, so links are right before you have a domain. |
| `email` | Shown across the site and used for the planner's email fallback. **`hello@jaitolabs.com` is a placeholder: change it.** |
| `phone`, `whatsapp` | Optional. Shown on the contact page and in the footer. Setting `whatsapp` (any format, such as `+91 98765 43210`) also adds a floating WhatsApp chat button. |
| `city`, `address`, `hours` | Optional. Shown on the contact page; `city` also appears in the footer. |
| `linkedin`, `github` | Optional full profile URLs for the footer. |
| `form.provider` | How the project planner sends briefs: `netlify`, `formspree` or `mailto`. See below. |
| `form.formspreeEndpoint` | Your Formspree form URL, when the provider is `formspree`. |
| `analytics.plausibleDomain` / `analytics.ga4Id` | Optional analytics. Leave both empty for none. |
| `showSampleNotes` | Shows a dashed "Sample entries" note under any list that still has sample content. |

Empty fields are simply left out of the page.

### `src/content.json`: products, team and FAQ

- **`products`**: the Products page and the home page preview. Each product has:
  - `category`: the Products page builds its filter buttons from these (now Business, AI, Consumer and Data tools).
  - `status`: the badge on the card, such as `Live`, `Working build` or `Prototype`. A status starting with "Live" gets a pulsing red dot.
  - `summary` (what it is) and `built` (shown under "What's built" on the card).
  - `tags`, `icon` (one of the names below), and optional `link` and `linkLabel` for a live site or demo.
  - `featured: true` puts the product on the home page (the first three featured products) with a red card.
- **`team`**: people. `photo` is optional (put the image in `site/images/` and use `images/name.jpg`); without one, `initials` are shown.
- **`faq`**: questions and answers for the About page.

The team and FAQ entries that came with the site have `"sample": true`, which shows a **Sample** badge on it. Replace the text with your own and delete the `sample` line (or set it to `false`). The FAQ answers are drafts: check each one says what you actually offer.

Icon names: `i-web i-mobile i-cloud i-dash i-term i-support i-pcb i-chip i-cube i-meter i-radio i-stack i-search i-design i-check i-launch i-team i-pin i-chart i-debate i-blueprint i-bell i-school i-globe i-lamp i-car i-video i-mic i-briefcase i-wallet i-heart i-fit i-pot i-shirt i-book i-road`.

### Page text

The page text lives in `src/pages/*.html`, and shared pieces (hero drawing, call to action, icons) in `src/partials/`. Styles and scripts are in `site/assets/` and are edited directly: the build does not touch them.

## The project planner (contact form)

`contact.html` walks a visitor through six short steps and turns their answers into a brief. Answers are saved in their browser until sent, so a reload does not lose them. Choose how briefs reach you with `form.provider`:

- **`netlify`** (default): works automatically when the site is hosted on Netlify. Submissions appear in the Netlify dashboard under **Forms**, and you can turn on email notifications there.
- **`formspree`**: works on any host. Create a free form at formspree.io, put its URL in `form.formspreeEndpoint`, and rebuild.
- **`mailto`**: opens the visitor's email app with the brief filled in. No service needed.

The planner only says "sent" when the service confirms it. If sending fails (or the site runs somewhere the provider is not available), it offers to copy the brief or open an email to you instead, so no brief is lost. A hidden honeypot field filters simple spam bots.

## Tester sign-up

`testers.html` collects the people who will test an app before it is released: their name, the email they use on Google Play or TestFlight, their phone (Android, iPhone or both) and an optional WhatsApp number. It sends through the same `form.provider` as the planner: on Netlify, sign-ups appear under **Forms** as `tester-signup`. Share the page's link to recruit testers.

A new personal Google Play developer account can only release an app after a closed test with at least 12 testers who have stayed opted in for the last 14 days in a row, so recruit 15 to 20 to leave room for drop-outs. Paste the sign-up emails into the closed test's tester list in Play Console (or add them as external testers in TestFlight), then send everyone the opt-in link.

## Images and icons

`site/og-image.png` (the picture shown when someone shares a link), `site/icon-192.png`, `site/icon-512.png` and `site/apple-touch-icon.png` are already generated. To regenerate them after changing the logo or headline:

```bash
npm i -D playwright
```

```bash
npx playwright install chromium
```

```bash
npm run images
```

## Deploy

The repository includes settings for three hosts. Each one runs `node build.mjs` and publishes the `site/` folder.

- **Netlify** (recommended: the planner works with no extra setup): add the repository as a new site in Netlify. `netlify.toml` already holds the settings. Then turn on form notifications in **Forms**.
- **Vercel**: import the repository. `vercel.json` holds the settings. Set `form.provider` to `formspree` (or `mailto`).
- **GitHub Pages**: the workflow in `.github/workflows/pages.yml` builds the site on every push to `main`. To publish it, open **Settings > Pages** in the repository, choose **GitHub Actions** as the source, then re-run the workflow from the **Actions** tab. Until Pages is on, the workflow only checks that the site builds. On a free GitHub plan the repository must be public. Set `form.provider` to `formspree` (or `mailto`).

Then point your domain at the host, and set `siteUrl` to match.

## Before launch checklist

- [ ] Real email in `email` and real domain in `siteUrl`
- [ ] Phone, WhatsApp, city and hours, if you want them shown
- [ ] Product statuses checked, and links added for anything live (such as Quorum and the school app demo)
- [ ] Your team in `team`, with photos if you have them
- [ ] FAQ answers checked
- [ ] Privacy policy reviewed (`src/pages/privacy.html` is a template, not legal advice)
- [ ] Planner tested on the live site: send yourself a test brief
- [ ] Tester sign-up tested on the live site
- [ ] Analytics set up, if wanted (and mentioned in the privacy policy)

## How it is built

- `build.mjs`: reads `src/`, fills in the shared pieces and content, and writes `site/*.html`, `sitemap.xml`, `robots.txt` and `site.webmanifest`.
- `site/assets/styles.css`: all styles, with light and dark themes.
- `site/assets/main.js`: menu, scroll effects, animations, product filters.
- `site/assets/planner.js`: the project planner.
- `site/assets/testers.js`: the tester sign-up form.
- `site/assets/device3d.js`: the 3D "Take a tool apart" section on the home page. It loads three.js from a CDN only when the section comes into view, and falls back to a message on devices without WebGL.
- Animations are turned off for visitors who ask their system for reduced motion.
