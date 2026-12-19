# cyberguardhacker.com

The Cyber Guard website: a single page built with Vite, plus one small Three.js object (the white hat from the logo).

## Run it on your computer

```powershell
cd C:\Users\KIIT0001\Desktop\cyberguard-website
npm install
npm run dev
```

Open http://127.0.0.1:5173

## Put it live on cyberguardhacker.com (Cloudflare Pages, free)

Deploy with Wrangler (Cloudflare's command-line tool), not the drag-and-drop upload: drag-and-drop skips the
`functions` folder, which runs the live subscriber counter.

1. Build and deploy (the first run opens a browser so you can sign in to Cloudflare):
   ```powershell
   npm run build
   npx wrangler pages deploy dist --project-name cyberguard
   ```
2. In dash.cloudflare.com → **Workers & Pages** → **cyberguard** → **Custom domains** → **Set up a domain** → type `cyberguardhacker.com`.
   Cloudflare tells you which DNS records to add at your domain registrar (or moves the domain's DNS to Cloudflare).
3. Add `www.cyberguardhacker.com` the same way so both addresses work.

### Live YouTube subscriber count

Without this step the site shows **100K+**. With it, it shows the real count (for example 104K+), refreshed every hour.

1. Go to console.cloud.google.com → create a project → **APIs & Services** → **Enable APIs** → enable **YouTube Data API v3**.
2. **Credentials** → **Create credentials** → **API key**. Restrict the key to the YouTube Data API v3.
3. In Cloudflare: **Workers & Pages** → **cyberguard** → **Settings** → **Variables and Secrets** → add a **Secret** named `YT_API_KEY` with that key.
4. Redeploy (step 1 above). Check it at https://cyberguardhacker.com/api/subs

The key stays on Cloudflare's server and is never sent to visitors. The free quota (10,000 units a day) is far more than needed:
each refresh costs 1 unit and the result is cached for an hour.

The security headers in `public/_headers` (CSP, HSTS, no framing) are applied automatically by Cloudflare Pages and Netlify.
After launch, check the site at https://securityheaders.com. It should score **A+**.

## Things to edit

| What | Where |
|---|---|
| Photos | `public/media/`: `anil-suit` (hero), `anil-name` (ending), `raat-wide` and `raat-tall` (desk at night), `course-ethical-hacking` and `course-dark-web` (the Udemy thumbnails). Strip location data from new photos before adding them |
| Email address | `src/mail.js` (stored reversed so bots can't scrape it; visitors tap to reveal) |
| Skill Check questions and levels | `TIERS` and `LEVELS` at the top of `src/skillcheck.js` |
| Skill Check memes | `ROASTS` at the top of `src/memes.js`. Layouts: `nope`, `brain`, `buttons`, `expect`, `classic` (moods `clown`, `sweat`, `cry`, `cool`) |
| Logo | drawn as SVG at the top of `index.html` (`#i-logo`, `#i-hat`); `public/media/logo.png` is the browser icon |
| Stats (views, learners) | `index.html`, section `class="proof"`. Subscribers update by themselves once `YT_API_KEY` is set. |
| Courses | `index.html`, section `id="courses"`, and the `courses` command in `src/terminal.js` |
| "Kahan se shuru karun" videos | `PATHS` in `src/main.js` (the phone list is also in `index.html`) |
| Pentest steps and terminal output | `LAB` in `src/main.js` |
| Terminal commands | `COMMANDS` in `src/terminal.js` |
| Colours and fonts | top of `src/style.css` (`:root`). Font: Anek Devanagari (open licence, `src/fonts/OFL-Anek.txt`) |
| The 3D hat | `src/hat.js`: shape in `crownAt`, `topAt`, `brimAt`; where it sits is set by `.dock-*` in `src/style.css` |

After any edit, run `npm run build` and the `wrangler pages deploy` command again.

## The hidden flag (spoilers)

- Fragment 1 is base64 in an HTML comment at the top of `index.html`.
- Fragment 2 is printed in the browser console by `src/main.js`.
- Together: `CG{v13w_s0urc3_4nd_r34d_th3_c0ns0l3}`. The terminal only stores its SHA-256 hash.
- To change the flag, put the new fragments in both places and replace `FLAG_SHA256` in `src/terminal.js`:
  ```powershell
  node -e "console.log(require('crypto').createHash('sha256').update('CG{new_flag}').digest('hex'))"
  ```

## Security

- **Headers** live in `public/_headers`: a strict Content Security Policy (scripts and styles only from this site, no inline scripts, no frames, no forms), HSTS, clickjacking protection, a locked-down Permissions-Policy and cross-origin isolation headers.
- **Test them locally:** `npm run build` then `npm run preview`. The preview server sends the same headers, so anything the policy would block shows up in the browser console before you deploy.
- **`/api/subs`** answers only GET and HEAD, keeps the YouTube key on the server, gives Google 5 seconds, and serves one cached answer for an hour, so request floods never reach the YouTube quota.
- **No inline `style="…"` or `onclick` in `index.html`.** Put values in `data-` attributes and apply them from JavaScript, or the policy may block them.
- **Cloudflare dashboard (do once after deploying):** SSL/TLS → Full (strict) and Always Use HTTPS; Security → Bot Fight Mode on; a rate-limiting rule on `/api/*`; DNSSEC on for cyberguardhacker.com.

## Hosting on GitHub Pages

Every push to `main` builds the site and publishes it (`.github/workflows/deploy.yml`).

- **One-time setup** in the repo: Settings → Pages → Source: **GitHub Actions**. Then Custom domain: `cyberguardhacker.com`, and tick **Enforce HTTPS** once the certificate is ready.
- **DNS** for cyberguardhacker.com: four `A` records on the root (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and a `CNAME` for `www` pointing to `cyberguard-anil.github.io`. If DNS is on Cloudflare, leave these records grey-cloud (DNS only) so GitHub can issue the HTTPS certificate.
- **What's different from Cloudflare Pages:** GitHub Pages can't send custom headers or run `functions/`. The build puts the Content Security Policy and referrer policy into `index.html` as `<meta>` tags, `main.js` stops the page loading inside other sites' frames, and the subscriber count stays at 100K+ (no live API). `public/_headers` and `functions/` only take effect on Cloudflare Pages.
