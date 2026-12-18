// Interactive shell in the Terminal section, with a hidden-flag challenge.
// The flag itself is never stored here, only its SHA-256.
import { mailAddress, mailHref } from './mail.js';

const FLAG_SHA256 = '341caf0e8d552832909173a925626aef06113e08bfc4c1926930addbf80a0a51';
const WA_TOOLS = 'https://wa.me/919118098437?text=Hi%20Cyber%20Guard%2C%20I%20want%20to%20know%20about%20your%20hacking%20tools%20(found%20you%20on%20cyberguardhacker.com)';
const WA = 'https://wa.me/919118098437?text=Hi%20Cyber%20Guard%2C%20I%20found%20you%20on%20cyberguardhacker.com';

const esc = (s) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

const FILES = {
  'readme.md': `<span class="w">Cyber Guard</span>: ethical hacking and cybersecurity in Hindi.
Founded by Anil Yadav. 100K+ on YouTube, 2,000+ learners on Udemy, 3K on Telegram.
Rule #1: only hack what you own or have written permission to test.`,
  'courses.txt': () => COMMANDS.courses(),
  'socials.txt': () => COMMANDS.socials(),
};

const COMMANDS = {
  help: () => `<span class="w">Available commands</span>
  <span class="p">whoami</span>     who runs this place
  <span class="p">courses</span>    Udemy courses
  <span class="p">youtube</span>    open the channel
  <span class="p">telegram</span>   join the learner community
  <span class="p">socials</span>    every link in one place
  <span class="p">certs</span>      certifications
  <span class="p">contact</span>    WhatsApp and email
  <span class="p">sponsor</span>    work with Cyber Guard
  <span class="p">tools</span>      ask about hacking tools
  <span class="p">ls</span>, <span class="p">cat</span>    look around
  <span class="p">hint</span>       stuck on the flag?
  <span class="p">submit</span>     submit &lt;flag&gt;
  <span class="p">clear</span>      clean the screen`,
  whoami: () => `guest. But you're asking about <span class="w">Anil Kumar Yadav</span>:
ethical hacker, penetration tester and founder of Cyber Guard.
CEH · CPENT · PNPT · 20+ pentests · teaches 100K+ learners in Hindi.`,
  courses: () => `<span class="w">[01]</span> Complete Ethical Hacking Course For Beginners in Hindi  <span class="y">★ 4.1</span>
     ${link('https://www.udemy.com/course/complete-ethical-hacking-course-for-beginners-in-hindi/', 'udemy.com/course/complete-ethical-hacking-course-for-beginners-in-hindi')}
<span class="w">[02]</span> Dark Web Complete Course For Beginners  <span class="y">★ 4.4</span>
     ${link('https://www.udemy.com/course/dark-web-complete-mastery-course-for-beginners/', 'udemy.com/course/dark-web-complete-mastery-course-for-beginners')}`,
  youtube: () => { window.open('https://www.youtube.com/@nrcyberguard?sub_confirmation=1', '_blank', 'noopener'); return 'Opening youtube.com/@nrcyberguard ...'; },
  telegram: () => { window.open('https://t.me/nrcyberguard', '_blank', 'noopener'); return 'Opening t.me/nrcyberguard ...'; },
  socials: () => `YouTube    ${link('https://www.youtube.com/@nrcyberguard', '@nrcyberguard')}
Telegram   ${link('https://t.me/nrcyberguard', 't.me/nrcyberguard')}
Instagram  ${link('https://www.instagram.com/nrcyberguard', '@nrcyberguard')}
LinkedIn   ${link('https://www.linkedin.com/in/anil-yadav-cg', 'in/anil-yadav-cg')}
GitHub     ${link('https://github.com/CyberGuard-Anil', 'CyberGuard-Anil')}
TryHackMe  ${link('https://tryhackme.com/p/YadivansAnil', 'YadivansAnil')}
Udemy      ${link('https://www.udemy.com/user/cyber-guard-2/', 'cyber-guard-2')}`,
  certs: () => `<span class="g">✓</span> Certified Ethical Hacker (CEH), EC-Council, 2022
<span class="g">✓</span> Certified Penetration Testing Engineer (CPENT), 2022
<span class="g">✓</span> Practical Network Penetration Tester (PNPT), 2023
<span class="g">+</span> 20 more`,
  contact: () => `WhatsApp   ${link(WA, '+91 91180 98437')}
Email      <a href="${mailHref()}">${mailAddress()}</a>`,
  sponsor: () => `Past partners: <span class="w">PortSwigger · HackerDNA · JOPDF</span>
Formats: integrated segment, dedicated tutorial, evergreen placement, Telegram post, Shorts.
Ask for the media kit: <a href="${mailHref('Partnership with Cyber Guard')}">email Anil</a>`,
  tools: () => { window.open(WA_TOOLS, '_blank', 'noopener'); return `Opening WhatsApp to ask about hacking tools ... ${link(WA_TOOLS, '+91 91180 98437')}`; },
  ls: () => `readme.md  courses.txt  socials.txt  <span class="p">.secret</span>`,
  'ls -la': () => COMMANDS.ls(),
  hint: () => `Two fragments. Both base64.
<span class="y">1)</span> Read this page's HTML source (Ctrl+U).
<span class="y">2)</span> Open the browser console (F12).
Join them, decode, then: <span class="p">submit CG{...}</span>`,
  sudo: () => `<span class="r">guest is not in the sudoers file. This incident will be reported.</span>`,
  'rm -rf /': () => `<span class="r">Nice try.</span> Read-only filesystem. Also, rude.`,
  exit: () => `There is no exit. Only more learning.`,
  date: () => new Date().toString(),
  pwd: () => '/home/guest',
  hello: () => 'नमस्ते 👋 Type <span class="p">help</span> to begin.',
  namaste: () => COMMANDS.hello(),
};

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function initShell({ glitch } = {}) {
  const body = document.getElementById('shellBody');
  const out = document.getElementById('shellOut');
  const input = document.getElementById('shellIn');
  if (!body || !input) return;
  body.setAttribute('data-lenis-prevent', '');
  const history = [];
  let queue = Promise.resolve();
  let hIdx = 0;

  const print = (html, cls = '') => {
    const d = document.createElement('pre');
    if (cls) d.className = cls;
    d.innerHTML = html;
    out.append(d);
    body.scrollTop = body.scrollHeight;
  };

  print(`<span class="g">Connected to cyberguard.shell</span> (guest session)
Type <span class="p">help</span> to see what you can do here. There's a flag hidden on this site.
`);

  async function run(raw) {
    const cmd = String(raw).slice(0, 200).trim();
    print(`<span class="g">guest@cyberguard:~$</span> ${esc(cmd)}`);
    if (!cmd) return;
    history.push(cmd); hIdx = history.length;
    const [name, ...args] = cmd.split(/\s+/);
    const key = name.toLowerCase();

    if (key === 'clear') { out.innerHTML = ''; return; }
    if (key === 'cat') {
      const f = args[0];
      if (!f) return print('usage: cat &lt;file&gt;');
      if (f === '.secret') return print(`<span class="r">cat: .secret: Permission denied</span>\nThe real secret isn't in a file. Try <span class="p">hint</span>.`);
      const v = own(FILES, f);
      return print(v ? (typeof v === 'function' ? v() : v) : `cat: ${esc(f)}: No such file or directory`);
    }
    if (key === 'submit') {
      const flag = args.join(' ');
      if (!flag) return print('usage: submit CG{...}');
      const ok = (await sha256(flag)) === FLAG_SHA256;
      if (ok) {
        glitch?.(1.4);
        return print(`<span class="g">
 ███████╗██╗      █████╗  ██████╗
 ██╔════╝██║     ██╔══██╗██╔════╝
 █████╗  ██║     ███████║██║  ███╗
 ██╔══╝  ██║     ██╔══██║██║   ██║
 ██║     ███████╗██║  ██║╚██████╔╝
 ╚═╝     ╚══════╝╚═╝  ╚═╝ ╚═════╝  ACCEPTED</span>
You think like a hacker. Screenshot this and tag <span class="w">@nrcyberguard</span>.
Want to go further? ${link('https://www.udemy.com/course/complete-ethical-hacking-course-for-beginners-in-hindi/', 'Start the full course')}`);
      }
      glitch?.(0.5);
      return print(`<span class="r">✗ Wrong flag.</span> Close though? Type <span class="p">hint</span>.`);
    }
    const full = own(COMMANDS, cmd.toLowerCase()) || own(COMMANDS, key);
    if (full) return print(full());
    print(`<span class="r">${esc(name)}: command not found</span>. Type <span class="p">help</span>.`);
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const v = input.value; input.value = ''; queue = queue.then(() => run(v)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (hIdx > 0) input.value = history[--hIdx]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ''; }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const m = Object.keys(COMMANDS).concat(['clear', 'cat', 'submit']).filter(c => c.startsWith(input.value) && !c.includes(' '));
      if (m.length === 1) input.value = m[0] + ' ';
      else if (m.length > 1) print(m.join('  '));
    }
  });
  body.addEventListener('click', (e) => { if (!e.target.closest('a') && !window.getSelection().toString()) input.focus({ preventScroll: true }); });
}
