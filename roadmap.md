# Roadmap

## Adsterra-only restoration and permanent TV removal (2026-12-04)
- [x] Removed Live TV pages, navigation, admin controls, router and proxy sources; series/movie TV-device keys remain (11 remote regression tests).
- [x] Deleted Live TV channels/categories, playlist/proxy settings, Adcash/AdOperator settings and router row; read back absent. Deleted the live Cloud function and both `live-tv-proxy`/`livetv-proxy` in the connected EGD server. Connected Cloudflare list contains no TV worker.
- [x] Restored Adsterra player, task/invite and Telegram download triggers without trapping users or fabricating impressions. A blocked browser open does not consume a slot; configured provider connections preconnect without firing ads.
- [x] Real admin analytics API loads. Fixed the false red drop warning that compared partial today with a complete yesterday; genuine completed-day warnings remain. Modernized the settings form; saved original settings and read them back after reload. Dark 360px screen has no overflow.
- [x] 63 focused tests passed. Real 390px King the Land E1/E2 playback, player Smartlink fallback, Invite Copy sponsor, two download sponsor steps, ad-free fresh final document, native MKV download start with correct filename, Telegram episode link and return to player passed with no page errors.
- [ ] Provider delivery: actual Popunder (`abscloud.org`) and download banner/Social Bar (`bauval.org`) scripts answer HTTP 200 with zero bytes in this environment. Smartlink sponsor tabs open successfully; primary Popunder/banner creatives and any CPM increase cannot be verified until Adsterra delivers nonempty placements. No sample ad response was used.

## Player controls redesign v2 (2026-11-28)
- [x] Bare white line icons straight on the video (no tiles, glow or shadow), even dim + edge scrim, moderate portrait/landscape sizes.
- [x] Round compact Add/Share/Download/Library under the player; embedded-server bar, unlock and menu close use the same icons.
- [x] Tap animation kept when a button changes state (speed/play); real Reincarnated as a Sword E1 tested portrait + landscape (speed, settings, lock/unlock, pause).

## Crisp player controls (2026-11-25)
- [x] Replace displaced three-layer control glyphs with one crisp icon; retain existing positions and button depth.
- [ ] Verify Fit/Crop, settings, playback, seeking and lock with real video on phone-size screens; inspect close-up screenshots and build signal.

## Separate crypto pricing and popunder review (2026-11-25)
- [x] Keep bKash, Nagad and Binance side by side in admin and buyer method grids, with Redeem/Contact separate; disabled/unconfigured methods remain unavailable.
- [x] Remove Taka-to-USDT conversion; add independent per-crypto-method plans, separate pending/admin request views, currency/device snapshots and SMS isolation. Historical records/settings were not changed.
- [x] Diagnose real popunder delivery: provider returns 200 with zero bytes; mounted real tag opens no sponsor, no Direct Link configured. CPM is provider-controlled; ad behavior unchanged pending clarification.
- [x] Focused tests and 390px real bKash→Nagad form switch, admin PIN/method/currency/request views, and Naruto E383 playback verified with screenshots and no page errors.
- [ ] Full Binance payment submission/readback — owner has not configured an actual address/QR or independent USDT plans; no fake payment submitted.
- [x] Owner clarified popunder-first preference: removed scheduled third-turn Direct Link; healthy popunder always wins, blocked/absent/capped fallback retained.
- [x] 12 ad regression tests pass (healthy tag wins all six turns, blocked/capped fallback, retry and unchanged pacing). Real 390px Naruto E383 playback advances without page errors; saved provider tag mounts, but opens zero sponsor tabs.
- [ ] Real popunder opening — requires working provider delivery or owner's actual Direct Link; current provider returns an empty script.

## Payment and player corrections (2026-11-25)
- [x] Sync saved benefits across free/premium Profile, Premium purchase and Premium Required screens; live hook regression test passes.
- [x] Separate admin logos, keep payment logo/QR pixels white in all themes, polish crypto address/network display; real admin PIN + 360/390px light/dark checks pass.
- [x] Restore original player control placement while retaining stronger 3D icons and animations; real Naruto Shippuden E383 plays, Fit→Crop, Settings close and Lock verified.
- [x] Run 30 focused tests; free Profile bKash QR/plan and Nagad purchase path verified, no page errors or horizontal overflow.
- [ ] Verify the signed-in paid Premium Profile branch — requires a premium-account sign-in; branch code inspected, no account fabricated.
- [ ] Verify Binance payment with the owner's actual address/QR — both are unset and method disabled; admin fields and BEP20/TRC20/TON preservation tested.
- [ ] Verify real sponsor opening — saved abscloud.org popunder returns HTTP 200 with zero bytes; no Direct Link configured. Waiting for provider delivery or owner's actual Adsterra Direct Link; ad settings unchanged.

