# Study Farm · مزرعة المذاكرة

A cozy pixel-art farming game where **real study time grows your island**.
Graduation project.
- **Stage 1:** login, focus timer, coins, buy a seed, plant, water and watch it grow.
- **Stage 2:** typed-in study hours, daily reward and streak, study planner, revision reminders and a progress page.
- **Stage 3:** the village across the bridge: plant shop, school, villagers with study tips, and four kinds of seeds.
- **Stage 4:** works well on phones, can be added to the home screen, Google-ready (sitemap, link previews), privacy page and "Delete my data".
- **Finishing pass:** a first-time **How to play** guide, website security rules (`vercel.json`), and a full playthrough test.

**The game is complete.** To put it online, follow this checklist:

1. ☐ Make free accounts: **GitHub**, **Supabase**, **Vercel** (Vercel: "Continue with GitHub").
2. ☐ Supabase: run `supabase/schema.sql` and fill in `js/config.js` (section 3).
3. ☐ Upload the folder to GitHub and import it in Vercel (section 4).
4. ☐ Set Supabase **Site URL** to your Vercel address.
5. ☑ The site is live at **https://study-farm-six.vercel.app/** and that address is set in `index.html`, `privacy.html`, `robots.txt`, `sitemap.xml`.
6. ☐ Test online: create an account, study 1 minute (`?dev`), buy and plant a seed, log out and in again, then **Delete my data** on a test account.
7. ☐ Optional: add the site to **Google Search Console** and submit `sitemap.xml`.

---

## 1. Run it on your computer (no installs)

1. Open PowerShell in this folder and run:
   ```powershell
   powershell -ExecutionPolicy Bypass -File serve.ps1
   ```
2. Open **http://localhost:5173/?dev** in your browser.
   (`?dev` adds a **1-minute** session button for quick testing. Without it you get 25 / 45 / 60.)
3. Press **Ctrl+C** in PowerShell to stop.

With `js/config.js` empty, the game runs in **demo mode** and saves only in this browser.

## 2. How to test Stage 1

| # | Do this | You should see |
|---|---------|----------------|
| 1 | Pick **Boy** or **Girl**, press **Play demo** | Island appears with **How to play** (first time only; the **?** button shows it again). Press **Let's go!** and the daily reward opens. Top bar shows 20 coins, 0 seeds, 0m |
| 2 | Press **Seeds** → **Walk to the shop**, then **Sage** → buy (since Stage 3 the shop is in the village) | Coins 20 → 10, seeds 0 → 1 |
| 3 | Close the shop, tap a brown soil square | A seed mound appears with a blue water drop |
| 4 | Tap the same seed again | "Watered!", the drop disappears |
| 5 | Press **Focus** → **1 min** → type a subject → **Start focus** | Countdown starts. The Focus button shows the time left, even if you close the panel |
| 6 | Wait 1 minute | "+1 coins". Coins go up and "Studied today" shows 1m |
| 7 | Keep studying (10 min → sprout, 25 → young, 50 → ready) | The plant changes stage and blinks |
| 8 | Tap a ready plant | "You picked Sage! It is in your bag." Sell it at the plant shop for 25 coins |
| 9 | Press **عربي** | Everything switches to Arabic, right-to-left |
| 10 | Walk with **WASD / arrow keys** or tap the ground | The character walks and can't enter the sea or the house |
| 11 | Reload the page | Your coins, seeds and plants are still there |

The world is tinted by your **local time**: morning, afternoon, sunset or night (window lights come on at night).

**Testing switches** (add to the address bar, demo mode only):

| Switch | What it does |
|--------|--------------|
| `?dev` | adds a 1-minute session |
| `&save=test` | uses a separate save, so your real farm is untouched |
| `&day=2026-12-20` | pretends it is another day (to show streaks and reminders) |
| `&time=night` | forces `morning`, `afternoon`, `sunset` or `night` |
| `?theme=cozy` | the old muted colors. `meadow` (the default), `tropical` and `bright` also work |

With `?dev`, the browser console (F12) also has `studyFarmDev.npc('reem')`, `studyFarmDev.door('school')` and `studyFarmDev.plot(0)`: the same as tapping that person, door or soil square.

## 2b. How to test Stage 2

Start on a clean test save: **http://localhost:5173/?dev&save=test**

