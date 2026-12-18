// ── SKILL CHECK ─────────────────────────────────────────────────────
// Five levels, three questions each, one life, 15 seconds a question.
// Fail and you get a meme roasting your rank. Tab-switching counts as Googling.
import { ROASTS, TIMEOUT_ROAST, TAB_ROAST, drawMeme, memeText } from './memes.js';

const LEVELS = [
  { name: 'Script Kiddie', tag: 'LVL 0' },
  { name: 'Copy-Paste Hacker', tag: 'LVL 1' },
  { name: 'Beg Bounty Hunter', tag: 'LVL 2' },
  { name: 'Junior Pentester', tag: 'LVL 3' },
  { name: 'Red Teamer', tag: 'LVL 4' },
  { name: 'Elite · 1337', tag: 'LVL 5' },
];

// Each tier: a pool of questions, 3 are picked at random. Answer index 0 is always correct (shuffled at runtime).
const TIERS = [
  [
    { q: 'Which port does SSH use by default?', a: ['22', '21', '80', '443'] },
    { q: 'What does HTTPS add on top of HTTP?', a: ['Encryption with TLS', 'Faster page loads', 'Protection from every attack', 'A .secure domain'] },
    { q: 'Which of these is the strongest password?', a: ['correct-horse-battery-staple-92', 'P@ssw0rd!', 'anil@1234', 'Qwerty#2026'] },
    { q: 'What is phishing?', a: ['Tricking people with fake messages or sites to steal info', 'Sniffing lots of packets at once', 'A type of firewall', 'Brute-forcing a Wi-Fi password'] },
    { q: 'Which Linux command shows your network interfaces and IPs?', a: ['ip a', 'whoami', 'ls -la', 'cd /ip'] },
  ],
  [
    { q: 'Which Nmap flag detects service versions?', a: ['-sV', '-sS', '-Pn', '-O'] },
    { q: 'HTTP status 403 means…', a: ['Forbidden', 'Unauthorized', 'Not Found', 'Server Error'] },
    { q: "The payload ' OR 1=1 -- is a classic test for…", a: ['SQL injection', 'XSS', 'CSRF', 'SSRF'] },
    { q: 'What does chmod 777 file do?', a: ['Gives everyone read, write and execute', 'Deletes the file securely', 'Makes root the owner', 'Hides the file'] },
    { q: 'Which tool is an intercepting web proxy?', a: ['Burp Suite', 'John the Ripper', 'Hydra', 'Aircrack-ng'] },
  ],
  [
    { q: 'A search box echoes <script>alert(1)</script> straight back and it runs. You found…', a: ['Reflected XSS', 'Stored XSS', 'CSRF', 'SQL injection'] },
    { q: 'Changing /api/orders/1001 to /1002 shows someone else\'s order. That is…', a: ['IDOR', 'SSRF', 'XXE', 'Clickjacking'] },
    { q: 'Which cookie flag stops JavaScript from reading a cookie?', a: ['HttpOnly', 'Secure', 'SameSite', 'Path'] },
    { q: 'What does SSRF let an attacker do?', a: ['Make the server send requests where the attacker wants', 'Run JavaScript in a victim\'s browser', 'Crack password hashes', 'Bypass 2FA by default'] },
    { q: '5f4dcc3b5aa765d61d8327deb882cf99 is most likely which hash?', a: ['MD5', 'SHA-256', 'bcrypt', 'SHA-1'] },
  ],
  [
    { q: 'sudo -l shows (root) NOPASSWD: /usr/bin/find. Fastest way to root?', a: ['sudo find . -exec /bin/sh \\; -quit', 'sudo su', 'find / -perm -4000', 'chmod +s /bin/bash'] },
    { q: 'Kerberoasting targets…', a: ['Service accounts with SPNs, cracking their TGS tickets offline', 'Users without Kerberos pre-auth', 'The NTDS.dit file directly', 'LAPS passwords'] },
    { q: 'Which command lists SUID binaries?', a: ['find / -perm -4000 2>/dev/null', 'find / -perm -2000 2>/dev/null', 'ls --suid /', 'chmod -s /'] },
    { q: 'Pass-the-hash works because NTLM authentication…', a: ['Accepts the hash itself, not the plaintext', 'Uses Kerberos tickets', 'Relies on TLS certificates', 'Stores passwords in bcrypt'] },
    { q: 'A reverse shell means…', a: ['The target connects back to your listener', 'You connect to a port opened on the target', 'Commands run in reverse order', 'A shell on your own machine'] },
  ],
  [
    { q: 'DCSync needs which rights on the domain?', a: ['Replicating Directory Changes (All)', 'Local admin on any workstation', 'Domain Users', 'Print Operators'] },
    { q: 'A Golden Ticket is forged with…', a: ['The krbtgt account hash', 'A service account hash', 'The Administrator\'s plaintext password', 'The DC\'s TLS certificate'] },
    { q: 'sudo keeps LD_PRELOAD (env_keep). How do you abuse it?', a: ['Preload your own shared object into a root process', 'Overwrite /etc/shadow directly', 'Run a kernel exploit', 'Add yourself to the sudo group'] },
    { q: 'A server accepts a JWT with "alg": "none". You can…', a: ['Forge tokens with no signature', 'Decrypt its TLS traffic', 'Bypass CORS', 'Read files on the server'] },
    { q: 'How does a stack canary stop a basic buffer overflow?', a: ['The overwrite corrupts it and it is checked before return', 'It makes the stack non-executable', 'It randomises memory addresses', 'It encrypts the return address'] },
  ],
];

