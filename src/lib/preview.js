// Preview engine: sample replies and generated sample websites, so the whole
// interface can be tried instantly without downloading a model.

const sleep = ms => new Promise(r => setTimeout(r, ms));
let stopped = false;
export const stop = () => {
  stopped = true;
};

async function* drip(text, size, delay) {
  stopped = false;
  for (let i = 0; i < text.length; i += size) {
    if (stopped) return;
    await sleep(delay);
    yield text.slice(i, i + size);
  }
}

// ---------- chat ----------
const CANNED = [
  {
    match: /solar panel/i,
    text: `Solar panels turn light into electricity with the **photovoltaic effect**.

1. **Light hits a silicon cell.** Each panel is made of cells built from two layers of silicon, treated so one layer has extra electrons and the other has room for more.
2. **Photons knock electrons loose.** When sunlight is absorbed, its energy frees electrons from their atoms.
3. **The junction pushes them one way.** The boundary between the two layers creates an electric field that sends the freed electrons in a single direction.
4. **Metal contacts collect the flow.** Thin metal lines on the cell gather the moving electrons into a current: direct current (DC).
5. **An inverter converts it.** Homes run on alternating current (AC), so an inverter changes the DC before it reaches your sockets.

A typical home panel converts about 20% of the sunlight that hits it into electricity.`
  },
  {
    match: /out-of-office/i,
    text: `Here's a short, friendly one you can adapt:

> **Subject:** Out of office until Monday 12 May
>
> Hi there,
>
> Thanks for your email. I'm away until **Monday 12 May** and won't be checking messages.
>
> If it's urgent, please contact **Sam Patel** at sam@example.com. Otherwise I'll reply when I'm back.
>
> Best,
> Jordan

Swap in your dates and a real backup contact before you turn it on.`
  },
  {
    match: /lisbon/i,
    text: `## 3 days in Lisbon on a budget

**Day 1: Alfama and the old town**
- Walk up to the **Miradouro de Santa Luzia** viewpoint in the morning; it's free.
- Visit the **Sé Cathedral**, then get lost in Alfama's lanes.
- Dinner at a *tasca* (a small family restaurant): a fish dish and wine is usually €12–15.

**Day 2: Belém**
- Take tram 15 to Belém (about €2 with a Viva Viagem card).
- See the **Jerónimos Monastery** outside and the **Belém Tower**. Both are free on the first Sunday of the month for residents; check current rules before you go.
- Try a *pastel de nata* at the original Pastéis de Belém (around €1.40).

**Day 3: LX Factory and sunset**
- Browse the shops and street art at **LX Factory**.
- End at **Miradouro da Senhora do Monte** for the best free sunset in the city.

**Money tips:** get a 24-hour transport pass (about €7), eat your main meal at lunch when *prato do dia* specials are cheaper, and drink tap water, which is safe.`
  },
  {
    match: /\blet\b.*\bconst\b|\bconst\b.*\blet\b/i,
    text: `Both declare **block-scoped** variables. The difference is whether you can reassign them.

- **\`const\`**: the name can't be pointed at a new value.
- **\`let\`**: the name can be reassigned later.

\`\`\`js
const name = 'Ava';
name = 'Ben';        // TypeError: Assignment to constant variable.

let count = 0;
count = count + 1;   // fine
\`\`\`

\`const\` doesn't make objects unchangeable, only the binding:

\`\`\`js
const user = { name: 'Ava' };
user.name = 'Ben';   // allowed: the object itself can change
\`\`\`

**Rule of thumb:** use \`const\` by default and switch to \`let\` only when you need to reassign. Avoid \`var\`.`
  }
];

export async function* chatReply(text, modelName) {
  await sleep(700);
  const canned = CANNED.find(c => c.match.test(text));
  const body = canned
    ? canned.text
    : `**You're in Preview mode.** ${modelName} is showing sample replies, so this isn't a real answer to your message.\n\nTo get real answers, open **Settings → Model engine** and choose **On this device**. ShinelightAI then downloads the model once and runs it privately in your browser; nothing you type leaves your device.\n\nIn the meantime, try one of the suggested prompts on the home screen to see full sample answers.`;
  yield* drip(body, 4, 14);
}