| # | Do this | You should see |
|---|---------|----------------|
| 1 | Press **Play demo** | The **Daily reward** panel opens: "day 1", Day 1 highlighted |
| 2 | Press **Claim 5 coins** | Coins 20 → 25, the flame chip shows 1 |
| 3 | **Focus → Type hours**: subject "Biology", topic "Photosynthesis", 1 h 30 min → **Add** | "+45 coins" (half of 90). "Studied today" shows 1h 30m. "You can still add 1h 30m today" |
| 4 | Try to add 2 more hours | The button is greyed out: the daily cap is 3 hours |
| 5 | **Planner → Subjects**: add Biology with an exam in 5 days, and Math with 2 hours a week | Biology shows "Exam in 5 days" |
| 6 | **Planner → This week** | 7 day cards. Biology gets more time as its exam gets closer and none after it; the exam day has a red badge. Tap a block on **Today** → the timer opens with that subject |
| 7 | **Planner → Review** | "Photosynthesis" under **Coming up**, due tomorrow |
| 8 | Open **…/?dev&save=test&day=** + tomorrow's date | Daily reward says day 2 (7 coins). A **Review today** card appears on the island and a red badge on **Planner** |
| 9 | Tap the card → **Done +2** | "+2 coins". The next review moves 2 days later (day 3 after studying) |
| 10 | **Progress** | Total, last 7 days, streak and sessions. A bar per day and a bar per subject. Upcoming exams |
| 11 | **Review → Turn on browser reminders** → Allow | When the game is open and topics are due, the browser shows one reminder a day. When a focus session ends while you're in another tab, you get a notification |

## 2c. How to test Stage 3

Start on a clean test save: **http://localhost:5173/?dev&save=village**

| # | Do this | You should see |
|---|---------|----------------|
| 1 | Walk right along the path and over the long bridge (or tap the village) | The camera follows you into the village: plant shop, school, fountain, date palms and students in uniform |
| 2 | Walk to the shop door (or tap the shop building) | The **Plant shop** opens with Uncle Salem and 4 seeds. Seeds you can't afford are greyed out |
| 3 | Buy a **Sage** and a **Mint** | Coins 20 → 10 → … The seed chip shows 2 |
| 4 | Go home and tap the soil | A picker asks **which seed** to plant (because you own two kinds) |
| 5 | Press **Seeds** at home → **Walk to the shop** | Your character walks over the bridge to the shop door by themself |
| 6 | Walk close to a villager | A speech bubble appears over them. Tap them → a study tip; **Next** shows more |
| 7 | Walk to the school door (or tap the school) | **School** opens: Mr. Khaled, today's plan from the Planner, reviews due, **Start a focus session** |
| 8 | Add `&time=night` to the address | Shop and school windows and the street lamps glow |
| 9 | Press **عربي** and talk to someone | Names and tips are in Arabic |

**Growth times:** sage 50 min (+25 coins), mint 70 (+40), tomato 100 (+70), sunflower 150 (+120). Slower plants cost more but earn more per minute.

## 2d. How to test Stage 4

Start on a clean test save: **http://localhost:5173/?dev&save=stage4**

| # | Do this | You should see |
|---|---------|----------------|
| 1 | Look at the login screen | Three lines explaining the game, and a **Privacy** link at the bottom |
| 2 | Press **Privacy** | A page in English and Arabic: what we save, what we never ask for, who can see it, how to delete it |
| 3 | Play the demo → **Progress** → **Delete my data** | A red warning box with **Cancel** and **Yes, delete everything**. Nothing is deleted yet |
| 4 | Press **Yes, delete everything** | The game goes back to the login screen; that farm is gone (your normal save without `&save=` is not touched) |
| 5 | Open the browser's phone view (F12 → phone icon), or open the game on your phone | Top bar and toolbar fit, no zoom when tapping text boxes, no page bounce when dragging |
| 6 | Turn the phone sideways | A slimmer toolbar, and the farm still visible |
| 7 | Open `/og-image.png`, `/robots.txt`, `/sitemap.xml` | The share picture, and the two files for search engines |
| 8 | On a phone after deploying: browser menu → **Add to Home Screen** | A Study Farm icon (sunflower) that opens the game full screen |

## 2e. How to test the fixes (walking, Arabic font, collisions, flowers, house storage)

Start on a clean test save: **http://localhost:5173/?dev&save=fixes**

| # | Do this | You should see |
|---|---------|----------------|
| 1 | Walk with the arrow keys or WASD, or tap the grass | Feet step and the body bobs while moving; she/he stands still when you stop, and faces the way you walk |
| 2 | Watch the villagers who walk up and down | They step too, and turn around at the end of their walk |
| 3 | Try to walk into the house, a tree, a palm, a sign, a bench or a lamp | You stop at the edge. The bridge and paths are still free |
| 4 | Look at the grass | Little red, purple and white tulips, and small flower patches (no yellow dots) |
| 5 | Press **عربي** | Arabic text is thick and blocky (Changa font), easy to read |
| 6 | Tap the house | You walk to the door and **My house** opens: Store / Take for each seed and crop, and **Put everything away** |
| 7 | Harvest a ready plant | "You picked Mint! It is in your bag." No coins yet |
| 8 | Open **Bag** | Your seeds and your crops |
| 9 | Walk into the plant shop | A **Sell your crops** list: **Sell 1** and **Sell all** give coins |

