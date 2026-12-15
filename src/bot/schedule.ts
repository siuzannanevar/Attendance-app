import { InlineKeyboard } from "grammy";
import type { Api, Bot } from "grammy";
import { sql } from "@/lib/db";
import { ensureUser } from "./helpers";
import { t, type Lang } from "./i18n";
import { formatWhen, parseWeekdays, weekdayShort } from "./format";
import { runTick } from "@/lib/tick";
import { cancelTraining } from "@/lib/rsvp";
import { loadSeats } from "@/lib/seats";
import { splitPlaceAndMap } from "@/lib/map-url";

type Row = Record<string, any>;

// «ср,пт 19:00 12 Место»; «пт/2 19:00 12 Место» — раз в 2 недели;
// «+» в конце дней — начать со следующей недели: «пт+» (каждую неделю) или «пт/2+» (раз в 2 недели)
const SCHEDULE_RE = /^([\p{L}\d]+(?:\s*,\s*[\p{L}\d]+)*(?:\/\d)?\+?)\s+(\d{1,2}):(\d{2})\s+(\d{1,3})\s*(.*)$/u;
// «48 24»
const TIMING_RE = /^(\d{1,3})\s+(\d{1,3})$/;
const pad = (n: number) => String(n).padStart(2, "0");
// В расписании ссылки на карты идут обычным текстом: не показываем под ними превью страниц
const NO_PREVIEW = { link_preview_options: { is_disabled: true } } as const;

async function adminTeams(userId: string): Promise<Row[]> {
  return sql`
    select tm.id, tm.name, tm.language, tm.chat_id, tm.poll_hours_before, tm.remind_hours_before
    from teams tm join memberships m on m.team_id = tm.id
    where m.user_id = ${userId} and m.role = 'admin'
    order by tm.name`;
}

