// Builds the Joobah email templates.
//
//   node email-templates/build.mjs
//
// Writes, for every email below:
//   dist/<name>.html     the finished email with {{placeholders}} for the server to fill in
//   dist/<name>.txt      the plain-text version (send both; some people read mail without images or styling)
//   preview/<name>.html  the same email with sample values, for looking at in a browser
//   preview/index.html   a page that lists them all
//
// To change how every email looks, edit `layout()`. To change what one email says, edit its entry in EMAILS.

import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "dist");
const preview = join(here, "preview");
mkdirSync(dist, { recursive: true });
mkdirSync(preview, { recursive: true });
copyFileSync(join(here, "../public/email/joobah-logo.png"), join(preview, "joobah-logo.png"));
copyFileSync(join(here, "../public/email/joobah-logo-white.png"), join(preview, "joobah-logo-white.png"));

// The brand sheet: burgundy for text and structure, orange for the one thing to click, smoke white for the page.
const C = { burgundy: "#6D0016", orange: "#FAA21B", ink: "#15070A", text: "#2b2b2b", muted: "#6b6b6b", page: "#F7F5F0", border: "#E5E7EB", white: "#FFFFFF" };
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Content may use {{placeholders}} and a little markup of our own: **bold** and [link text](url). Everything else is escaped.
const rich = (s) =>
  esc(s)
    .replace(/\*\*(.+?)\*\*/g, `<strong class="main" style="color:${C.ink};">$1</strong>`)
    .replace(/\[(.+?)\]\((.+?)\)/g, `<a href="$2" class="link" style="color:${C.burgundy};font-weight:600;">$1</a>`);
const plain = (s) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[(.+?)\]\((.+?)\)/g, "$1 ($2)");

/** The one button on an email. Works in Outlook too (the VML block) and falls back to a plain link elsewhere. */
function button(label, url) {
  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px;"><tr><td>
<!--[if mso]>
<v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="${url}" style="height:48px;v-text-anchor:middle;width:240px;" arcsize="20%" stroke="f" fillcolor="${C.orange}"><w:anchorlock/><center style="color:${C.ink};font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">${esc(label)}</center></v:roundrect>
<![endif]-->
<!--[if !mso]><!-- -->
<a href="${url}" class="btn" style="display:inline-block;background-color:${C.orange};color:${C.ink};font-family:${FONT};font-size:16px;font-weight:700;line-height:48px;height:48px;padding:0 32px;text-decoration:none;border-radius:10px;mso-hide:all;">${esc(label)}</a>
<!--<![endif]-->
</td></tr></table>`;
}

/** A short code to type into the app, large and easy to read aloud. */
function code(value) {
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;"><tr>
<td align="center" class="box" style="background-color:${C.page};border:1px solid ${C.border};border-radius:12px;padding:22px 16px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:34px;font-weight:700;letter-spacing:10px;color:${C.burgundy};">${value}</td>
</tr></table>`;
}

/** A small table of facts: what, when, where. */
function details(rows) {
  const tr = rows.map(([k, v], i) => `
<tr><td class="muted rule" style="padding:12px 0;${i ? `border-top:1px solid ${C.border};` : ""}width:110px;vertical-align:top;font-size:13px;color:${C.muted};font-family:${FONT};">${esc(k)}</td>
<td class="main rule" style="padding:12px 0;${i ? `border-top:1px solid ${C.border};` : ""}font-size:15px;font-weight:600;color:${C.ink};font-family:${FONT};">${v}</td></tr>`).join("");
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="box" style="margin:24px 0;background-color:${C.page};border:1px solid ${C.border};border-radius:12px;"><tr><td style="padding:6px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${tr}</table>
</td></tr></table>`;
}

function body(e) {
  const out = [];
  out.push(`<h1 class="h1 main" style="margin:0 0 16px;font-family:${FONT};font-size:26px;line-height:1.25;font-weight:700;letter-spacing:-0.01em;color:${C.ink};">${rich(e.heading)}</h1>`);
  for (const block of e.blocks) {
    if (typeof block === "string") out.push(`<p class="text" style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:1.6;color:${C.text};">${rich(block)}</p>`);
    else if (block.code) out.push(code(block.code));
    else if (block.details) out.push(details(block.details));
    else if (block.button) out.push(button(block.button[0], block.button[1]));
    else if (block.list) out.push(`<ul style="margin:0 0 16px;padding:0 0 0 20px;font-family:${FONT};font-size:16px;line-height:1.6;color:${C.text};">${block.list.map((li) => `<li style="margin:0 0 8px;">${rich(li)}</li>`).join("")}</ul>`);
    else if (block.note) out.push(`<p class="muted" style="margin:16px 0 0;font-family:${FONT};font-size:13px;line-height:1.6;color:${C.muted};">${rich(block.note)}</p>`);
  }
  return out.join("\n");
}

