# LangPlayer homepage

The public website for **LangPlayer**, a desktop video player for learning languages from films and series. It explains what LangPlayer does, hosts the user guide and troubleshooting pages, links to the desktop downloads, and has forms for bug reports, feature requests and sponsor requests.

It is a static site: plain HTML, CSS and JavaScript, with no build step and no GitHub Actions. It is published with GitHub Pages from the `main` branch, root folder. It works on phones and desktops.

Live site (after enabling Pages): <https://profile-palash.github.io/LangPlayer/>

## Files

| Path | What it is |
|---|---|
| `index.html` | Homepage: features, quick start, downloads, docs links, feedback, sponsors |
| `guide.html` | User guide (adapted from the desktop app's user guide) |
| `troubleshooting.html` | Troubleshooting (adapted from the desktop app's troubleshooting guide) |
| `feedback.html` | Bug report / feature request form |
| `sponsor.html` | Sponsor request form for companies |
| `404.html` | Not-found page |
| `.nojekyll` | Tells GitHub Pages to publish the files as they are |
| `assets/css/style.css` | Styles (dark theme) |
| `assets/js/config.js` | Site configuration: Telegram bot token and chat id, repository name, Buy Me a Coffee URL |
| `assets/js/site.js` | Mobile menu, sponsor list |
| `assets/js/downloads.js` | Points download buttons at the latest release of this repo |
| `assets/js/forms.js` | Sends the forms to Telegram, or offers a prefilled GitHub issue |
| `assets/data/sponsors.json` | Sponsors shown on the homepage (empty for now) |
| `assets/img/` | Logo and screenshots from the desktop app |
| `LICENSE` | GNU GPL v3 (same licence as LangPlayer) |

## Preview locally

```sh
python3 -m http.server 8000
# open http://localhost:8000/
```

## Publish with GitHub Pages

1. Push these files to the root of the `main` branch of `profile-palash/LangPlayer`.
2. In the repository, open **Settings → Pages → Build and deployment**.
3. Set **Source** to **Deploy from a branch**, **Branch** to `main`, folder **/ (root)**, and save.

GitHub publishes the site within a minute or two. Every later push to `main` updates it. No workflow is needed.

## Downloads

The download buttons always point at releases of **this** repository (`profile-palash/LangPlayer`), never at the desktop source repository, which may become private.

When the page loads, it asks the public GitHub API for the releases of `profile-palash/LangPlayer`.

- If a release exists, each button links straight to its file in the latest release and shows the file name and size:
  - Linux: `LangPlayer-<version>-x86_64.AppImage`
  - Windows: `LangPlayer-<version>-windows-x64.zip` (and `...-windows-x64-setup.exe` if an installer is published)
  - macOS: `LangPlayer-<version>-macos-universal.dmg`
- If there is no release yet, or GitHub cannot be reached, the buttons keep their default link to <https://github.com/profile-palash/LangPlayer/releases>, so the page still works.

The version badge in the header only appears when a release exists. Nothing needs to be updated by hand when you publish a new release.

### Adding desktop releases to this repo

Upload the desktop files by hand:

1. Download the files of the desktop release (for example `LangPlayer-0.1.0-x86_64.AppImage`, `LangPlayer-0.1.0-windows-x64.zip` and `LangPlayer-0.1.0-macos-universal.dmg`).
2. In `profile-palash/LangPlayer`, open **Releases → Draft a new release**.
3. Choose a tag such as `v0.1.0`, add a title and notes, and attach the files.
4. Publish the release (draft releases are not shown on the website).

Keep the file names in the same pattern, because the download buttons find files by name.

## Forms and Telegram

The feedback form (`feedback.html`) and the sponsor form (`sponsor.html`) send the message from the visitor's browser straight to Telegram through the bot **@langplayer_bot**.

The settings are in `assets/js/config.js`:

- `TELEGRAM_BOT_TOKEN`: the token of @langplayer_bot. It is already filled in.
- `TELEGRAM_CHAT_ID`: the chat that receives the messages. It is set to the owner's private chat with @langplayer_bot (`1568043342`).

### Changing the chat

The owner has already sent `/start` to @langplayer_bot, so the bot can message that chat. To send messages to a different chat instead:

1. Send `/start` (or any message) to @langplayer_bot from that chat.
2. On your own computer, open (replace `<TOKEN>` with the bot token):

   ```sh
   curl "https://api.telegram.org/bot<TOKEN>/getUpdates"
   ```

3. Look for `"chat":{"id":...}` and put that number in `TELEGRAM_CHAT_ID` in `assets/js/config.js`, then commit and push.

After publishing, send a test message from the website and check that it arrives in Telegram.

### If the chat id is empty or delivery fails

If `TELEGRAM_CHAT_ID` is empty, the forms do not say the message was sent. They tell the visitor the message was **not** sent and offer a link that opens a prefilled GitHub issue on `profile-palash/LangPlayer`. The same happens if Telegram cannot be reached or refuses the message. GitHub issues are public, and creating one needs a GitHub account.

### Security note

Because the site is public and static, the bot token in `assets/js/config.js` can be read by anyone who opens the site or the repository. Anyone with the token can control @langplayer_bot: read messages sent to it, send messages as the bot, or change its settings. If that is a concern, get a new token from BotFather (`/revoke`) and deliver form messages through a server-side step that keeps the token secret.

## Sponsors

The homepage has a **Sponsors** section. It reads `assets/data/sponsors.json`. While the list is empty it shows "No sponsors yet" with a link to the sponsor form.

To add a sponsor, put the logo in `assets/img/sponsors/` and add an entry:

```json
{
  "sponsors": [
    { "name": "Example Company", "url": "https://example.com", "logo": "assets/img/sponsors/example.svg", "tagline": "Optional short line" }
  ]
}
```

`url`, `logo` and `tagline` are optional.

## Support

Buy Me a Coffee: <https://buymeacoffee.com/palash.hossain>

## Licence

LangPlayer is free software under the GNU General Public License v3.0 or later. See `LICENSE`.
