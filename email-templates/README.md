# Joobah email templates

Seven ready-to-send emails in the Joobah look: a clean white card, a burgundy top line, the logo, and one orange button.
Each comes as HTML and as plain text. Send **both** (a multipart email) so it reads well everywhere.

| File | When it is sent |
|---|---|
| `verify-email` | After sign-up, to confirm the address (6-digit code) |
| `reset-password` | When someone asks to reset their password (6-digit code) |
| `welcome` | Once the email is confirmed |
| `notes-ready` | When a meeting's notes are finished (only if the person has meeting emails on) |
| `booking-confirmed` | To a guest after they book a time |
| `admin-invite` | When an admin invites someone to the admin area |
| `share-notes` | When someone shares notes with an email address |

## Using them

The finished files are in `dist/`. They contain `{{placeholders}}` for the server to fill in. This repo does not send email;
the backend does. Hand `dist/` to whoever owns sending, or load the files from there.

Placeholders you need to fill:

- **Everywhere:** `app_url` (for example `https://app.joobah.com`), `support_email`, `logo_url` and `logo_white_url`.
  The logos are in `public/email/` (`joobah-logo.png` and `joobah-logo-white.png`). They must be full public `https://` addresses, such as
  `https://app.joobah.com/email/joobah-logo.png`, because email programs cannot load images from a computer or a page behind sign-in.
- **Codes:** `first_name`, `code`, `expires_minutes`.
- **Welcome:** `first_name`, `free_hours`.
- **Notes ready:** `first_name`, `meeting_title`, `meeting_date`, `meeting_length`, `action_url`.
- **Booking:** `guest_name`, `host_name`, `meeting_title`, `meeting_date`, `meeting_time`, `time_zone`, `duration`, `location_url`, `calendar_url`, `manage_url`.
- **Admin invite:** `inviter_name`, `role`, `action_url`.
- **Share:** `sender_name`, `meeting_title`, `action_url`.
- **Subject lines and the inbox preview line** also use these, so fill them in the subject too.

Escape any value that comes from a person (names, meeting titles) before putting it into the HTML.

## Looking at them

```bash
node email-templates/build.mjs
python3 -m http.server 3010 --directory email-templates/preview
```

Then open http://localhost:3010. The preview fills in sample values.

## Changing them

Edit `build.mjs` and run it again.

- To change how **every** email looks, edit `layout()`.
- To change what **one** email says, edit its entry in `EMAILS`.
- Colours are at the top (`C`). Burgundy `#6D0016`, orange `#FAA21B`, smoke white `#F7F5F0`.

## Built to work in

Gmail, Apple Mail, Outlook (including the Windows desktop app, which gets a special button), and phones. It is a single 600-pixel column
that narrows on small screens. It switches to a dark version where the email app supports it. Everything is styled inline and uses system
fonts, so nothing depends on a web font loading.

**Before going live,** send a test of each to a Gmail, an Outlook and an iPhone address. Email programs differ, and a real test is the only
way to be sure.