function text(e) {
  const out = [plain(e.heading).toUpperCase(), ""];
  for (const b of e.blocks) {
    if (typeof b === "string") out.push(plain(b), "");
    else if (b.code) out.push(`  ${b.code}`, "");
    else if (b.details) out.push(...b.details.map(([k, v]) => `${k}: ${v.replace(/<[^>]+>/g, "")}`), "");
    else if (b.button) out.push(`${b.button[0]}: ${b.button[1]}`, "");
    else if (b.list) out.push(...b.list.map((li) => `- ${plain(li)}`), "");
    else if (b.note) out.push(plain(b.note), "");
  }
  out.push("--", "Joobah", "Help: {{support_email}}", "Privacy: {{app_url}}/privacy-policy");
  return out.join("\n");
}


// Dark colours, written once. "auto" follows the reader's device, "light" and "dark" are fixed (used by the preview).
// The [data-ogsc] / [data-ogsb] selectors are for Outlook.com and the Outlook apps, which do not read prefers-color-scheme.
const DARK_RULES = `
    .page { background-color:#150A0C !important; }
    .card { background-color:#1E1115 !important; border-color:#321C20 !important; border-top-color:${C.orange} !important; }
    .main, .h1 { color:#F2EAEB !important; }
    .text { color:#D9CDCF !important; }
    .muted, .muted a { color:#A99A9D !important; }
    .box { background-color:#150A0C !important; border-color:#321C20 !important; color:${C.orange} !important; }
    .logo-light { display:none !important; }
    .logo-dark { display:block !important; max-height:none !important; overflow:visible !important; }
    a.link, .muted a.link, .text a.link { color:${C.orange} !important; }
    .rule { border-color:#321C20 !important; }`;
const OUTLOOK_DARK = `
  [data-ogsb] .page, [data-ogsb] .card { background-color:#1E1115 !important; }
  [data-ogsc] .main, [data-ogsc] .h1 { color:#F2EAEB !important; }
  [data-ogsc] .text { color:#D9CDCF !important; }
  [data-ogsc] .muted { color:#A99A9D !important; }
  [data-ogsc] a.link { color:${C.orange} !important; }`;
const themeCss = (mode) =>
  mode === "dark" ? DARK_RULES : mode === "light" ? "" : `  @media (prefers-color-scheme: dark) {${DARK_RULES}\n  }${OUTLOOK_DARK}`;