Stored things stay in the house after you log out and back in.

**After you deploy:** the live address is `study-farm-six.vercel.app` (already set in `index.html`, `privacy.html`, `robots.txt` and `sitemap.xml`; change it there if it ever moves). Then add the site to **Google Search Console** (free) and submit `sitemap.xml`, so Google finds it faster.

## 3. Turn on real accounts (Supabase, free)

1. Create a free account at **supabase.com** → **New project**.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and press **Run**. It is safe to run again after an update: it adds the newer tables and functions without deleting anything.
3. Go to **Project Settings → API**. Copy the **Project URL** and the **anon public** key into `js/config.js`.
4. **Required:** **Authentication → Sign In / Providers → Email**: keep Email turned on, but turn **Confirm email** off.
   Players log in with a **username**, never an email. Supabase needs an email-shaped login, so the game
   turns `sara_12` into the made-up address `sara_12@players.study-farm.invalid`. `.invalid` can never receive mail,
   so there is nothing to confirm. The catch: a forgotten password cannot be reset.
5. Reload the game. You now see **Username / Password**, **Log in** and **Create an account**.

## 4. Put it online (Vercel, free)

1. Create a free **GitHub** account → **New repository** → "uploading an existing file" → drag in all the files in this folder.
2. Create a free **Vercel** account and sign in with GitHub → **Add New → Project** → pick the repository → **Deploy**.
   There is no build step: it is a plain website.
3. Your link is `https://study-farm-six.vercel.app`. In Supabase → **Authentication → URL Configuration**, set the **Site URL** to that link.

---

## 5. How the code works (for the presentation)

```
index.html          the page: login form, top bar, toolbar, panel, message box
css/style.css       the pixel UI look (3px borders, hard shadows, palette colors)
js/main.js          starts everything; picks demo mode or Supabase mode
js/themes.js        the color palettes (Meadow is the default); change colors here only
js/art.js           ALL the pixel art, drawn from letter grids (one letter = one palette color),
                    plus the world map and the village buildings
js/world.js         the world with Phaser: tiles, plants, walking, bridge route, doors, villagers, camera, tint
js/village.js       who lives in the village and where they stand
js/ui.js            login, top bar and all panels: timer, typed hours, shop, daily reward, planner, progress
js/rules.js         the game rules in one place (prices, growth, streak, typed-hours cap, review days)
js/planner.js       the suggested study schedule and the progress numbers
js/i18n.js          English and Arabic text, plus right-to-left switching
js/backend-local.js demo mode: saves in the browser
js/backend-supabase.js online mode: login + database
supabase/schema.sql database tables, privacy rules and server-side game actions
serve.ps1           tiny local web server written in PowerShell
privacy.html        the privacy page (English + Arabic, works without JavaScript)
robots.txt, sitemap.xml      tell search engines which pages exist
manifest.webmanifest         lets phones "Add to Home Screen" with the app icons
og-image.png        the picture shown when someone shares the link (WhatsApp, X, Discord…)
vercel.json         website security rules for Vercel (serve.ps1 uses the same rules locally)
```

**Key ideas you can explain:**