// Выполняет /newschedule или /timing для выбранной команды и возвращает текст ответа
export async function runAction(
  api: Api,
  kind: string,
  team: Row,
  userId: string,
  lang: Lang,
  args: string
): Promise<string> {
  if (kind === "timing") {
    const m = args.match(TIMING_RE);
    if (!m) return t(lang, "timing_usage");
    const poll = Number(m[1]);
    const remind = Number(m[2]);
    if (poll < 1 || poll > 336 || remind < 1 || remind > 336 || poll < remind) {
      return t(lang, "timing_bad");
    }
    await sql`
      update teams set poll_hours_before = ${poll}, remind_hours_before = ${remind}
      where id = ${team.id}`;
    return t(lang, "timing_saved", { team: team.name, poll, remind });
  }

  const m = args.match(SCHEDULE_RE);
  if (!m) return t(lang, "schedule_usage");
  // «пт/2+» → дни «пт», интервал 2 недели, начать со следующей недели; «пт+» → каждую неделю, со следующей
  const rep = m[1].match(/^(.*?)(?:\/(\d))?(\+)?$/)!;
  const interval = rep[2] ? Number(rep[2]) : 1;
  const startNext = !!rep[3];
  if (interval < 1 || interval > 4) return t(lang, "schedule_usage");
  const parsed = parseWeekdays(rep[1]);
  if ("bad" in parsed) return t(lang, "schedule_bad_day", { day: parsed.bad });
  const hour = Number(m[2]);
  const minute = Number(m[3]);
  if (hour > 23 || minute > 59) return t(lang, "schedule_bad_time");
  const need = Number(m[4]);
  const { place, mapUrl } = splitPlaceAndMap(m[5]); // после места можно добавить ссылку на карту
  const time = `${pad(hour)}:${pad(minute)}`;

  // «Неделя отсчёта» (понедельник, в часовом поясе команды). Одна точка отсчёта на все выбранные дни,
  // чтобы они не «разъехались».
  //  • обычно — неделя, где выпадает ближайшая тренировка;
  //  • «+» («со следующей недели») — понедельник СЛЕДУЮЩЕЙ календарной недели: всё, что выпадает на текущую неделю, пропускаем.
  const [a] = startNext
    ? await sql`
        select to_char(date_trunc('week', (now() at time zone tm.timezone))::date + 7, 'YYYY-MM-DD') as anchor
        from teams tm where tm.id = ${team.id}`
    : await sql`
        select to_char(date_trunc('week', min(x.d)::timestamp)::date, 'YYYY-MM-DD') as anchor
        from teams tm
        cross join generate_series(0, 13) as g(n)
        cross join lateral (select ((now() at time zone tm.timezone)::date + g.n) as d) x
        where tm.id = ${team.id}
          and extract(isodow from x.d) in ${sql(parsed.days)}
          and ((x.d + ${time}::time) at time zone tm.timezone) > now()`;
  const anchor: string = a.anchor;

  for (const day of parsed.days) {
    await sql`
      insert into schedules (team_id, weekday, start_time, place, map_url, needed_players, created_by, week_interval, week_anchor)
      values (${team.id}, ${day}, ${time}::time, ${place || null}, ${mapUrl}, ${need || null}, ${userId},
              ${interval}, ${anchor}::date)
      on conflict (team_id, weekday, start_time)
      do update set place = excluded.place, map_url = excluded.map_url, needed_players = excluded.needed_players, active = true,
                    week_interval = excluded.week_interval, week_anchor = excluded.week_anchor`;
  }

  // Если день уже был в расписании и частота изменилась: убираем будущие тренировки,
  // которые в новое расписание не попадают (только те, по которым опрос ещё не опубликован;
  // уже разосланные опросы не трогаем)
  await sql`
    delete from trainings tr
    using schedules s, teams tm
    where tr.schedule_id = s.id and tm.id = s.team_id
      and s.team_id = ${team.id} and s.start_time = ${time}::time and s.weekday in ${sql(parsed.days)}
      and tr.poll_message_id is null and tr.starts_at > now()
      and not (
        (tr.starts_at at time zone tm.timezone)::date >= s.week_anchor
        and (((tr.starts_at at time zone tm.timezone)::date - s.week_anchor) / 7) % s.week_interval = 0
      )`;

  // Сразу создаём ближайшие тренировки и публикуем опросы, если уже пора
  try {
    await runTick(api, team.id);
  } catch (e) {
    console.error("runTick after newschedule:", e);
  }

  let slots = parsed.days.map((d) => `${weekdayShort(lang, d)} ${time}`).join(", ");
  if (interval > 1) slots += ` (${t(lang, "every_n_weeks", { n: interval })})`;
  let text = t(lang, "schedule_added", {
    slots,
    poll: team.poll_hours_before,
    remind: team.remind_hours_before,
  });

  // Показываем, когда будет ближайшая тренировка — чтобы сразу было видно, с какой недели пошёл отсчёт
  const [first] = await sql`
    select tr.starts_at, tm.timezone
    from trainings tr
    join schedules s on s.id = tr.schedule_id
    join teams tm on tm.id = tr.team_id
    where s.team_id = ${team.id} and s.start_time = ${time}::time and s.weekday in ${sql(parsed.days)}
      and tr.cancelled_at is null and tr.starts_at > now()
    order by tr.starts_at
    limit 1`;
  if (first) text += "\n" + t(lang, "schedule_first", { when: formatWhen(first.starts_at, first.timezone, lang) });
  if (!team.chat_id) text += "\n\n" + t(lang, "schedule_no_group");
  return text;
}

// Текст и кнопки расписания одной команды
async function renderSchedule(teamId: string | number, lang: Lang, withButtons: boolean) {
  const [tm] = await sql`
    select name, poll_hours_before, remind_hours_before from teams where id = ${teamId}`;
  const slots = await sql`
    select id, weekday, start_time, place, map_url, needed_players, week_interval
    from schedules
    where team_id = ${teamId} and active
    order by weekday, start_time`;

  const lines: string[] = [`📅 ${tm.name}`];
  if (slots.length === 0) {
    lines.push(t(lang, "schedule_empty"));
  } else {
    for (const s of slots) {
      const time = String(s.start_time).slice(0, 5);
      lines.push(
        `• ${weekdayShort(lang, s.weekday)} ${time}` +
          (s.week_interval > 1 ? ` · ${t(lang, "every_n_weeks", { n: s.week_interval })}` : "") +
          (s.needed_players ? ` · ${s.needed_players}` : "") +
          (s.place ? ` · ${s.place}` : "") +
          (s.map_url ? `\n   📍 ${s.map_url}` : "")
      );
    }
    lines.push(
      "",
      t(lang, "schedule_timing_line", { poll: tm.poll_hours_before, remind: tm.remind_hours_before })
    );
  }

  let keyboard: InlineKeyboard | undefined;
  if (withButtons && slots.length > 0) {
    keyboard = new InlineKeyboard();
    for (const s of slots) {
      keyboard
        .text(`🗑 ${weekdayShort(lang, s.weekday)} ${String(s.start_time).slice(0, 5)}`, `ds:${s.id}`)
        .row();
    }
  }
  return { text: lines.join("\n"), keyboard };
}