/** The frame around every email: a thin burgundy line, the logo, a white card, and a quiet footer. */
function layout(e, content, mode = "auto") {
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
<meta name="color-scheme" content="${mode === "light" ? "light" : mode === "dark" ? "dark" : "light dark"}">
<meta name="supported-color-schemes" content="${mode === "light" ? "light" : mode === "dark" ? "dark" : "light dark"}">
<title>${esc(e.subject)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
  body { margin:0; padding:0; width:100% !important; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
  table, td { mso-table-lspace:0pt; mso-table-rspace:0pt; border-collapse:collapse; }
  img { border:0; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; display:block; }
  a { color:${C.burgundy}; }
  .logo-dark { display:none; max-height:0; overflow:hidden; mso-hide:all; }
  @media only screen and (max-width:620px) {
    .container { width:100% !important; }
    .pad { padding:28px 22px !important; }
    .h1 { font-size:23px !important; }
    .btn { display:block !important; text-align:center; }
  }
${themeCss(mode)}
</style>
</head>
<body class="page" style="margin:0;padding:0;background-color:${C.page};">
<!-- The line people see next to the subject in their inbox. -->
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">${esc(e.preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="page" style="background-color:${C.page};"><tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="container" style="width:600px;max-width:600px;">
    <tr><td style="padding:0 4px 20px;">
      <a href="{{app_url}}" style="text-decoration:none;">
        <img class="logo-light" src="{{logo_url}}" width="132" height="33" alt="Joobah" style="width:132px;height:auto;">
        <img class="logo-dark" src="{{logo_white_url}}" width="132" height="33" alt="" style="width:132px;height:auto;">
      </a>
    </td></tr>
    <tr><td class="card" style="background-color:${C.white};border:1px solid ${C.border};border-top:4px solid ${C.burgundy};border-radius:16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="pad" style="padding:40px 40px 36px;">
${content}
      </td></tr></table>
    </td></tr>
    <tr><td align="center" class="muted" style="padding:24px 12px 0;font-family:${FONT};font-size:12px;line-height:1.7;color:${C.muted};">
      ${e.why}<br>
      Questions? Write to <a href="mailto:{{support_email}}" style="color:${C.muted};">{{support_email}}</a> &middot; <a href="{{app_url}}/privacy-policy" style="color:${C.muted};">Privacy</a>
    </td></tr>
  </table>
</td></tr></table>
</body>
</html>
`;
}

const WHY_ACCOUNT = "You’re getting this because of your Joobah account.";

const EMAILS = [
  {
    name: "verify-email",
    label: "Confirm your email",
    subject: "Confirm your email for Joobah",
    preheader: "Your confirmation code is {{code}}.",
    heading: "Confirm your email",
    why: WHY_ACCOUNT,
    blocks: [
      "Hi {{first_name}}, welcome to Joobah. Enter this code to confirm your email address and finish setting up your account.",
      { code: "{{code}}" },
      "The code works for **{{expires_minutes}} minutes**.",
      { note: "If you didn’t create a Joobah account, you can ignore this email. Nothing will happen." },
    ],
  },
  {
    name: "reset-password",
    label: "Reset your password",
    subject: "Your Joobah password reset code",
    preheader: "Use {{code}} to choose a new password.",
    heading: "Reset your password",
    why: WHY_ACCOUNT,
    blocks: [
      "Hi {{first_name}}, we got a request to reset the password for your account. Enter this code to choose a new one.",
      { code: "{{code}}" },
      "The code works for **{{expires_minutes}} minutes**.",
      { note: "Didn’t ask for this? Your password hasn’t changed, so you can ignore this email. If it keeps happening, write to us." },
    ],
  },
  {
    name: "welcome",
    label: "Welcome",
    subject: "Welcome to Joobah",
    preheader: "Three quick ways to get your first notes.",
    heading: "Welcome to Joobah, {{first_name}}",
    why: WHY_ACCOUNT,
    blocks: [
      "Your account is ready. Joobah listens to your meetings and recordings, then gives you clear notes and next steps, so you can pay attention to the people in the room.",
      { list: ["**Record your voice.** Say what is on your mind and get tidy notes.", "**Send Joobah to a meeting.** Paste a Meet, Teams or Zoom link and it joins and takes notes.", "**Upload a recording.** Drop in an audio file you already have."] },
      { button: ["Open Joobah", "{{app_url}}/dashboard"] },
      { note: "Your free plan includes {{free_hours}} hours each month." },
    ],
  },
  {
    name: "notes-ready",
    label: "Your notes are ready",
    subject: "Your notes are ready: {{meeting_title}}",
    preheader: "Open your summary and next steps.",
    heading: "Your notes are ready",
    why: "You’re getting this because meeting emails are turned on in your Joobah settings.",
    blocks: [
      "Hi {{first_name}}, Joobah has finished your notes for **{{meeting_title}}**.",
      { details: [["Meeting", "{{meeting_title}}"], ["When", "{{meeting_date}}"], ["Length", "{{meeting_length}}"]] },
      { button: ["Read your notes", "{{action_url}}"] },
      { note: "You can turn these emails off any time in Settings." },
    ],
  },
  {
    name: "booking-confirmed",
    label: "Booking confirmed",
    subject: "Booked: {{meeting_title}} on {{meeting_date}}",
    preheader: "{{meeting_title}}, {{meeting_date}} at {{meeting_time}}.",
    heading: "You’re booked",
    why: "You’re getting this because you booked a time through a Joobah scheduling page.",
    blocks: [
      "Hi {{guest_name}}, your meeting with **{{host_name}}** is confirmed.",
      { details: [["What", "{{meeting_title}}"], ["When", "{{meeting_date}}, {{meeting_time}} ({{time_zone}})"], ["Length", "{{duration}} minutes"], ["Where", "<a href=\"{{location_url}}\" class=\"link\" style=\"color:#6D0016;\">{{location_url}}</a>"]] },
      { button: ["Add to calendar", "{{calendar_url}}"] },
      { note: "Need to change the time or cancel? [Manage this booking]({{manage_url}}). Keep this email, because the link is how you make changes." },
    ],
  },
  {
    name: "admin-invite",
    label: "Admin invite",
    subject: "You’ve been invited to the Joobah admin area",
    preheader: "Accept your invite. It expires in 48 hours.",
    heading: "You’ve been invited",
    why: "You’re getting this because {{inviter_name}} invited this email address.",
    blocks: [
      "Hi, **{{inviter_name}}** has invited you to help run Joobah as an **{{role}}**.",
      { button: ["Accept the invite", "{{action_url}}"] },
      "This invite works for **48 hours** and can only be used once.",
      { note: "If you weren’t expecting this, ignore this email. No account is created until you accept." },
    ],
  },
  {
    name: "share-notes",
    label: "Notes shared with you",
    subject: "{{sender_name}} shared notes with you",
    preheader: "{{meeting_title}}",
    heading: "{{sender_name}} shared notes with you",
    why: "You’re getting this because {{sender_name}} chose to share notes with this email address.",
    blocks: [
      "**{{sender_name}}** shared the notes from **{{meeting_title}}** with you. You can read them in your browser. They are view-only.",
      { button: ["Open the notes", "{{action_url}}"] },
      { note: "Only the notes {{sender_name}} chose to share are shown. Later edits they make aren’t shared automatically." },
    ],
  },
];

// Sample values so the preview looks real. These never go into dist/.
const SAMPLE = {
  app_url: "https://app.joobah.com", support_email: "support@joobah.com", first_name: "Amina", code: "482 913", expires_minutes: "15", free_hours: "4",
  meeting_title: "Weekly product sync", meeting_date: "Friday 20 November", meeting_time: "14:00", meeting_length: "42 minutes", time_zone: "Africa/Lagos", duration: "30",
  guest_name: "Amina", host_name: "Tosin Sho", location_url: "https://meet.google.com/abc-defg-hij", calendar_url: "https://app.joobah.com/api/calendar.ics", manage_url: "https://app.joobah.com/manage/token",
  action_url: "https://app.joobah.com/example", inviter_name: "Tosin Sho", role: "operator", sender_name: "Tosin Sho",
  logo_url: "joobah-logo.png", logo_white_url: "joobah-logo-white.png",
};
const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (m, k) => SAMPLE[k] ?? m);
// In the finished files the logo addresses are placeholders the server fills with real, public https addresses.

for (const e of EMAILS) {
  const html = layout(e, body(e));
  writeFileSync(join(dist, `${e.name}.html`), html);
  writeFileSync(join(dist, `${e.name}.txt`), text(e) + "\n");
  writeFileSync(join(preview, `${e.name}.html`), fill(layout(e, body(e), "light")));
  writeFileSync(join(preview, `${e.name}.dark.html`), fill(layout(e, body(e), "dark")));
}

writeFileSync(
  join(preview, "index.html"),
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Joobah emails</title>
<style>
body{margin:0;font-family:${FONT};background:#f4f4f5;display:flex;height:100vh}
nav{width:240px;background:#fff;border-right:1px solid #e5e7eb;padding:20px 12px;overflow:auto}
nav h1{font-size:13px;margin:0 8px 12px;color:#6b6b6b;font-weight:600;text-transform:uppercase;letter-spacing:.08em}
nav a{display:block;padding:10px 12px;border-radius:8px;color:#15070A;text-decoration:none;font-size:14px}
nav a:hover,nav a.on{background:#F7F5F0;color:#6D0016;font-weight:600}
.mode{display:flex;gap:4px;margin:0 4px 16px;padding:4px;border:1px solid #e5e7eb;border-radius:10px;background:#fafafa}
.mode button{flex:1;border:0;border-radius:7px;padding:7px 0;font:600 13px ${FONT};background:transparent;color:#6b6b6b;cursor:pointer}
.mode button.on{background:#6D0016;color:#fff}
iframe{flex:1;border:0;height:100%}
</style></head><body>
<nav><h1>Joobah emails</h1>
<div class="mode" role="group" aria-label="Appearance"><button data-m="" class="on">Light</button><button data-m=".dark">Dark</button></div>
${EMAILS.map((e, i) => `<a href="#${e.name}" data-n="${e.name}" class="${i ? "" : "on"}">${e.label}</a>`).join("")}</nav>
<iframe name="v" src="${EMAILS[0].name}.html"></iframe>
<script>
let name="${EMAILS[0].name}", mode="";
const f=document.querySelector("iframe"), go=()=>{f.src=name+mode+".html"};
document.querySelectorAll("nav a").forEach(a=>a.onclick=e=>{e.preventDefault();name=a.dataset.n;document.querySelectorAll("nav a").forEach(x=>x.classList.toggle("on",x===a));go()});
document.querySelectorAll(".mode button").forEach(b=>b.onclick=()=>{mode=b.dataset.m;document.querySelectorAll(".mode button").forEach(x=>x.classList.toggle("on",x===b));go()});
</script></body></html>`,
);

console.log(`Built ${EMAILS.length} emails into ${dist} and ${preview}`);