- **Pixel art without image files.** Each sprite is text, like `'..kwwwwcwwwk..'`, where each letter is one color. `art.js` turns the letters into pixels. The game draws at 320×180 and scales by a whole number (×2, ×3, ×4), so the pixels stay sharp squares.
- **Two backends, one interface.** `backend-local.js` and `backend-supabase.js` have the same functions (`buySeed`, `plant`, `water`, `startFocus`, `finishFocus`, `harvest`, `sellCrops`, `moveItem`, …). The rest of the game doesn't care which one it is talking to.
- **No cheating with the clock.** When you start a focus session, the **server** saves the start time. When it ends, the server works out the minutes from its own clock, never more than you planned. Changing your computer's clock earns nothing.
- **Privacy.** The only personal data is your email, kept by Supabase Auth with the password stored scrambled (hashed). Row Level Security means each player can read only their own rows. Players can't write to tables at all; every change goes through checked functions. There's no tracking and no ads. Fonts come from Bunny Fonts, a privacy-friendly copy of Google Fonts.
- **Growth rule.** Every focused minute gives 1 coin and 1 growth point to every plant (½ if the plant wasn't watered in the last 24h). Sage needs 10 / 25 / 50 points for sprout / young / ready. After 48h without studying, plants look wilted, but they never die. Studying brings them back.
- **Time of day.** `phaseOf()` reads your local hour. The world is multiplied by a palette color, the same tint as the Figma designs.
- **Themes.** Every sprite letter (`k`, `G`, `B`…) and every UI color comes from one palette in `themes.js`. Changing the palette recolors the whole game, which is how we switched from the muted look to brighter Meadow colors.

**Stage 2 ideas:**

- **Typed-in hours are worth less.** The timer is proof you studied; typing is on trust. So typed hours give **half the coins** and **half the growth**, with a cap of **3 hours a day**. The server adds up today's typed minutes before accepting more.
- **Daily reward and streak.** Reward = 5 + 2 × (days in a row − 1), capped at 15. If yesterday was claimed, the streak goes up; otherwise it restarts at 1. The server only accepts "today" if it is within one day of the server's own date, so you cannot claim for other days.
- **Spaced repetition.** Every new topic you study becomes a reminder. You review it after **1, 3, 7 and 14 days**; each review is +2 coins. If you are late, the next review moves to tomorrow instead of being lost. Spacing reviews out like this is a well-known way to remember more.
- **Suggested schedule** (`planner.js`). Each subject needs its weekly goal in 25-minute blocks. Subjects whose exam is under 14 days away get more (up to ×3 the day before). Nothing is planned on or after exam day, and the day before always gets a block. Each block goes to the least busy day, so the week stays balanced.
- **Progress charts** are plain HTML bars. Each bar is a box whose height is that day's minutes ÷ the best day. There's no chart library, and hovering a bar shows its exact value.
- **Notifications** use the browser's Notification API. They only work while the game is open in a tab, because a static site has no server to send push messages. We say this plainly in the game.

**Stage 3 ideas:**

- **One big map.** The world is a grid of letters (`~` sea, `s` sand, `.` grass, `p` path, `=` bridge). The home island and the village are joined side by side into one 640×224 map. One screen shows 320×180, so the camera follows you.
- **Buildings drawn with code, not images.** The school is inspired by Najdi (central Saudi) buildings: white walls, a flat roof with triangle crenellations, small triangle vents, and a painted wooden door. The date palms are drawn as a ringed trunk plus curved fronds; the computer adds the dark outline around every shape.
- **Students built from the approved characters.** Each villager starts from Boy A or Girl A and swaps a few colors or the head (ghutra, hair colour, apron, bisht). That keeps everyone in one consistent style.
- **Walking over the bridge.** If you tap something on the other island, the game first walks you to the bridge, across it, then to the spot. Standing on a door opens that building.
- **Seeds are data.** Every seed is one line in `rules.js` (price, payout, growth stages) and one row in the `seed_types` table in Supabase. The server reads prices from that table, never from the browser. To add a new plant: one line, one row, two pictures.

**Stage 4 ideas:**

- **Delete my data.** Every table in the database says `on delete cascade`: when a login is deleted, the database deletes everything that belongs to it automatically. So "Delete my data" only removes the login, and the profile, plots, study history, subjects and reminders go with it. It needs two taps, so nobody deletes by accident.
- **Basic SEO.** Search engines read the page's title and description, a **sitemap** (list of pages) and **robots.txt** (what they may show). "Open Graph" tags choose the picture and text for link previews. A small block of **structured data** tells Google this is a free educational web app in English and Arabic. The login screen also has real text about the game, so a search engine can see what it is.
- **Phones.** Newer phones have a notch and a home bar, so the bars use the phone's "safe area" sizes. iPhones zoom in when you tap a text box with small text, so every box uses 16px text. The game area ignores double-tap zoom and the page doesn't bounce, so tapping to walk feels like an app. The **web app manifest** gives the name, colours and icons for "Add to Home Screen".
- **Security rules** (`vercel.json`). A "Content Security Policy" tells the browser the page may only run scripts from our own site and the jsDelivr library server, and only talk to Supabase. If someone ever slipped bad code into a subject name, the browser would refuse to run it. (The game also escapes every name it shows, so that is a second lock on the same door.)
- **How to play.** New players see five short steps the first time, and the **?** button shows them again.
- **The share picture and icons** were drawn by the game itself: the same pixel art as the world, scaled up by whole numbers so the pixels stay sharp.

## 6. Next stages

- **Go live:** connect Supabase (section 3), deploy with Vercel (section 4), fix the address if needed (section 2d), then submit the sitemap in Google Search Console.
- **Figma:** update the design file to the bright Meadow colours and the village.

Design file (Figma): https://www.figma.com/design/OCwoh5h81CRuAb6CcTOTPi
