<div align="center">

# 🏐 Attendance App

**A Telegram bot and website that take the chaos out of organising sports trainings.**<br>
Who is coming · how many spots are left · who is on the waiting list · who can be called in as a substitute.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![grammY](https://img.shields.io/badge/grammY-bot-009DD6?logo=telegram&logoColor=white)](https://grammy.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)](https://neon.tech)
[![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com)

🤖 [**@attendance_team2026_bot**](https://t.me/attendance_team2026_bot) &nbsp;·&nbsp; 🌐 [**Website**](https://attendance-app-ten-topaz.vercel.app) &nbsp;·&nbsp; 🌍 Estonian · Russian · English

*Built as a thesis project at the University of Tartu, Narva College (Information Systems Development).*

</div>

---

## 📑 Contents

- [The problem](#-the-problem)
- [Features at a glance](#-features-at-a-glance)
- [Life of a training](#-life-of-a-training)
- [Spots, queue and guests](#-spots-queue-and-guests)
- [Reserve players](#-reserve-players)
- [What organisers get in private messages](#-what-organisers-get-in-private-messages)
- [Website](#-website)
- [Bot commands](#-bot-commands)
- [How it works](#-how-it-works)
- [Tech stack](#-tech-stack)
- [Getting started](#-getting-started)
- [Deployment (Vercel)](#-deployment-vercel)
- [Project structure](#-project-structure)
- [Data model](#-data-model)
- [Tuning the behaviour](#-tuning-the-behaviour)
- [Roadmap](#-roadmap)
- [Contributing and feedback](#-contributing-and-feedback)

---

## 🎯 The problem

Student sports teams usually coordinate through a group chat. Organisers scroll back through messages to count who answered, chase people one by one, and find out an hour before the session that too few players are coming.

This app moves that routine into a bot that does it automatically, and adds a website for the bigger picture: calendar, member lists, attendance statistics and settings.

| Without the app | With the app |
|---|---|
| Counting 👍 reactions by hand | The poll counts itself and updates live |
| "Who is still not answering?" | The bot lists them and can nudge them in the group |
| Too few players found out at the last minute | Organiser gets an early private warning |
| Texting friends to find a replacement | The bot asks reserve players one by one |
| Nobody remembers who really came | Attendance is tracked automatically per month |

---

## ✨ Features at a glance

| | |
|---|---|
| 📅 **Training polls** | One-off trainings and recurring schedules (weekly, or every 2–4 weeks). Polls are posted in the team's group chat automatically. |
| ✅ **Simple answers** | Three buttons: **Going**, **Not going**, **I'll answer later**. |
| 🔢 **Player limit and queue** | The first N people who say "going" get a spot, everyone else is queued in the order they answered. When someone drops out, the queue moves up. |
| 👥 **Guests** | A player can reserve 1–5 extra spots for people they bring. |
| 🔁 **Substitutes** | People outside the group can join as reserves. When a training is short of players, the bot asks them privately, one by one. |
| 🔔 **Organiser alerts** | Private warnings about shortages, dropouts and full trainings. |
| 📋 **Templates** | Save a typical training once (time, place, players), then create it with a single command. |
| 🏆 **Calendar** | Trainings plus tournaments, matches, meetings and other events, with an optional registration-deadline reminder. |
| 📍 **Map links** | Attach a Google Maps / OpenStreetMap link to a place; the poll gets an **Open on map** button. |
| 📊 **Attendance statistics** | Monthly table of who attended which training, with manual corrections. |
| 🌍 **Three languages** | Estonian, Russian and English, for both the bot and the website. Each person and each group chooses its own. |
| 📱 **Telegram Mini App** | Inside Telegram the site opens as a Mini App and logs you in automatically. |

---

## 🕒 Life of a training

Here is what happens to a recurring training with the **default settings** (poll 48 h before, reminder 24 h before). Every time can be changed; see [Tuning the behaviour](#-tuning-the-behaviour).

| When | What happens |
|---|---|
| **Up to 14 days ahead** | The training is created from the schedule. |
| **48 h before** | The poll is posted in the team's group chat. |
| **From the first answer** | The poll message updates live with the list of players, the queue and guests. |
| **1 h after a "later" answer** | The person gets the poll again in a private chat. |
| **24 h before** | If fewer players than needed are going, **organisers** get a private warning with the names of people who have not answered. |
| **24 h before** | If the training is still short of players *even counting the queue*, the bot starts asking **reserve players** privately. |
| **Any time** | Organisers can nudge silent players or call for more players in the group with one tap. |
| **After the session** | Attendance is calculated automatically and shown in the **Statistics** tab. |

> A training can be cancelled at any time. The poll is removed, the group is told, and the schedule will not re-create it.

---

## 🪑 Spots, queue and guests

Every person (or guest) taking a spot is a **seat**. Seats are ordered by the moment of pressing **Going**.

```
Needed players: 4
                       pressed "Going" at
  1. Anna              18:02   ┐
  2. Boris             18:05   │  confirmed
  3. Clara  + guest    18:07   ┘  (guest takes seat 4)
  ─────────────────────────────
  5. Dmitri            18:11      queue #1
  6. Eva               18:20      queue #2
```

- **Limit = 0** means no limit; everyone who says "going" is confirmed.
- If a confirmed player changes their mind, the first person in the queue moves up and gets a private message.
- If a player drops out, **their guests leave with them**.
- Guests count towards the limit and stand in the same queue.
- Reserve players cannot bring guests; they only get **Going / Not going / Later**.
- Players can mark themselves as **not counted** in `/members` (useful for coaches or organisers who do not play). They are not included in the "who has not answered" lists.

---

## 🔁 Reserve players

Reserves are people outside the main group who are happy to be called when a training is short of players.

**How they join.** Each team has a separate reserve invite code and link (`/reserve` shows it). Anyone who joins with it becomes a reserve.

**How the queue works.** Organisers see the reserves in a numbered list in `/reserve`, can move someone **up** one position, or **remove** them from the reserves (they stay in the team).

**How the bot uses them.**

1. Starting **24 hours before** the training, if the training is still short of players *even counting the queue*, the bot asks reserves privately.
2. It asks **as many people as are missing**, in queue order, and never asks the same person twice for the same training.
3. Each reserve has **1 hour** to answer. If they decline, ignore the message, or the bot cannot reach them (they never opened the bot), the **next reserve** in the queue is asked.
4. The organisers get a private message saying who was asked.
5. If a reserve picks **I'll answer later**, they get the poll again an hour later, like any other player.

No asks are sent in the last hour before the training, because it is too late to be useful.

---

## 🔔 What organisers get in private messages

Organisers (the **admin** role) receive these messages in a private chat with the bot. They must have started the bot at least once, otherwise Telegram does not let the bot write to them.

| Message | When | Details |
|---|---|---|
| ⚠️ **Shortage warning** | `remind` hours before the training (default **24**) | Only if fewer players than needed are going and the poll is more than an hour old. Shows how many are going, how many are missing and who has not answered. Sent once. Buttons: **Remind those who haven't answered** (posts in the group), **Call for players in the group**, **Invitation text** (a ready-to-forward message). |
| 📨 **Reserves were asked** | From **24 h** before, whenever new reserves are asked | Names of the reserves who just received a request. |
| ✅ **Enough players** | The moment the number of confirmed players reaches the target | Sent once, when the number first reaches the target. |
| 🚪 **Someone dropped out** | Right away, when a player with a *confirmed* spot says "not going" | Who left, how many are going, how many spots are free, and who moved up from the queue. Leaving the queue is not reported. The organiser who made the change is not notified about their own action. |
| 🏆 **Registration closing** | `remind_hours_before` before a tournament's registration deadline | Goes to the group; if no group is linked to the team, to organisers privately. Only for tournaments where the organiser switched the reminder on. |

If Telegram has a temporary problem (network error, rate limit), a shortage warning is not lost: the next scheduler run tries again.

---

## 🌐 Website

Sign in through Telegram. Inside Telegram the site opens as a **Mini App** and logs you in automatically. In a normal browser, you confirm the login through the bot (`/login` gives you a link).

| Tab | Who sees it | What is there |
|---|---|---|
| **Trainings** | Everyone | Upcoming trainings, answer buttons, create a one-off training, create one from a template, cancel. Organisers also see who said *not going*, *later* or has not answered. |
| **Calendar** | Everyone | Month view with trainings and events: tournaments, matches, meetings and anything else. Events can have a place, map link, description, registration link and deadline. |
| **Schedule** | Everyone | Recurring trainings, with timing settings for polls and reminders. Organisers can add and edit slots. |
| **Members** | Organisers | Everyone in the team, reserves included. Promote, demote, remove, invite. |
| **Statistics** | Organisers | Attendance table for the chosen month: players × training days. |

### 📊 Attendance statistics

- Columns are only the days when a training **really took place** (not cancelled and already started).
- A person counts as **attended** automatically if they had a **confirmed spot** (the queue and guests do not count).
- Organisers can correct any cell by hand and press **Save**; manual corrections are marked with a dot and override the automatic value.
- Totals per player and per month are shown. Reserves are listed too.

---

## 💬 Bot commands

### In a private chat with the bot

| Command | What it does |
|---|---|
| `/start` | Start and see what the bot can do |
| `/newteam Name` | Create a team (you become its organiser) |
| `/join CODE` | Join a team with an invite code |
| `/invite` | Get an invite link for players |
| `/newtraining` | Create a one-off training; the poll goes to the group |
| `/newschedule` | Set recurring training days and time |
| `/schedule` | Show the training schedule |
| `/canceltraining` | Cancel a training |
| `/newtemplate` | Save a training template |
| `/templates` | List and delete templates |
| `/go` | Create a training from a template |
| `/timing` | Choose when polls and reminders are sent |
| `/reserve` | Manage reserve players and their invite code |
| `/members` | Team members (remove, promote, mark yourself as not counted) |
| `/myteams` | Your teams and roles |
| `/leave` | Leave a team (the last organiser cannot leave) |
| `/login` | Sign-in link for the website |
| `/language` | Choose language |
| `/help` | Help and list of commands |

### In the team's group chat

| Command | What it does |
|---|---|
| `/linkgroup` | Link this group to your team (organiser, once) |
| `/go` | Create a training from a template |
| `/language` | Language of the group's messages |
| `/help` | Help and list of commands |

### Command formats

```text
/newtraining 15.10 19:00 12 College gym https://maps.app.goo.gl/...
             │     │     │  │          └─ optional map link, at the end
             │     │     │  └─ place
             │     │     └─ players needed (0 = no limit)
             │     └─ time
             └─ date (DD.MM)

/newschedule wed,fri 19:00 12 College gym      every Wednesday and Friday
/newschedule fri/2   19:00 12 College gym      every other Friday
/newschedule fri+    19:00 12 College gym      weekly, starting next week
```

- **Days:** `mon tue wed thu fri sat sun` (or `1`–`7`). Estonian and Russian day names work too.
- **Every N weeks:** add `/2`, `/3` or `/4` to the day. Add `+` at the end to start from next week.
- **Timing:** `/timing 48 24` means poll 48 h before, reminder 24 h before. Both values must be between 1 and 336, and the poll cannot come after the reminder.
- **Templates:** `/newtemplate wed 19:00 12 College gym` saves a template named `wed`. Then `/go wed` creates the poll for the nearest Wednesday, and `/go game 25.12` creates one for a specific date.

Use `/help` in the bot for the exact format in your language.

---

## ⚙️ How it works

```
 Telegram ──webhook──▶  /api/telegram  ──▶ grammY bot ──┐
                                                         ├──▶ PostgreSQL (Neon)
 Vercel Cron / scheduler ──▶ /api/cron/tick ──▶ runTick ─┤
                                                         │
 Browser / Mini App ──▶ Next.js pages + server actions ──┘
```

The bot and the website share one database, so a change made in either place shows up in the other.

### The scheduler ("tick")

`runTick` in `src/lib/tick.ts` is a single function that is **safe to call any number of times**. Each call goes through six steps:

| Step | What it does |
|---|---|
| **A** | Creates upcoming trainings from the schedules (14 days ahead). |
| **B** | Publishes polls whose time has come. |
| **C** | Warns organisers (privately) about a shortage and lists who has not answered. |
| **D** | Sends the poll again to people who chose **I'll answer later**, an hour after they chose it. |
| **E** | Asks reserve players privately when a training is still short of players. |
| **F** | Reminds the group that tournament registration is about to close (if the organiser enabled it). |

Every step first "claims" the row in the database and only then sends the message, so two overlapping runs never send the same message twice. Temporary Telegram errors release the claim, so the next run retries.

---

## 🧰 Tech stack

| Part | Technology |
|---|---|
| Web app | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Bot | [grammY](https://grammy.dev) |
| Database | PostgreSQL ([Neon](https://neon.tech)) via the `postgres` driver |
| Hosting | Vercel |
| Auth | Signed session cookie (HMAC-SHA256), Telegram login |

---

## 🚀 Getting started

### Requirements

- Node.js 20 or newer
- A PostgreSQL database (a free [Neon](https://neon.tech) project works)
- A Telegram bot token from [@BotFather](https://t.me/BotFather)

### 1. Install

```bash
git clone https://github.com/siuzannanevar/Attendance-app.git
cd Attendance-app
npm install
```

### 2. Configure

Create a file named `.env.local` in the project root:

```env
# Telegram
TELEGRAM_BOT_TOKEN=123456:ABC...        # from @BotFather
TELEGRAM_WEBHOOK_SECRET=long-random-string

# Database
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require

# Website
SESSION_SECRET=another-long-random-string   # signs login cookies
SITE_URL=https://your-site.vercel.app       # public address of the site

# Scheduler
CRON_SECRET=a-third-long-random-string      # protects /api/cron/tick
```

| Variable | Used for |
|---|---|
| `TELEGRAM_BOT_TOKEN` | Talking to Telegram |
| `TELEGRAM_WEBHOOK_SECRET` | Checking that webhook calls really come from Telegram |
| `DATABASE_URL` | PostgreSQL connection |
| `SESSION_SECRET` | Signing login cookies |
| `SITE_URL` | Public address, used in links the bot sends |
| `CRON_SECRET` | Protecting the scheduler endpoint |

Generate each secret with, for example, `openssl rand -base64 32`. **Never commit `.env.local`.**

### 3. Create the database tables

The `db/` folder contains numbered SQL migrations. Run **all of them in numeric order** (`001_…` first) in the Neon SQL editor or with `psql`:

```bash
psql "$DATABASE_URL" -f db/001_init.sql
psql "$DATABASE_URL" -f db/002_trainings.sql
# ...and so on through the last file
```

Or in one go:

```bash
for f in db/*.sql; do psql "$DATABASE_URL" -f "$f"; done
```

When you add a new migration, give it the next number and apply it to every environment.

### 4. Run locally

```bash
npm run dev          # website at http://localhost:3000
npm run bot:dev      # bot in polling mode (separate terminal)
```

`bot:dev` removes the webhook and uses long polling, so you do not need a public address while developing.

> ⚠️ Use a **separate test bot token** for local work, otherwise you will take over the production bot.

To register the command menu and the "Site" menu button in Telegram, run once, and again after editing `src/bot/commands.ts`:

```bash
npm run bot:commands
```

### Useful scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the website in development mode |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | Run ESLint |
| `npm run bot:dev` | Run the bot with long polling (local development) |
| `npm run bot:commands` | Register the command menu in Telegram |

---

## ☁️ Deployment (Vercel)

1. Import the repository into Vercel and add all variables from `.env.local` under **Settings → Environment Variables**.
2. Deploy.
3. Point Telegram at the webhook, using the same secret as `TELEGRAM_WEBHOOK_SECRET`:

   ```bash
   curl "https://api.telegram.org/bot<TOKEN>/setWebhook" \
     -d "url=https://your-site.vercel.app/api/telegram" \
     -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
   ```

4. Run `npm run bot:commands` once.
5. Add the bot to the team's group chat and run `/linkgroup` there.

### The scheduler

Polls and reminders are sent relative to the training time (for example 48 and 24 hours before), and reserves have only one hour to answer, so the tick must run **often**.

In production it is triggered by a job on [cron-job.org](https://console.cron-job.org) that calls the endpoint every few minutes. `vercel.json` also contains a once-a-day Vercel Cron as a fallback. Any scheduler that can send an HTTP request with a header will work:

```http
GET https://your-site.vercel.app/api/cron/tick
Authorization: Bearer <CRON_SECRET>
```

The endpoint returns `401` without the correct secret, and on success replies with counters such as `{ ok, created, published, reminded, alerts, laters, reserves, eventReminders, errors }`.

---

## 🗂 Project structure

```text
src/
  app/                 Next.js pages and API routes
    api/telegram/      bot webhook
    api/cron/tick/     scheduler endpoint
    api/auth/          website login (Telegram, Mini App, browser)
    dashboard/         list of the user's teams
    teams/[id]/        team page, statistics tab, server actions for trainings and events
  bot/                 bot logic, one file per area
    i18n.ts            all bot texts in et / ru / en
    commands.ts        command menu
    trainings.ts       polls and one-off trainings
    schedule.ts        recurring schedules, timing, nudges
    templates.ts       training templates
    reserve.ts         reserve players
    members.ts         team members
  components/          calendar, header, login components
  lib/                 database, sessions, RSVP and seat logic, attendance, scheduler (tick.ts)
db/                    numbered SQL migrations
scripts/               dev-bot.ts (polling), set-commands.ts
```

---

## 🗃 Data model

| Table | Purpose |
|---|---|
| `users`, `teams`, `memberships` | People, teams, and their roles (admin / player). `memberships` also holds the reserve queue position and the "not counted" flag. |
| `invite_codes` | Invite codes for players and reserves |
| `schedules`, `trainings` | Recurring rules and the actual sessions |
| `training_templates` | Saved one-off trainings (time, place, players) |
| `rsvps`, `rsvp_events`, `rsvp_guests` | Answers, answer history, guests |
| `reserve_asks` | Which reserves were already asked for which training |
| `attendance` | Manual attendance corrections by team and date (the rest is calculated) |
| `events` | Calendar events: tournament, match, meeting, other |
| `login_links` | One-time links for website sign-in |

---

## 🎛 Tuning the behaviour

| What | Where | Default |
|---|---|---|
| When the poll is posted | `/timing`, or Schedule tab on the website (per team) | 48 h before |
| When organisers are warned about a shortage | `/timing`, or the website (per team) | 24 h before |
| When the bot starts asking reserves | `RESERVE_ASK_HOURS_BEFORE` in `src/lib/tick.ts` | 24 h before |
| How long a reserve has to answer | `RESERVE_ANSWER_HOURS` in `src/lib/tick.ts` | 1 hour |
| Delay before "I'll answer later" is repeated | `rsvps.remind_at` in `src/lib/rsvp.ts` | 1 hour |
| How far ahead trainings are created from schedules | step A in `src/lib/tick.ts` | 14 days |
| Tournament registration reminder | Per event on the website | Off |

---

## 🗺 Roadmap

Ideas collected from interviews with team organisers:

- [x] **Map link for places (step 1):** an optional map link (Google Maps, OpenStreetMap…) for trainings, schedule slots and tournaments. In the bot, paste it after the place (`/newtraining 15.10 19:00 12 College gym https://maps.app.goo.gl/…`); on the website there is a separate field. The poll gets an "Open on map" button.
- [x] **Reserve players:** separate invite code, private requests in queue order, one hour to answer.
- [x] **Training templates:** `/newtemplate`, `/go`.
- [x] **Attendance statistics:** monthly table with manual corrections.
- [x] **Tournament registration reminders.**
- [ ] **Map for places (step 2):** store coordinates and show a small OpenStreetMap map on the event page and in the calendar.
- [ ] **Payment tracking:** organisers mark who has paid, and the bot privately reminds people how much they owe. Planned as an optional per-team setting, because only some teams charge for training.
- [ ] **Automated tests** for the seat and queue logic.

---

## 🤝 Contributing and feedback

Issues and suggestions are welcome.

- When changing bot texts, edit `src/bot/i18n.ts` and update **all three languages** (et / ru / en). Website texts live in `src/lib/web-i18n.ts`.
- When changing the database, add a new numbered file to `db/` instead of editing an old one.
- When changing the command list, edit `src/bot/commands.ts` and run `npm run bot:commands`.

<div align="center">

Made with ☕ in Narva.

</div>