// ---------- Shinebase sample sites ----------
const KINDS = [
  {
    kind: 'food',
    words: /bakery|cafe|café|coffee|restaurant|pizza|bistro|bar\b|food|kitchen|deli|patisserie|bread/i,
    name: 'Crumb & Co.',
    font: 'Young+Serif',
    family: "'Young Serif', Georgia, serif",
    body: "'Figtree', system-ui, sans-serif",
    bodyFont: 'Figtree:wght@400;600',
    colors: { bg: '#FFFFFF', ink: '#1F3D2B', soft: '#EAF2E3', accent: '#E9B949', muted: '#56685B' },
    headline: n => `Bread baked before sunrise, gone by noon.`,
    sub: n => `${n} is a small neighbourhood bakery making sourdough, laminated pastries and seasonal cakes by hand, every morning from 6:30.`,
    cta: 'See today’s bakes',
    features: [
      ['Long-fermented dough', 'Our sourdough rests for 36 hours, which gives it a crisp crust and an open, tangy crumb.'],
      ['Local flour and butter', 'We buy stone-milled flour from a mill 40 km away and cultured butter from a family dairy.'],
      ['Order ahead', 'Reserve loaves and cakes by 4 pm the day before and pick them up on your way to work.']
    ],
    listTitle: 'On the counter today',
    list: [
      ['Country sourdough', '€6.50'],
      ['Cardamom bun', '€3.20'],
      ['Almond croissant', '€3.80'],
      ['Rye & seed loaf', '€6.00'],
      ['Lemon drizzle slice', '€3.50']
    ],
    formTitle: 'Reserve a loaf',
    formAction: 'Reserve',
    art: c => `<svg viewBox="0 0 320 240" role="img" aria-label="A loaf of sourdough bread"><ellipse cx="160" cy="200" rx="130" ry="18" fill="${c.soft}"/><path d="M40 170c0-70 55-115 120-115s120 45 120 115c0 18-14 26-30 26H70c-16 0-30-8-30-26z" fill="${c.accent}"/><path d="M95 105c20 15 40 18 60 10M150 90c22 14 45 16 68 6M110 140c25 12 55 13 85 2" stroke="${c.ink}" stroke-width="7" stroke-linecap="round" fill="none" opacity=".55"/></svg>`
  },
  {
    kind: 'portfolio',
    words: /portfolio|photograph|designer|artist|illustrat|architect|personal site|resume|cv\b|freelance/i,
    name: 'Ava Reyes',
    font: 'Bricolage+Grotesque:opsz,wght@12..96,400;12..96,700',
    family: "'Bricolage Grotesque', system-ui, sans-serif",
    body: "'Bricolage Grotesque', system-ui, sans-serif",
    bodyFont: '',
    colors: { bg: '#F7F7F5', ink: '#141414', soft: '#E6E7EE', accent: '#2B4BF2', muted: '#5B5E66' },
    headline: n => `${n} photographs people at work.`,
    sub: n => `Editorial and documentary photography for magazines, brands and non-profits. Based in Lisbon, working everywhere.`,
    cta: 'View selected work',
    features: [
      ['Editorial', 'Portrait series and features for print and online magazines.'],
      ['Brand stories', 'Behind-the-scenes photography of real teams, not stock poses.'],
      ['Documentary', 'Long-form projects with charities and community groups.']
    ],
    listTitle: 'Recent projects',
    list: [
      ['Night shift, Porto harbour', '2025'],
      ['The last cobblers of Lisbon', '2024'],
      ['Field notes: olive harvest', '2024'],
      ['Makers series for Atlas Studio', '2023']
    ],
    formTitle: 'Start a project',
    formAction: 'Send enquiry',
    art: c => `<svg viewBox="0 0 320 240" role="img" aria-label="A camera"><rect x="40" y="70" width="240" height="140" rx="18" fill="${c.ink}"/><rect x="110" y="48" width="100" height="34" rx="8" fill="${c.ink}"/><circle cx="160" cy="140" r="50" fill="${c.bg}"/><circle cx="160" cy="140" r="34" fill="${c.accent}"/><circle cx="148" cy="128" r="9" fill="${c.bg}" opacity=".8"/><rect x="232" y="86" width="28" height="14" rx="4" fill="${c.accent}"/></svg>`
  },
  {
    kind: 'product',
    words: /app\b|saas|startup|software|tool|platform|product|launch|dashboard|api\b|ai\b|budget/i,
    name: 'Penny',
    font: 'Onest:wght@400;600;800',
    family: "'Onest', system-ui, sans-serif",
    body: "'Onest', system-ui, sans-serif",
    bodyFont: '',
    colors: { bg: '#F3F6FA', ink: '#0F1B2D', soft: '#DCE9F5', accent: '#0E7C66', muted: '#4F5D70' },
    headline: n => `Know where your money went before the month ends.`,
    sub: n => `${n} sorts every purchase into simple categories and tells you, in plain numbers, how much you can still spend this week.`,
    cta: 'Join the waitlist',
    features: [
      ['Connects in a minute', 'Link your bank account securely, or import a CSV if you prefer to stay offline.'],
      ['One weekly number', 'Instead of charts, you get one figure: what’s left to spend until Sunday.'],
      ['Shared budgets', 'Plan groceries and rent with a partner or housemates without sharing logins.']
    ],
    listTitle: 'Pricing',
    list: [
      ['Personal: everything you need for one person', 'Free'],
      ['Household: shared budgets for up to 5 people', '€4 / month'],
      ['Annual Household plan', '€40 / year']
    ],
    formTitle: 'Get early access',
    formAction: 'Join the waitlist',
    art: c => `<svg viewBox="0 0 320 240" role="img" aria-label="The app on a phone showing money left to spend"><rect x="95" y="14" width="130" height="220" rx="22" fill="${c.ink}"/><rect x="104" y="26" width="112" height="196" rx="14" fill="#fff"/><text x="160" y="70" text-anchor="middle" font-family="sans-serif" font-size="11" fill="${c.muted}">Left this week</text><text x="160" y="102" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="800" fill="${c.ink}">€142</text><rect x="118" y="124" width="84" height="8" rx="4" fill="${c.soft}"/><rect x="118" y="124" width="52" height="8" rx="4" fill="${c.accent}"/><rect x="118" y="148" width="84" height="16" rx="5" fill="${c.soft}"/><rect x="118" y="172" width="84" height="16" rx="5" fill="${c.soft}"/><rect x="118" y="196" width="60" height="16" rx="5" fill="${c.soft}"/></svg>`
  },
  {
    kind: 'fitness',
    words: /gym|fitness|yoga|running|run club|sport|club|training|coach|climb|swim|cycling/i,
    name: 'Tempo Run Club',
    font: 'Barlow+Condensed:wght@600;800',
    family: "'Barlow Condensed', system-ui, sans-serif",
    body: "'Barlow', system-ui, sans-serif",
    bodyFont: 'Barlow:wght@400;600',
    colors: { bg: '#FFFFFF', ink: '#10284A', soft: '#E7EEF8', accent: '#FF6B4A', muted: '#4C5D75' },
    headline: n => `Run with your neighbours, three times a week.`,
    sub: n => `${n} is a free, friendly running club. Every pace is welcome and nobody runs alone.`,
    cta: 'See this week’s runs',
    features: [
      ['All paces welcome', 'We split into pace groups, so whether you run 5 or 7 minutes per km, you’ll have company.'],
      ['Free to join', 'No membership fee, no kit rules. Just turn up in trainers.'],
      ['Coffee afterwards', 'Saturday runs finish at the bakery on the corner. Stay for a chat.']
    ],
    listTitle: 'Weekly runs',
    list: [
      ['Tuesday: 5 km easy loop', '7:00 pm'],
      ['Thursday: intervals in the park', '7:00 pm'],
      ['Saturday: 8–12 km long run', '8:30 am']
    ],
    formTitle: 'Join the club',
    formAction: 'Sign me up',
    art: c => `<svg viewBox="0 0 320 240" role="img" aria-label="A running track"><rect x="20" y="40" width="280" height="160" rx="80" fill="${c.accent}"/><rect x="50" y="70" width="220" height="100" rx="50" fill="${c.bg}"/><rect x="35" y="55" width="250" height="130" rx="65" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="10 8"/><circle cx="160" cy="120" r="22" fill="${c.ink}"/></svg>`
  },
  {
    kind: 'general',
    words: /./,
    name: 'Lumen Studio',
    font: 'Instrument+Sans:wght@400;600;700',
    family: "'Instrument Sans', system-ui, sans-serif",
    body: "'Instrument Sans', system-ui, sans-serif",
    bodyFont: '',
    colors: { bg: '#FBFAFF', ink: '#24163D', soft: '#ECE6FA', accent: '#7B3FE4', muted: '#5E5471' },
    headline: n => `Small team, careful work, clear results.`,
    sub: n => `${n} helps local organisations plan, design and launch the things their customers use every day.`,
    cta: 'See what we do',
    features: [
      ['Plan', 'We start with a short workshop to agree what success looks like.'],
      ['Design', 'You see real drafts within a week, not slide decks.'],
      ['Launch', 'We stay on for a month after launch to fix what real use uncovers.']
    ],
    listTitle: 'Recent work',
    list: [
      ['Booking system for a city library', '2025'],
      ['New website for a family law practice', '2024'],
      ['Ordering app for a farm shop', '2024']
    ],
    formTitle: 'Get in touch',
    formAction: 'Send message',
    art: c => `<svg viewBox="0 0 320 240" role="img" aria-label="Overlapping shapes"><circle cx="130" cy="120" r="80" fill="${c.accent}"/><rect x="150" y="60" width="130" height="130" rx="20" fill="${c.soft}" opacity=".9"/><circle cx="215" cy="125" r="30" fill="${c.ink}"/></svg>`
  }
];