## Re-done after the code was rolled back (2026-11-23)
- [x] Adsterra-only ads and "Adsterra Ads" name back; domain checker back.
- [x] Fast move: the page itself decides at the very start (before the big app file loads) and sends old-address visitors to the live domain with their login (phone test: old episode link → same episode on new domain, login data and device kept).
- [x] Never sends visitors to a live domain that does not answer (phone test: new domain down → stays on old address, page works); the server re-checks at once.
- [x] Fixed the saved check that still said "rsanime03.online is live" while it was offline (re-checked: old address is live now).
- [x] Telegram helper no longer holds up the page; search tags point to the address that is online now (live pages fix them at runtime).
- [ ] Owner: connect rsanime03.online again WITHOUT making it Primary, then Publish.

## Only Adsterra + live domain checker + keep logins on the new domain (2026-11-22)
- [x] Mondiad removed everywhere; admin section named "Adsterra Ads" again (old Adsterra boxes back, later player-ad fixes kept).
- [x] Domain checker: the email server checks every owner domain (Firebase authorized domains + Lovable redirect) and saves the live one in `settings/siteDomain` (only the server may write it — live rule tested).
- [x] Site: every link (share, Telegram, invite, install) uses the live domain.
- [x] Old address moves visitors to the live domain WITH their login, guest coins and settings (phone test: signed in on old address → moved to new domain → same account on Profile, same device; crafted links ignored).
- [x] Servers accept the live domain automatically (email/login, file names, Telegram post, share bot, backdrop, video…).
- [x] Admin "Domain Checker" screen built (not opened in a test: admin PIN needed).
- [x] Deployed: Cloudflare workers (all secrets kept) + backend functions.
- [ ] Second function server (Live TV / APK download copies) is blocked by its own usage limit — not updated.
- [ ] Password sign-in on the real new domain: waits until rsanime03.online is serving the site.
- [ ] Owner: in Lovable domain settings, "Unset as primary" so the old address runs the site's own move (the server redirect cannot carry logins), then Publish.

## Mondiad ad network + "Ads Network" admin section (2026-11-19) — REPLACED 2026-11-22: owner wants Adsterra only, Mondiad removed
- [x] Mondiad domain verification code in the site head.
- [ ] Owner: Publish, then tap Verify on Mondiad (Insert Code).
- [x] Admin "Adsterra Ads" renamed to "Ads Network" with an Adsterra box and a Mondiad box.
- [x] Mondiad box: Video Player (Popunder, In-Page Push) and Download Page (Banner, Native, In-Page Push); empty boxes do nothing.
- [x] Player pop-unders take turns Adsterra ↔ Mondiad; a silent/blocked one hands over to the other (Direct Link last).
- [x] Download page shows Mondiad Banner / Native / In-Page Push next to the Adsterra ones.
- [x] Phone-size test: Mondiad tab opened then Adsterra; silent Mondiad rested and handed back; download page asked Mondiad for all three zones; admin boxes check and save codes.
- [x] Mondiad box accepts the real code format `<script async src="https://ds.mrmnd.com/<zone-id>.js"></script>` (also curly quotes / no https / bare link); saved as clean code.
- [x] Owner's real Popunder code saved through the admin box (phone test: "Correct Mondiad code" → "Mondiad ads saved"); player test: ds.mrmnd.com script loaded (200) on a tap and Mondiad opened a sponsor tab.
- [ ] Owner: Publish so the live site gets the fixed Mondiad box.

## Email without links + reset only for real accounts + redeem/lucky spin (2026-11-18)
- [x] Email: no button, no link, no site/worker address, no "powered by"; only RS ANIME03 name, code, expiry, safety note; code in the subject. Worker v8 live on Cloudflare (all 11 secrets kept). Gmail decides itself whether to show "Copy code".
- [x] Email: only Alwaysdata's names in the mail conversation (no own domain).
- [x] Forgot password: email not in the database ⇒ no code, "ID not found. Please sign up first." (phone test).
- [x] Redeem: bKash opens the bKash plans, Redeem Code opens the code box (phone test).
- [x] Lucky Spin: admin tab (on/off, coins per spin, spins per N days, prizes with chance), golden Profile + Premium page button with timer, 3D wheel with logo (phone test: 3 spins, 60→0 coins, 2 days Premium won, locked 6d 23h). Left OFF for owner to switch on.
- [ ] Admin Lucky Spin screen not opened in the test (admin PIN not available to me).
- [ ] Backup copy of the email sender on Lovable Cloud not updated: Cloud is paused (Cloudflare copy is the live one).
- [ ] Owner: check Gmail for the reset code mail sent in the test (Inbox / Copy code).
- [x] Python email server: owner skipped the question — not built (Cloudflare sender stays).
- [x] Whole-database Base64: owner skipped the question — not done (Base64 is not protection and could break the site).