export function registerSchedule(bot: Bot) {
  // ----- общий разбор /newschedule и /timing
  async function handleAction(ctx: any, kind: "schedule" | "timing") {
    const user = await ensureUser(ctx);
    if (ctx.chat.type !== "private") return ctx.reply(t(user.lang, "private_only"));

    const args = String(ctx.match).trim();
    const valid = kind === "schedule" ? SCHEDULE_RE.test(args) : TIMING_RE.test(args);
    if (!valid) return ctx.reply(t(user.lang, kind === "schedule" ? "schedule_usage" : "timing_usage"));

    const teams = await adminTeams(user.id);
    if (teams.length === 0) return ctx.reply(t(user.lang, "newtraining_no_admin_team"));

    if (teams.length > 1) {
      await sql`update users set pending_action = ${kind + "|" + args} where id = ${user.id}`;
      const kb = new InlineKeyboard();
      teams.forEach((x) => kb.text(x.name, `pt:${x.id}`).row());
      return ctx.reply(t(user.lang, "choose_team"), { reply_markup: kb });
    }
    return ctx.reply(await runAction(ctx.api, kind, teams[0], user.id, user.lang, args));
  }

  bot.command("newschedule", (ctx) => handleAction(ctx, "schedule"));
  bot.command("timing", (ctx) => handleAction(ctx, "timing"));

  // Выбор команды кнопкой
  bot.callbackQuery(/^pt:(\d+)$/, async (ctx) => {
    const teamId = (ctx.match as RegExpMatchArray)[1];
    const user = await ensureUser(ctx);
    const [u] = await sql`select pending_action from users where id = ${user.id}`;
    if (!u || !u.pending_action) {
      return ctx.answerCallbackQuery({ text: t(user.lang, "newtraining_expired"), show_alert: true });
    }
    const team = (await adminTeams(user.id)).find((x) => String(x.id) === teamId);
    if (!team) {
      return ctx.answerCallbackQuery({ text: t(user.lang, "not_organizer"), show_alert: true });
    }
    const [kind, ...rest] = String(u.pending_action).split("|");
    const text = await runAction(ctx.api, kind, team, user.id, user.lang, rest.join("|"));
    await sql`update users set pending_action = null where id = ${user.id}`;
    try {
      await ctx.editMessageText(text);
    } catch (e) {
      console.error("editMessageText:", e);
    }
    return ctx.answerCallbackQuery();
  });

  // ----- /schedule: показать расписание (организатору — с кнопками удаления)
  bot.command("schedule", async (ctx) => {
    const user = await ensureUser(ctx);

    if (ctx.chat.type !== "private") {
      const [team] = await sql`select id from teams where chat_id = ${ctx.chat.id}`;
      if (!team) return;
      const { text } = await renderSchedule(team.id, user.lang, false);
      return ctx.reply(text, NO_PREVIEW);
    }

    const teams = await sql`
      select tm.id, m.role
      from teams tm join memberships m on m.team_id = tm.id
      where m.user_id = ${user.id}
      order by tm.name`;
    if (teams.length === 0) return ctx.reply(t(user.lang, "no_teams"));

    for (const tm of teams) {
      const { text, keyboard } = await renderSchedule(tm.id, user.lang, tm.role === "admin");
      await ctx.reply(text, { ...NO_PREVIEW, ...(keyboard ? { reply_markup: keyboard } : {}) });
    }
  });

  // Удалить день расписания
  bot.callbackQuery(/^ds:(\d+)$/, async (ctx) => {
    const id = (ctx.match as RegExpMatchArray)[1];
    const user = await ensureUser(ctx);
    const [s] = await sql`
      select s.id, s.team_id
      from schedules s join memberships m on m.team_id = s.team_id
      where s.id = ${id} and m.user_id = ${user.id} and m.role = 'admin'`;
    if (!s) {
      return ctx.answerCallbackQuery({ text: t(user.lang, "not_organizer"), show_alert: true });
    }
    await sql.begin(async (tx) => {
      // будущие тренировки, для которых опрос ещё не опубликован, удаляем вместе с днём
      await tx`
        delete from trainings
        where schedule_id = ${id} and poll_message_id is null and starts_at > now()`;
      await tx`delete from schedules where id = ${id}`;
    });
    const { text, keyboard } = await renderSchedule(s.team_id, user.lang, true);
    try {
      await ctx.editMessageText(text, { ...NO_PREVIEW, ...(keyboard ? { reply_markup: keyboard } : {}) });
    } catch (e) {
      console.error("editMessageText:", e);
    }
    return ctx.answerCallbackQuery({ text: t(user.lang, "slot_deleted") });
  });

  // ----- /canceltraining: отменить тренировку (только организатор). Список ближайших → подтверждение → отмена
  bot.command("canceltraining", async (ctx) => {
    const user = await ensureUser(ctx);
    if (ctx.chat.type !== "private") return ctx.reply(t(user.lang, "private_only"));

    const teams = await adminTeams(user.id);
    if (teams.length === 0) return ctx.reply(t(user.lang, "newtraining_no_admin_team"));

    const rows = await sql`
      select tr.id, tr.starts_at, tm.name as team_name, tm.timezone
      from trainings tr
      join teams tm on tm.id = tr.team_id
      join memberships m on m.team_id = tm.id
      where m.user_id = ${user.id} and m.role = 'admin'
        and tr.cancelled_at is null and tr.starts_at > now()
      order by tr.starts_at
      limit 20`;
    if (rows.length === 0) return ctx.reply(t(user.lang, "cancel_none"));

    const kb = new InlineKeyboard();
    for (const r of rows) {
      const label = formatWhen(r.starts_at, r.timezone, user.lang) + (teams.length > 1 ? ` · ${r.team_name}` : "");
      kb.text(label, `ct:${r.id}`).row();
    }
    return ctx.reply(t(user.lang, "cancel_choose"), { reply_markup: kb });
  });

  // Данные тренировки, если пользователь — организатор её команды и она ещё не отменена и не прошла
  async function adminTraining(trainingId: string, userId: string) {
    const [tr] = await sql`
      select tr.id, tr.starts_at, tm.name as team_name, tm.timezone
      from trainings tr
      join teams tm on tm.id = tr.team_id
      join memberships m on m.team_id = tm.id
      where tr.id = ${trainingId} and m.user_id = ${userId} and m.role = 'admin'
        and tr.cancelled_at is null and tr.starts_at > now()`;
    return tr;
  }

  // Выбрали тренировку → спрашиваем подтверждение
  bot.callbackQuery(/^ct:(\d+)$/, async (ctx) => {
    const id = (ctx.match as RegExpMatchArray)[1];
    const user = await ensureUser(ctx);
    const tr = await adminTraining(id, user.id);
    if (!tr) return ctx.answerCallbackQuery({ text: t(user.lang, "cancel_gone"), show_alert: true });
    const kb = new InlineKeyboard()
      .text(t(user.lang, "cancel_yes"), `cy:${id}`)
      .text(t(user.lang, "btn_cancel"), "cz");
    try {
      await ctx.editMessageText(
        t(user.lang, "cancel_confirm", {
          when: formatWhen(tr.starts_at, tr.timezone, user.lang),
          team: tr.team_name,
        }),
        { reply_markup: kb }
      );
    } catch (e) {
      console.error("editMessageText:", e);
    }
    return ctx.answerCallbackQuery();
  });

  // Подтвердили → отменяем (в группу уходит сообщение об отмене, опрос удаляется)
  bot.callbackQuery(/^cy:(\d+)$/, async (ctx) => {
    const id = (ctx.match as RegExpMatchArray)[1];
    const user = await ensureUser(ctx);
    const tr = await adminTraining(id, user.id);
    if (!tr) return ctx.answerCallbackQuery({ text: t(user.lang, "cancel_gone"), show_alert: true });
    await cancelTraining(ctx.api, id);
    try {
      await ctx.editMessageText(
        t(user.lang, "training_cancelled", { when: formatWhen(tr.starts_at, tr.timezone, user.lang) })
      );
    } catch (e) {
      console.error("editMessageText:", e);
    }
    return ctx.answerCallbackQuery();
  });

  // Передумали
  bot.callbackQuery("cz", async (ctx) => {
    const user = await ensureUser(ctx);
    try {
      await ctx.editMessageText(t(user.lang, "leave_cancelled"));
    } catch (e) {
      console.error("editMessageText:", e);
    }
    return ctx.answerCallbackQuery();
  });

  // ----- Кнопки из предупреждения о недоборе: напомнить неответившим / позвать ещё / текст приглашения
  bot.callbackQuery(/^sf:(call|text|nudge):(\d+)$/, async (ctx) => {
    const match = ctx.match as RegExpMatchArray;
    const action = match[1];
    const trainingId = match[2];
    const user = await ensureUser(ctx);

    const [tr] = await sql`
      select tr.id, tr.team_id, tr.starts_at, tr.cancelled_at, tr.place, tr.map_url, tr.needed_players, tr.poll_message_id,
             tm.name as team_name, tm.chat_id, tm.language, tm.timezone
      from trainings tr
      join teams tm on tm.id = tr.team_id
      join memberships m on m.team_id = tm.id
      where tr.id = ${trainingId} and m.user_id = ${user.id} and m.role = 'admin'`;
    if (!tr) {
      return ctx.answerCallbackQuery({ text: t(user.lang, "not_organizer"), show_alert: true });
    }

    const going = (await loadSeats(trainingId)).length; // занято мест: участники и гости
    const missing = Math.max(0, Number(tr.needed_players ?? 0) - going);
    if (missing === 0) return ctx.answerCallbackQuery({ text: t(user.lang, "call_enough") });

    const teamLang = tr.language as Lang;
    const when = formatWhen(tr.starts_at, tr.timezone, teamLang);

    // Напоминание неответившим: короткое сообщение в группу (не новый опрос), в ответ на сам опрос
    if (action === "nudge") {
      if (!tr.chat_id) return ctx.answerCallbackQuery({ text: t(user.lang, "schedule_no_group"), show_alert: true });
      if (tr.cancelled_at || new Date(tr.starts_at) <= new Date()) {
        return ctx.answerCallbackQuery({ text: t(user.lang, "cancel_gone"), show_alert: true });
      }
      // «Не ответили» считаем так же, как в предупреждении организатору (lib/tick.ts, шаг C)
      const unanswered = await sql`
        select u.first_name, u.username
        from memberships m join users u on u.id = m.user_id
        where m.team_id = ${tr.team_id} and m.plays
          and not exists (
            select 1 from rsvps r
            where r.training_id = ${trainingId} and r.user_id = m.user_id
              and (r.status in ('going', 'not_going') or r.remind_at > now()))
        order by u.first_name`;
      if (unanswered.length === 0) return ctx.answerCallbackQuery({ text: t(user.lang, "nudge_none") });
      // @username уведомляет человека в Telegram; без username пишем просто имя
      const names = unanswered.map((u) => (u.username ? `@${u.username}` : u.first_name)).join(", ");
      await ctx.api.sendMessage(tr.chat_id, t(teamLang, "nudge_group", { when, names }), {
        reply_parameters:
          Number(tr.poll_message_id) > 0
            ? { message_id: Number(tr.poll_message_id), allow_sending_without_reply: true }
            : undefined,
      });
      return ctx.answerCallbackQuery({ text: t(user.lang, "nudge_sent") });
    }

    if (action === "call") {
      if (!tr.chat_id) return ctx.answerCallbackQuery({ text: t(user.lang, "schedule_no_group"), show_alert: true });
      await ctx.api.sendMessage(tr.chat_id, t(teamLang, "call_group", { missing, when }), {
        reply_parameters:
          Number(tr.poll_message_id) > 0
            ? { message_id: Number(tr.poll_message_id), allow_sending_without_reply: true }
            : undefined,
      });
      return ctx.answerCallbackQuery({ text: t(user.lang, "call_sent") });
    }

    // Текст, который организатор может переслать в другие чаты
    const contact = ctx.from.username ? `@${ctx.from.username}` : ctx.from.first_name;
    const invite = t(teamLang, "invite_text", {
      team: tr.team_name,
      when,
      // текст пересылают в другие чаты, поэтому ссылку на карту добавляем прямо в него
      place: tr.place || tr.map_url ? `, 📍 ${[tr.place, tr.map_url].filter(Boolean).join(" ")}` : "",
      missing,
      contact,
    });
    await ctx.api.sendMessage(ctx.from.id, t(user.lang, "invite_text_hint"));
    await ctx.api.sendMessage(ctx.from.id, invite);
    return ctx.answerCallbackQuery();
  });
}