function siteName(prompt, fallback) {
  const m = /(?:called|named)\s+["“']?([A-Z0-9][\w'’&.-]*(?:\s+(?:&|and|[A-Z0-9][\w'’&.-]*)){0,3})/.exec(prompt);
  return m ? m[1].replace(/[.,]$/, '') : fallback;
}

export function buildSite(prompt) {
  const k = KINDS.find(x => x.words.test(prompt));
  const n = siteName(prompt, k.name);
  const c = k.colors;
  const fonts = [k.font, k.bodyFont].filter(Boolean).map(f => `family=${f}`).join('&');
  const list = k.list
    .map(([a, b]) => `        <li><span>${a}</span><span class="price">${b}</span></li>`)
    .join('\n');
  const feats = k.features
    .map(([t, d]) => `      <article>\n        <h3>${t}</h3>\n        <p>${d}</p>\n      </article>`)
    .join('\n');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${n}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?${fonts}&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: ${c.bg};
      --ink: ${c.ink};
      --soft: ${c.soft};
      --accent: ${c.accent};
      --muted: ${c.muted};
      --display: ${k.family};
      --body: ${k.body};
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--ink); font: 17px/1.55 var(--body); }
    a { color: inherit; }
    :focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
    .wrap { width: min(1080px, 100% - 40px); margin: 0 auto; }
    header { padding: 22px 0; }
    nav { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .logo { font: 700 22px/1 var(--display); text-decoration: none; }
    nav ul { display: flex; gap: 24px; list-style: none; margin: 0; padding: 0; font-size: 15px; }
    nav ul a { text-decoration: none; color: var(--muted); }
    nav ul a:hover { color: var(--ink); }
    .hero { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 48px; align-items: center; padding: 56px 0 80px; }
    h1 { font: 700 clamp(40px, 6vw, 72px)/1.02 var(--display); letter-spacing: -0.02em; margin: 0 0 20px; max-width: 14ch; }
    .hero p { font-size: 19px; color: var(--muted); max-width: 46ch; margin: 0 0 28px; }
    .button { display: inline-block; padding: 14px 24px; border-radius: 999px; background: var(--ink); color: var(--bg); font-weight: 600; text-decoration: none; border: 0; font: 600 16px var(--body); cursor: pointer; }
    .button:hover { background: var(--accent); color: var(--ink); }
    .art svg { width: 100%; height: auto; }
    .features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 36px; padding: 64px 0; border-top: 2px solid var(--ink); }
    h2 { font: 700 clamp(28px, 3.5vw, 40px)/1.1 var(--display); margin: 0 0 24px; }
    h3 { font: 700 22px/1.2 var(--display); margin: 0 0 8px; }
    .features p { margin: 0; color: var(--muted); }
    .list { background: var(--soft); padding: 72px 0; }
    .list ul { list-style: none; margin: 0; padding: 0; max-width: 680px; }
    .list li { display: flex; justify-content: space-between; gap: 16px; padding: 14px 0; border-bottom: 1px solid color-mix(in srgb, var(--ink) 18%, transparent); }
    .price { font-weight: 600; white-space: nowrap; }
    .contact { padding: 80px 0; display: grid; grid-template-columns: 1fr 1fr; gap: 48px; }
    form { display: grid; gap: 14px; }
    label { display: grid; gap: 6px; font-size: 15px; font-weight: 600; }
    input, textarea { font: inherit; padding: 12px 14px; border-radius: 10px; border: 1.5px solid color-mix(in srgb, var(--ink) 25%, transparent); background: #fff; color: var(--ink); }
    .done { margin: 0; font-weight: 600; color: var(--accent); }
    footer { padding: 28px 0 40px; font-size: 14px; color: var(--muted); border-top: 1px solid color-mix(in srgb, var(--ink) 15%, transparent); }
    @media (max-width: 760px) {
      nav ul { display: none; }
      .hero, .contact { grid-template-columns: 1fr; }
      .hero { padding-top: 24px; gap: 28px; }
      .features { grid-template-columns: 1fr; gap: 24px; }
    }
    @media (prefers-reduced-motion: no-preference) {
      .art { animation: rise 700ms cubic-bezier(.2,.8,.2,1) both; }
      @keyframes rise { from { opacity: 0; transform: translateY(16px); } }
    }
  </style>
</head>
<body>
  <header class="wrap">
    <nav aria-label="Main">
      <a class="logo" href="#top">${n}</a>
      <ul>
        <li><a href="#about">About</a></li>
        <li><a href="#list">${k.listTitle}</a></li>
        <li><a href="#contact">Contact</a></li>
      </ul>
    </nav>
  </header>

  <main id="top">
    <section class="hero wrap">
      <div>
        <h1>${k.headline(n)}</h1>
        <p>${k.sub(n)}</p>
        <a class="button" href="#list">${k.cta}</a>
      </div>
      <div class="art">
        ${k.art(c)}
      </div>
    </section>

    <section class="features wrap" id="about" aria-label="What makes ${n} different">
${feats}
    </section>

    <section class="list" id="list">
      <div class="wrap">
        <h2>${k.listTitle}</h2>
        <ul>
${list}
        </ul>
      </div>
    </section>

    <section class="contact wrap" id="contact">
      <div>
        <h2>${k.formTitle}</h2>
        <p>Leave your details and we’ll reply within one working day.</p>
      </div>
      <form id="form">
        <label>Name <input name="name" autocomplete="name" required></label>
        <label>Email <input name="email" type="email" autocomplete="email" required></label>
        <label>Message <textarea name="message" rows="4"></textarea></label>
        <button class="button" type="submit">${k.formAction}</button>
      </form>
    </section>
  </main>

  <footer>
    <div class="wrap">© ${new Date().getFullYear()} ${n}</div>
  </footer>

  <script>
    document.getElementById('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var done = document.createElement('p');
      done.className = 'done';
      done.textContent = 'Thanks! We’ve got your message and will reply soon.';
      this.replaceWith(done);
    });
  </script>
</body>
</html>`;
  return { name: n, kind: k.kind, html };
}

export async function* buildReply(prompt, firstPrompt) {
  await sleep(900);
  const followUp = Boolean(firstPrompt);
  const { name, html } = buildSite(firstPrompt || prompt);
  const intro = followUp
    ? `**Preview mode:** here's a fresh sample build of the ${name} site. In Preview mode Shinebase can't apply specific edits; switch the engine to **On this device** in Settings for real, editable builds.\n\n`
    : `I built a one-page site for **${name}** with a hero, three reasons to visit, a list section and a working contact form. It follows the Shinebase design rules and works on phones.\n\n`;
  yield* drip(intro, 6, 12);
  yield* drip('```html\n' + html + '\n```', 48, 9);
  yield* drip(`\n\n**Next steps you could ask for:**\n- Add a dark colour scheme\n- Add a gallery or testimonials section\n- Change the colours to match your brand`, 6, 12);
}