## Email lands in Spam + code screen lost after leaving for Gmail (2026-11-17)
- [x] Email: outside image host (i.ibb.co) and hidden filler text removed; real EHLO name; button now opens the site's own /verify-email page instead of the workers.dev address. Worker v7 live on Cloudflare (all secrets kept), deep check OK.
- [x] Code screen (sign-up, forgot password, profile reset) reopens after the browser closed the page, with timer and "Welcome back" note; phone test passed for forgot password and profile reset.
- [x] ✕ on every code screen: closes and returns to the previous place; it does not reopen afterwards (phone test).
- [ ] Owner: publish, then check whether the new email lands in Inbox. Full Inbox guarantee needs an own domain for the sender (the shared alwaysdata.net address has low reputation).

## Audio vanishes after 3–5 s on the owner's phone + email deploy via admin (2026-11-16)
- [x] Reproduced with the phone's 2 MB audio buffer: Study Group (Dolby DDP2.0) stopped after ~3 s with "SourceBuffer is full", then silent.
- [x] Full buffer now waits instead of failing; decoded Dolby audio packed ~3x smaller (lossless, checked with FFmpeg).
- [x] Phone-size tests at 2 MB and 1 MB buffers, normal and 4x slower CPU: Hindi → Korean → Hindi → jump to 10:00, sound never stopped, no message (200 s run at 1 MB).
- [x] Admin → Cloudflare Manager: email-service redeployed, SMTP_HOST/PORT/USER/FROM + ALLOWED_ORIGINS added (all others kept); deep check OK, real reset code sent, wrong code refused.
- [ ] Owner's real phone check after publishing.

## Audio track drops + "couldn't play here" on phones (2026-11-16)
- [x] Reproduced: a short internet drop (25 s) stopped the Hindi track, showed "This audio track couldn't play here", then the video died with "Link expired".
- [x] Reads now keep retrying through a dropped connection (up to 2 min); native player waits for the internet and resumes the same second.
- [x] Phone-size test: 25 s and 70 s internet cuts — Hindi kept playing / resumed by itself, no message; Hindi ↔ Korean switching works.
- [ ] Real phone check by the owner after publishing.

## Email redesign + copy (2026-11-16)
- [x] New 3D blue/gold email design live (v6); browser-opening Copy button removed, code is press-and-hold to copy.

## Email service on Alwaysdata SMTP, spam text removed (2026-11-16)
- [x] Email Worker v5 sends over Alwaysdata SMTP (465 TLS); deployed to Cloudflare, SMTP_PASS secret set, old Gmail keys removed; live login check OK.
- [x] New pink/violet email design (code box, expiry line, security note, footer).
- [x] Resend wait 60 s; all "check Spam" warnings removed from site; admin Email Service shows mail-server health.
- [x] Phone-size Forgot password test: server sent the code (1 sent today).
- [ ] Owner to confirm the email lands in Gmail Inbox (no inbox access here).