const TAUNTS = ['Easy one. Don\'t embarrass yourself.', 'Your ego is watching.', 'No Googling. We can tell.', 'Sweating yet?', 'Think. Then click.', 'This one separates the kiddies.'];
const CORRECT = ['Lucky.', 'Okay, okay.', 'Not bad.', 'Fine. That one was easy.', 'Hmm. Keep going.', 'Clean.'];

const QUESTION_TIME = 15;
const PER_TIER = 3;
const BEST_KEY = 'cg-skill-best';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function initSkillCheck({ getScene }) {
  const root = document.getElementById('skill');
  if (!root) return;
  const panel = root.querySelector('#skPanel');
  const ladder = root.querySelectorAll('.sk-ladder li');

  let run = null;      // current run state
  let timer = null;

  function setLadder(cleared, current) {
    ladder.forEach((li) => {
      const lv = +li.dataset.lv;
      li.classList.toggle('done', lv <= cleared);
      li.classList.toggle('now', lv === current);
    });
  }

  function best() {
    let v = -1;
    try { v = parseInt(localStorage.getItem(BEST_KEY) ?? '-1', 10); } catch (e) { /* storage blocked */ }
    return Number.isInteger(v) && v >= 0 && v < LEVELS.length ? v : -1;
  }

  function intro() {
    clearInterval(timer);
    setLadder(-1, -1);
    const b = best();
    panel.innerHTML = `
      <div class="sk-intro">
        <p class="mono sk-kicker">// ego.exe is running</p>
        <h3>Everyone's a hacker <br>till the questions start.</h3>
        <ul class="sk-rules mono">
          <li><b>5</b> levels · <b>15</b> questions</li>
          <li><b>1</b> wrong answer = game over</li>
          <li><b>${QUESTION_TIME}s</b> per question</li>
          <li>Switch tabs to Google it? <b>Instant fail.</b></li>
        </ul>
        ${b >= 0 ? `<p class="mono sk-best">Your best: <b>${esc(LEVELS[b].name)}</b></p>` : ''}
        <div class="sk-ctas">
          <button class="btn btn-primary" data-act="start"><span>I'm not a script kiddie</span><i>→</i></button>
        </div>
      </div>`;
  }

  function start() {
    run = {
      tiers: TIERS.map((pool) => shuffle(pool).slice(0, PER_TIER)),
      tier: 0, idx: 0, cleared: 0, started: performance.now(), answered: 0,
    };
    getScene()?.glitch(0.8);
    question();
  }

  function question() {
    const q = run.tiers[run.tier][run.idx];
    const opts = shuffle(q.a.map((text, i) => ({ text, ok: i === 0 })));
    run.opts = opts; run.locked = false;
    setLadder(run.tier, run.tier + 1);
    const n = run.tier * PER_TIER + run.idx + 1;
    panel.innerHTML = `
      <div class="sk-q">
        <div class="sk-meta mono">
          <span>Unlocking ${esc(LEVELS[run.tier + 1].tag)} · ${esc(LEVELS[run.tier + 1].name)}</span>
          <span>Q ${String(n).padStart(2, '0')} / 15</span>
        </div>
        <div class="sk-timer"><span id="skBar"></span></div>
        <p class="mono sk-taunt">${esc(pick(TAUNTS))}</p>
        <h3 class="sk-question">${esc(q.q)}</h3>
        <div class="sk-opts">
          ${opts.map((o, i) => `<button class="sk-opt" data-act="answer" data-i="${i}"><span class="mono">${'ABCD'[i]}</span>${esc(o.text)}</button>`).join('')}
        </div>
      </div>`;
    const bar = panel.querySelector('#skBar');
    const t0 = performance.now();
    clearInterval(timer);
    timer = setInterval(() => {
      const left = 1 - (performance.now() - t0) / (QUESTION_TIME * 1000);
      bar.style.transform = `scaleX(${Math.max(0, left)})`;
      bar.classList.toggle('low', left < 0.33);
      if (left <= 0) { clearInterval(timer); fail('timeout'); }
    }, 50);
  }

  function answer(i) {
    if (!run || run.locked) return;
    run.locked = true;
    clearInterval(timer);
    const btns = panel.querySelectorAll('.sk-opt');
    const right = run.opts.findIndex((o) => o.ok);
    btns[right].classList.add('right');
    if (!run.opts[i].ok) {
      btns[i].classList.add('wrong');
      setTimeout(() => fail('wrong', run.opts[right].text), 900);
      return;
    }
    run.answered++;
    panel.querySelector('.sk-taunt').textContent = pick(CORRECT);
    setTimeout(next, 650);
  }

  function next() {
    run.idx++;
    if (run.idx < PER_TIER) return question();
    run.cleared = run.tier + 1;
    run.tier++; run.idx = 0;
    if (run.tier >= TIERS.length) return finish('win');
    levelUp();
  }

  function levelUp() {
    setLadder(run.cleared, -1);
    getScene()?.glitch(0.5);
    const lv = LEVELS[run.cleared];
    panel.innerHTML = `
      <div class="sk-up">
        <p class="mono sk-kicker">Level cleared</p>
        <h3>${esc(lv.tag)} unlocked<br><span>${esc(lv.name)}</span></h3>
        <p class="sk-up-sub">${run.cleared < 3 ? 'Don\'t get cocky. It gets harder.' : 'Okay. Now it gets real.'}</p>
      </div>`;
    setTimeout(question, 1500);
  }

  function fail(reason, rightAnswer) {
    if (!run) return;
    finish(reason, rightAnswer);
  }

  function finish(reason, rightAnswer) {
    clearInterval(timer);
    const lv = run.cleared;
    const secs = Math.round((performance.now() - run.started) / 1000);
    const meme = reason === 'timeout' ? pick(TIMEOUT_ROAST) : reason === 'tab' ? pick(TAB_ROAST) : pick(ROASTS[lv]);
    const prev = best();
    if (lv > prev) { try { localStorage.setItem(BEST_KEY, String(lv)); } catch (e) { /* storage blocked */ } }
    setLadder(lv, -1);

    const scene = getScene();
    if (scene && reason !== 'win') {
      scene.glitch(1.2);
      scene.state.alert = 1;
      setTimeout(() => { scene.state.alert = 0; }, 1600);
    } else scene?.glitch(0.8);

    const why = reason === 'timeout' ? 'Time ran out.'
      : reason === 'tab' ? 'You left the tab. Googling detected.'
      : reason === 'win' ? 'All 15 correct. No lives lost.'
      : `Wrong. The answer was “${rightAnswer}”.`;

    panel.innerHTML = `
      <div class="sk-result ${reason === 'win' ? 'win' : 'lose'}">
        <div class="sk-rank">
          <p class="mono sk-kicker">${reason === 'win' ? 'Verified' : 'Rank assigned'}</p>
          <h3>${esc(LEVELS[lv].name)}</h3>
          <p class="mono sk-why">${esc(why)} · ${run.answered}/15 · ${secs}s</p>
        </div>
        <canvas class="sk-meme" width="1080" height="1080" role="img" aria-label="Meme: ${esc(memeText(meme))}"></canvas>
        <div class="sk-ctas">
          <button class="btn btn-primary" data-act="share"><span>Share your ${reason === 'win' ? 'flex' : 'shame'}</span><i>↗</i></button>
          <button class="btn btn-ghost" data-act="download"><span>Save meme</span></button>
          <button class="btn btn-ghost" data-act="start"><span>${reason === 'win' ? 'Run it back' : 'Ego hurt? Retry'}</span></button>
        </div>
        ${reason !== 'win' ? '<a class="sk-fix mono" href="#courses">Fix your skills properly → Cyber Guard courses</a>' : ''}
      </div>`;
    run.result = { lv, meme, reason };
    drawMeme(panel.querySelector('.sk-meme'), meme, LEVELS[lv].name);
    run = { ...run, done: true };
  }

  function shareText() {
    const r = run?.result; if (!r) return '';
    return r.reason === 'win'
      ? `I cleared all 5 levels of the Cyber Guard Skill Check. Rank: ${LEVELS[r.lv].name} 😎 Think you can? `
      : `Cyber Guard's Skill Check called me "${LEVELS[r.lv].name}" 💀 Bet you can't beat it: `;
  }
  const shareUrl = 'https://cyberguardhacker.com/#skill';

  async function share() {
    const text = shareText();
    const canvas = panel.querySelector('.sk-meme');
    try {
      if (navigator.canShare && canvas) {
        const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.9));
        const file = new File([blob], 'cyber-guard-skill-check.jpg', { type: 'image/jpeg' });
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: text + shareUrl }); return; }
      }
      if (navigator.share) { await navigator.share({ text, url: shareUrl }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(text + shareUrl)}`, '_blank', 'noopener');
  }

  function download() {
    const canvas = panel.querySelector('.sk-meme');
    if (!canvas) return;
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'cyber-guard-skill-check.jpg';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/jpeg', 0.92);
  }

  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'start') start();
    else if (act === 'answer') answer(+b.dataset.i);
    else if (act === 'share') share();
    else if (act === 'download') download();
  });

  // Keyboard: A–D or 1–4 to answer while a question is on screen
  document.addEventListener('keydown', (e) => {
    if (!run || run.done || run.locked || !panel.querySelector('.sk-q')) return;
    if (e.target.closest && e.target.closest('input, textarea')) return;
    const k = e.key.toLowerCase();
    const i = 'abcd'.indexOf(k) >= 0 ? 'abcd'.indexOf(k) : '1234'.indexOf(k);
    if (i >= 0) answer(i);
  });

  // Leaving the tab mid-question = Googling
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && run && !run.done && !run.locked && panel.querySelector('.sk-q')) fail('tab');
  });

  intro();
}