## Old ads back, native-first video, Naruto, Shield Hero, login (approved 2026-11-14)
- [x] Remove the new automatic ad system (random timer, fast-close warnings, 5-min video lock); old click-paced player ads restored — phone test: sponsor tab opened from a tap on the video.
- [x] Videos that play natively stay native; only an exact black-picture file uses our decoder (no more whole-codec memory); such files try the phone's own decoder through Media Source first.
- [x] Naruto Shippuden ep 383 (H.264) plays on phone size (file's stored host is dead; video servers serve it).
- [x] Owner's new Shield Hero S01E17 link (HEVC 10-bit) plays with picture in the real player (link swapped only inside the test).
- [x] Google sign-in opens Google's account screen (OAuth client restored); clear messages for blocked pop-ups / unapproved web address.
- [x] Email/username sign-in tested with a temporary account (wrong password refused, right one signed in); test account removed.
- [ ] Shield Hero ep 17 in the site still has the old link — owner must save the new link in admin.
- [ ] Software HEVC picture on phones without an HEVC decoder can still lag (phone power); real phone check needed.
- [ ] Download sheet shows N/A for every episode/quality — not looked at yet.

## Real H.265 links + automatic ads (approved 2026-11-13)
- [x] Test the owner's two real links (Frontier Lord .mp4, FlyTon S08E12 .mkv — both H.265 10-bit) in the real player: picture, seek.
- [x] Remove the 5-second ad back-lock completely.
- [x] Ad closed in under 5 s → warning x/6; 6th → all videos locked 5 min, saved per guest/account ID.
- [x] Automatic ads site-wide at random 2–10 min gaps (never over 10), keep coming for hours; no manual ad call.

## H265 picture, synced audio start, download server URL, subtitles (approved 2026-11-13)
- [x] H265 (HEVC) episodes: picture must show (no black screen) — hardware decoder first, built-in software decoder when the phone has none.
- [x] Audio and picture start together: hold the picture while the chosen language loads, then start both at once; shorten the wait.
- [x] Download manager follows the selected video server's CURRENT address (server URL changes must reach downloads automatically).
- [x] Subtitles: SRT, ASS/SSA, WebVTT and other in-file formats shown cleanly (styling tags removed, line breaks kept).
- [x] Check every audio format path (AAC, Opus, Vorbis, MP3, FLAC, AC3, E-AC3, DTS, TrueHD, PCM) with real test files.

## Google login broken (2026-11-10)
- [x] Reproduced on phone size: Google shows "Error 401: deleted_client" — the Google sign-in key of Firebase project animeverse-d7b79 was deleted in Google Cloud. Site code is fine.
- [x] Email/password login re-tested with CEO account (works); test device removed afterwards.
- [ ] Restore or recreate the Google sign-in key in Google Cloud / Firebase Console: needs the owner (no API access; stored service key belongs to a different project "rs-anime").
- [ ] Full sign-up test: code is sent, but finishing needs a real inbox to read the 6-digit code.

## Email security + profile redesign (2026-11-08)
- [x] Email Worker v4 (5-min code, 10-min link, 5-min resend wait, 3/email/day, IP limits, signed single-use tickets) deployed; secrets kept.
- [x] New sign-up/forgot-password code screens; phone test: wrong code rejected, correct code created account.
- [x] Edit Profile (3D live card, bio, mood, genres, accent) saved and shown on profile; Password & security: wrong current password rejected, change worked, email-code reset worked.
- [x] Used code clears the resend wait (test added); name letter shows in profile circle; temporary test account deleted.
- [ ] Real Gmail sending: blocked until the 4 Gmail secrets are added on the Worker.
- [ ] Passwords still readable in the public database: blocked until database rules can be locked (no rule-deploy access).

## Global chat fixes (2026-11-07)
- [x] CEO "Ban permanent + delete all" deletes the member's messages (no index query); phone test removed 2 test messages.
- [x] Message menu opens only on long-press; single tap verified to do nothing.
- [x] Polished chat header (logo ring, live dot, members, slow-mode chip).

## Store, ads, login settings (approved 2026-11-06)
- [x] Daily Task Manager → Pricing: coin store switch; closed store hides coin plans and purchase re-checks the switch.
- [x] Site refreshes when Premium turns on mid-visit (verified with a temporary user), toast "ads are now off".
- [x] Global Chat blocks sponsor tabs (outside link opened 1 tab on Home, 0 in Chat).
- [x] Admin → Settings → Login settings: guest switch + allowed email domains (gmail.com default); login page and email Worker follow it.
- [x] Telegram popup repeat timer (seconds/minutes/hours/days) at end of Settings; 4-day-old close re-opens with 3-day repeat, 1-day doesn't.
- [x] Adsterra section reviewed: stats load; zero-impression warning now names each slot's site.
- [x] Admin tested with PIN on phone size; test settings, test users and today's test admin-login logs removed.
- [x] Gmail API email Worker (6-digit code + Verify/Reset button) built, tested locally end-to-end and deployed to Cloudflare.
- [ ] Real Gmail delivery: blocked until the owner adds GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN, GMAIL_SENDER_EMAIL on the email-service Worker.
- [ ] Firebase database rules are public (anyone can write) — email limits/tickets can be tampered with until rules are locked down.

## Approved community chat, episode search and download checks (2026-11-06)
- [x] Add Chat between Movies and Profile; phone menu navigation verified. Message/profile/attachment controls are implemented but disabled pending trusted access.
- [ ] Activate public messages and participant-only conversations: blocked by unavailable Firebase rule-deployment credentials and app email accounts lacking Firebase Auth identity; CHAT_SECURITY_READY remains false.
- [x] Search inside All episodes; real episode 12 found and played (readyState 4, time advancing); empty/clear flows verified on phone.
- [x] Add custom download server URL and real HTTP/HTTPS download-function checks; real HTTP file returns bytes through video-download/video-proxy, file-rename returns 400. Custom server save is not exercised against production settings.
- [x] Run 14 focused tests and live phone checks; screenshots captured. Chat send/read/profile flows remain blocked, not claimed complete.

## Bell, popups, live visitors (2026-10-25)
- [x] Bottom bar is "Go back watch page"; per-episode Telegram buttons + one "All N episodes" button.
- [x] Notification bell beside profile: live New Release notices (deleted/expired releases vanish) + admin messages.
- [x] Admin (New Releases section): normal or one-time popup with title, details, small 3:1 image, expiry; expired rows auto-deleted. Popup verified once-per-device on phone size.
- [x] Admin Users + Dashboard: separate Real/Guest total, online, offline from live `presence` rows (no personal data).
- [ ] Admin panel screens not visually checked in this run (PIN login).

## Approved download and navigation corrections (2026-10-24)
- [x] Add an initial timed wait to every ad step, auto-advance after a completed sponsor visit, and restart on early return; real Naruto flow verified (headless early-return check explicitly dispatched the blur signal).
- [x] Center the ad container between the timer and Continue; real countdown and no-scroll layout verified.
- [x] Limit the unsupported-browser screen to Chrome and Close, with browser/version/IP details; Firefox gate screenshot verified.
- [x] Make Telegram endpoint selections inclusive ranges and add independent episode buttons; 1–12 payload and one-episode payload tests pass, real final-page buttons verified.
- [x] Restore the exact previous page without a Home flash; Naruto player → /series and /download → original watch URL verified without page errors.
- [ ] Verify actual paid ad image centering — provider delivered no creative during live checks.
- [ ] Verify Telegram bot sends all requested files — requires active bot delivery outside the browser; payload and UI verified only.

## Stability and guest privacy (approved 2026-10-23)
- [x] Fix download warning loading flash, unavailable-service guidance, exact ad step count and no-ad fallback.
- [x] Fix repeat card clicks, stale resume episode links and stale application data.
- [x] Keep guest personal data local; retain only minimal guest registry/count in Firebase.
- [x] Add safe legacy guest cleanup in batches of 50 with fresh explicit-marker checks; production deletion intentionally not executed.
- [x] Run 106 regression tests and real Naruto mobile download checks: 2 configured steps, real sizes and named MKV download. Paid advertiser fill and premium-account checks remain externally unverified.

## Download corrections (2026-10-23)
- [x] Restore original selection with free episodes initially unselected; keep premium direct dispatch with filename relay.
- [x] Remove free quality locks and recover stored resolutions; final Telegram action respects its existing enabled setting (currently off).
- [x] Compact no-scroll ad steps and sponsor-return reset; final document contains zero ad frames. Provider scripts still return empty responses.
- [x] Verify real Naruto final sizes and named download; 96 tests pass. Premium live verification blocked by test-account access state; production Worker URL awaits owner.

## Download-only advertising flow (2026-10-22)
- [x] Add configurable episode limit, timed ad stages and download-only placement settings.
- [x] Build mobile download stages and an ad-free final quality/size list with independent blocker checks.
- [x] Register filename relay in both libraries and router; verify hosted default and save placement settings through admin.
- [x] Run rule tests and real mobile flow, download-start and screenshot checks (Naruto E1/E2: 212.3/212.9 MB, named MKV download started; intentionally cancelled rather than transfer entire file).
- [ ] Switch file-rename Router row to production Cloudflare — waits for owner's separate Worker deployment URL.
- [ ] Verify all paid ad creatives and full-file/resume download on production — advertiser delivery intermittent here; production Worker not deployed by owner yet. Range pass-through tested locally; final page has zero ad frames.

- [ ] Align profile photo, name, email, and Premium badge into one polished mobile identity row.
- [ ] Place Edit Profile and Profile Studio side by side with equal sizing.
- [ ] Render uploaded profile backdrops in a stable 16:9 area without gaps or vertical drift.
- [ ] Correct Settings and Logout spacing and alignment.
- [ ] Live-test the updated profile on mobile and desktop and capture screenshots.
- [ ] Replace oversized Telegram start payloads with a compact, bot-resolvable request handoff.
- [ ] Handle Telegram `/start` download payloads in the active bot and verify reply flow.
- [ ] Remove the visible Telegram URL preview; keep only the Telegram action button.
- [ ] Diagnose and repair RS server URL/proxy playback without changing HLS behavior.
- [ ] Implement the actionable Google Search Console fixes from the uploaded audit.
- [ ] Run focused tests, build verification, and end-to-end browser checks.
- [x] Redesign Profile with premium fonts/themes and 20 coin-purchasable animated frames.
- [x] Connect Admin Profile Shop frames/backgrounds to the Profile Studio purchase and equip flow.
- [x] Add gallery uploads through ImgBB with editable previews and reliable save states.
- [x] Replace generated frame shapes with uploaded transparent frame artwork and correct avatar placement.
- [x] Fix profile back-button/banner placement and verify admin/profile views on mobile and desktop.
- [x] Align uploaded profile frames precisely with avatar portraits at every size.
- [x] Verify backdrop coverage, remove the top gap, and make profile themes visibly affect all surfaces.
- [x] Fix name-style premium badge overflow and mobile watchlist/history page overflow.
- [x] Validate the complete Profile page on mobile and desktop with the premium test account.

## Admin UI + performance (2026-09-21)
- [x] Premium Users manager UI rebuilt (aligned stat cards, segmented tabs, compact action rows).
- [x] Telegram Download config UI rebuilt (dark admin palette, consistent fields/labels/buttons).
- [x] Admin panel lag reduced: 16 heavy admin sections now code-split with lazy loading.
- [x] Live verified with Admin PIN, screenshots captured, build OK / typecheck clean / 15 tests pass.

- [x] Download Manager: admin page, Telegram/Website toggles, HTTP proxy vs HTTPS direct mode, daily/7d/30d stats, player gating (live verified)

## Android app — removed (2026-10-01)
- [x] All Android/native app code, files and packages deleted; website only.

## Website — Premium Episode Lock + Telegram quality (verification in progress)
- [x] Fix root cause: episode/part `lockUntil` was stripped on save/load, so timed locks never reached the user panel.
- [x] Carry the lock map on lightweight home cards so New Release taps can't bypass it.
- [x] Block free users and guests on every playback path until the lock window expires; auto-unlock after.
- [x] Golden "Episode N • Premium Only" badge + glow on locked New Release cards, removed automatically on unlock.
- [x] Telegram post quality now lists only the newly added episode's qualities, ordered 480p → 720p → 1080p → 4K.
- [x] Resolve TS2686 by moving the JSX-free mobile hook from `.tsx` to `.ts`.
- [x] Re-verify the first locked New Episode Release card visually and test guest/free direct entry paths.
- [ ] Verify in-player Next, episode-list, and season-switch lock walls against a real playable title.
- [x] Correct New Release premium state so only the actually locked episode/title gets a Golden card.
- [x] Make current content lock state authoritative so stale release snapshots cannot show false Premium cards.
- [ ] Verify the Golden card on the hosted Lovable Preview (blocked here by Lovable editor sign-in; mobile local Preview verified).
- [x] Fix grouped New Release cards so any newly locked episode (not the oldest episode) activates the Golden card.
- [ ] Verify the grouped Golden card on both the hosted Preview and published domain after publishing the current build.

## Direct Link (replaces Abyss)
- [x] Remove Abyss fully (server code, router row, both managers, player, empty DB fields).
- [x] Direct Link field in Series/Movie editors; "Direct Server" in player when both links exist.
- [ ] Movie editor screenshot + real in-player playback proof on a real phone/Chrome (sandbox browser can't decode H.264).

## Master fix (2026-10-01)
- [x] Abyss episode switch never shows the previous episode; in-player "Episode loading…" loader; 2h link cache.
- [x] Episode strip stays on the selected episode.
- [x] Telegram downloader shows only real qualities/episodes.
- [x] Editor Telegram/Direct Link switch redesigned.
- [x] Home cards update episode count live.
- [x] Profile app download buttons removed; junk files removed.

## Player tracks + slider polish (2026-10-07)
- [x] Episode slider: edge episodes stay in place, middle ones glide to centre, selected chip no longer clipped.
- [x] Search cards: RS badge sized to its text.
- [x] CC panel opens under the CC button; separate Audio button before Next.
- [x] Track detection sniffs real file type (".mp4" MKVs, ".mkv" MP4s); MP4 track list.
- [x] Subtitles with original audio load without restarting playback (works with E-AC3 files too); dialogue tracks listed before signs.
- [x] Live-tested Naruto Shippuden, Tokyo Ghoul, Days with My Stepsister, Akame ga Kill, First Dragon; screenshots in test-shots/v4.

## Audio/lang + admin fixes (2026-10-08)
- [x] Faster language switch (header pre-read, shorter buffer wait).
- [x] Player language sheet lists both editor languages and in-file languages.
- [x] Series/Movie domain replacer no longer clears itself.
- [x] Telegram post: "Multi Audio" shortcut button.
- [ ] Tomb Raider King Ep 11: file server refuses to send the file (re-upload needed); routed video-proxy project unreachable — user to check.

## Profile video + frame instant load (2026-10-10)
- [x] Root cause: site-wide "stop playback" sweeps emptied the profile video; fixed + self-healing watchdog.
- [x] Stored videos download over HTTPS (not the realtime socket), decoded natively; frames no longer wait 5s.
- [x] First paint shows saved frame + video's own first frame (no default image); admin uploads auto-make a poster.
- [x] Service worker no longer wipes the video cache on updates.
- [x] Live-tested with the real account: reopen, in-app return, browser restart, 30s loop, slowed CPU.

## Subtitles, category animation, combo episodes (2026-10-11)
- [x] Real subtitle names (language + Signs) from a one-time shared scan; Indic-friendly caption fonts; CC panel fits on phones.
- [x] Moving emoji + letter animation on top pills, every lower rail title and New Episode Release.
- [x] Combo episodes: New Release taps, share links/cards (`?ep=42`), share title and both Telegram bots count every episode.

## Smooth pages + view + Hindi default (2026-10-13)
- [x] Bottom-menu page change slides smoothly (no jump/flash), far pages don't load the middle ones.
- [x] Profile opens with the same motion as the other four pages; other routes fade in smoothly.
- [x] View count: one view per device per series per 24h after ~20s of watching.
- [x] Hindi is the default language whenever a title has Hindi (editor or in-file).
- [x] Episode-list language button also lists the in-file Hindi track.
- [x] Phone-size live checks + screenshots, tests.

## Uploaded standalone HTML player (2026-10-18)
- [x] Match centered play/pause, ten-second side skips, fit/fill, lock, audio/CC/speed panels and official app logos; preserve template variables.
- [x] Verify panel opening/closing, speed, text size, lock, responsive containment and logo rendering in a browser.
- [ ] Verify actual playback, audio switching, skips and external-app launch — source video host refuses sandbox connections; Android app launch requires a real Android device.

## Season editor + ads (2026-10-21)
- [x] Seasons header: one 4-button tool row; compact collapsible full-series premium lock.
- [x] Merge renumbers as one list (no double counters); range split keeps order across per-season numbering.
- [x] Ads: popunder favoured 2:1 over smartlink; analytics no longer flags popunder/smartlink "0 clicks".
- [x] Supplied Social Bar + 160×300 banner stored only in Download controller; non-download ad settings unchanged. Native Banner not supplied.

## Download page polish (2026-10-23)
- [x] Free users: Download opens the episode selector directly; rows show "All Quality Free Download". Premium keeps Telegram/Website choice.
- [x] Ad steps: timer ring + clear 5-second instructions; Continue visible without scrolling.
- [x] Final page: green quality buttons (quality, size, type), no big episode title; first tap on each button opens a sponsor, next tap downloads.
- [x] Telegram button with official logo fixed in a bottom bar.

## Download flow glitch fix + Get Link screen (2026-10-23)
- [x] Removed the 1.5s no-focus auto-advance that flipped pages 4-5 times by itself; steps now advance only on a real sponsor return.
- [x] Last step no longer reloads straight to links: a "Your links are ready!" screen with a Get Link button appears first; Get Link redirects to the final download page.
- [x] Last-step button reads "Get Link"; early sponsor return still restarts the step timer without penalty.
- [x] Live mobile test on real Naruto: Step 1 Continue → sponsor → Step 2 Get Link → sponsor → ready screen → Get Link → final links (1080P FHD, real sizes, Telegram bar). 11 download tests + build pass.

## Chrome gate, per-count ad steps, popup, no-spinner back (2026-10-25)
- [x] Chrome-only now instant and catches Chrome-lookalike browsers (Booyah etc.); admin panel open in any browser (Telegram mini app).
- [x] Ad steps per selected-episode count + optional "All episodes" box; selector shows ad step count; no daily limit.
- [x] Download page ad codes moved to Ad Manager; Download Manager keeps only download rules.
- [x] After each countdown an instruction popup appears; only its cross closes it.
- [x] Back from download/player shows no loading spinner; download page Back returns to the previous page directly.

## Separate Continue timer, Notifications menu, player Back (2026-10-26)
- [x] Continue button timer is its own admin field (default 10s), separate from step timers; tested 7s vs 10s step, early return restarts, full wait advances.
- [x] Admin menu has its own "Notifications" page with Normal/Popup messages; test popup reached a visitor and was deleted.
- [x] Player Back no longer leaves a blank screen before Home (slowed-phone test: player → Home with no gap).

## Stuck Continue step, popup image shape, smoothness, DM redesign, real counter (2026-10-26)
- [x] Sponsor visit judged by real clock time and survives reloads; normal, early, reload, 30s-wait and tab-switch runs all reach "Your links are ready!".
- [x] Popup/bell image: upload first, then pick 3:1, 16:9, 1:1 or 9:16; box follows the chosen shape.
- [x] Tab switching / player close smoother: no whole-page restyle on navigation, hidden tabs paused, cards skip re-render (about 2x fewer dropped frames on a slowed phone).
- [x] Download Manager redesigned into clean grouped cards.
- [x] Dashboard real-user counter loads (no more permanent zero).

## PC / TV / "Desktop site" layout fix (2026-10-28)
- [x] Phone "Desktop site" view (980px) now gets the PC layout: 5-column grids instead of 3 huge cards, header tabs on top.
- [x] Player on short landscape / portrait wide screens: video no longer fills the screen; title shows below and page scrolls to episodes and picks.
- [x] Player video keeps true 16:9 on laptop, PC and TV (was cropped / squashed on TV).

## Ad back-lock, offline download server, Dolby audio (2026-11-12)
- [x] Player ad call → 5 s "Sponsor loading" hold: taps and Back blocked, Back works after 5 s (phone test: Back stayed on episode during lock, worked after).
- [x] Offline selected download server skipped automatically; each file falls back to its own server with real size and clear reasons (phone test with offline server: 720p 543 MB / 1080p 2071 MB ready).
- [x] E-AC3/AC3/DTS/TrueHD audio decoded in-app (WASM) and played beside native video; real Chinese E-AC3 track measured audible, ~50–80 ms sync, follows seeks.
- [ ] Full player test on a real phone: every Dolby file on the site is HEVC video, which the test browser cannot show — needs the owner's Android phone.
- [ ] Data: The Remarried Empress Ep 4 "Default" link points to a Love Me Love My Voice file (owner must fix the link in admin).

## Database security, step by step (2026-11-19)
- [x] Step 1: owner-only rules switch inside the email server (old rules backed up, one-step rollback).
- [x] Step 1: whole-database download from the address closed; email codes and private area locked. Site, guest browsing and video tested on phone.
- [x] Step 2a: sign-in, sign-up, Google password, forgot/reset and change password checked only by the email server; scrambled copies in a locked place; admin + support chat no longer show passwords. Phone-tested sign-in (wrong/right/username) and change password.
- [x] Step 2b: all 1018 remaining passwords scrambled into the locked area, plain ones deleted (0 left), plain fields can no longer be written or used.
- [x] Step 2c: `/users.json` and `/appUsers.json` (also shallow/query) now say Permission denied; single records still work for the site. Username sign-in checked by the email server (phone test: wrong → "Wrong password!", right → signed in, no list download). Admin user lists open with a secure session after PIN/Google (phone test with a test session: 1984 users listed; without session → asked for PIN again).
- [ ] Owner: Publish — until then the live site's username sign-in and admin user lists stay on the old build and cannot read the locked lists.
- [ ] Owner: one real admin PIN login after Publish (the PIN itself was not available to me).
- [ ] Step 3: every signed-in user gets a silent secure login; users may only change their own data.
- [ ] Step 4: admin-only writes for catalogue/settings; Cloudflare key, bKash payments, redeem codes hidden from visitors.
- [ ] Step 5: servers/bot that write the database get the key; coin/premium changes on the server.

## Player ads: Popunder + Smartlink (2026-11-21)
- [x] First ad turn in the player no longer wasted: the popunder script loads just before it (phone test: first turn after the 20 s wait opened an ad).
- [x] Smartlink takes over when the popunder opens nothing (phone test: 4 turns, 4 ads opened, no site errors).
- [ ] Popunder itself can't be opened from the test computer (Adsterra refuses it, 403); Adsterra stats show it does work for real visitors.
- [ ] Owner: choose old Smartlink (earning) or the new rsanime03 Smartlink (0 views so far) for the player.
- [ ] Paused by owner (ads first): Cloudflare manager key lock (rules written, not applied live yet).


## Video player redesign (3D controls)
- [x] 3D-style buttons + flip-in animation, new layout (title top, Fit moved to bottom bar, ±10 s buttons)
- [x] Menus (servers, quality, audio, CC, settings) open as a scrollable right-side drawer; sideways phone fits the screen
- [x] Lock closes every open menu
- [x] Free-user watermark (logo + RS ANIME03), hidden for premium
- [x] Backdrop image instead of black screen until the video plays
- [ ] Real phone volume/brightness — not possible from a website (browser limit)

## Payment gateway + watermark controls
- [x] Admin "Player Watermark": on/off, gallery logo, size, visibility, brightness, text, live preview
- [x] Premium page redesign (3D), benefits list, price list, bKash/Nagad/Binance + Others/Admin Contact
- [x] Admin "Payment Gateway": methods (logo + QR upload, add/remove/reorder), price list, benefits, contact
- [x] Default logos stored in Firebase
- [ ] Nagad / Binance numbers + Telegram/WhatsApp contact — waiting for owner to enter them in admin

## APK version names and update UI (2026-12-05)
- [x] Accept dotted current/release versions without truncating; retain explicit Android build codes in the APK contract. Publishing keeps the baseline instead of suppressing its own update.
- [x] Redesign APK admin controls and user app/update page with consistent mobile dark styling, focused tabs and shared buttons.
- [x] Real PIN login → save 1.7.3, 1.4, 1.123.456.789 → reload/readback passed; app-page save → user version readback passed. All five screenshots load, no page errors or overflow at 360/390/1280px; original live settings restored and read back. Focused version/update/mode tests passed.
- [ ] Actual APK download and installed-app update dialog: owner has not configured an APK URL; no fake release published.
