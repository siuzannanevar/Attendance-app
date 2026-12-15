import { InlineKeyboard } from "grammy";
import type { Api, Bot } from "grammy";
import { sql } from "@/lib/db";
import { ensureUser, tryDelete } from "./helpers";
import { t, type Lang } from "./i18n";
import { publishTraining, errorText } from "./trainings";
import { splitPlaceAndMap } from "@/lib/map-url";
import {
  DATE_RE,
  TEMPLATE_ARGS_RE,
  findTemplate,
  listTemplates,
  nextDateFor,
  saveTemplate,
  templateArgs,
  type Template,
} from "@/lib/templates";

// Заготовки разовых тренировок: /newtemplate (создать), /templates (список, удаление), /go (создать тренировку).
// Тренировку по заготовке создаёт та же функция publishTraining, что и /newtraining: опрос выглядит так же.

type Row = Record<string, any>;
const pad = (n: number) => String(n).padStart(2, "0");

async function adminTeams(userId: string): Promise<Row[]> {
  return sql`
    select tm.id, tm.name, tm.timezone, tm.language, tm.chat_id
    from teams tm join memberships m on m.team_id = tm.id
    where m.user_id = ${userId} and m.role = 'admin'
    order by tm.name`;
}

// «19:00 · 12 · Спортзал»
function details(tpl: { start_time: string; needed_players: number | null; place: string | null }): string {
  return [String(tpl.start_time).slice(0, 5), tpl.needed_players ? String(tpl.needed_players) : null, tpl.place]
    .filter(Boolean)
    .join(" · ");
}

// Сохраняет заготовку и возвращает текст ответа
async function runNewTemplate(team: Row, userId: string, lang: Lang, args: string): Promise<string> {
  const m = args.match(TEMPLATE_ARGS_RE);
  if (!m) return t(lang, "tpl_usage");
  const hour = Number(m[2]);
  const minute = Number(m[3]);
  if (hour > 23 || minute > 59) return t(lang, "schedule_bad_time");
  const need = Number(m[4]);
  const { place, mapUrl } = splitPlaceAndMap(m[5]); // после места можно добавить ссылку на карту
  const time = `${pad(hour)}:${pad(minute)}`;
  const name = m[1];

  const code = await saveTemplate(team.id, userId, { name, time, need, place, mapUrl });
  if (code !== "tpl_saved") return t(lang, "tpl_error");
  return t(lang, "tpl_saved", {
    name,
    details: details({ start_time: time, needed_players: need || null, place: place || null }),
  });
}

// Создаёт тренировку по заготовке. ok = опрос отправлен в группу.
async function launch(
  api: Api,
  team: Row,
  userId: string,
  tpl: Template,
  dateArg: string | undefined,
  lang: Lang
): Promise<{ ok: boolean; text: string }> {
  let day: number;
  let month: number;
  const d = dateArg?.match(DATE_RE);
  if (d) {
    day = Number(d[1]);
    month = Number(d[2]);
  } else {
    const next = await nextDateFor(team.id, tpl.name, String(tpl.start_time).slice(0, 5));
    if (!next) return { ok: false, text: t(lang, "go_needdate", { name: tpl.name }) };
    day = next.day;
    month = next.month;
  }
  const result = await publishTraining(api, team, userId, templateArgs(tpl, day, month));
  return result === "ok"
    ? { ok: true, text: t(lang, "training_published", { team: team.name }) }
    : { ok: false, text: errorText(lang, result, team.name) };
}

async function renderList(teamId: string | number, teamName: string, lang: Lang) {
  const tpls = await listTemplates(teamId);
  let text = t(lang, "tpl_list_title", { team: teamName }) + "\n\n";
  if (tpls.length === 0) {
    text += t(lang, "tpl_list_empty");
    return { text, keyboard: undefined as InlineKeyboard | undefined };
  }
  text += tpls.map((x, i) => `${i + 1}. ${x.name} — ${details(x)}`).join("\n") + "\n\n" + t(lang, "tpl_list_hint");
  const keyboard = new InlineKeyboard();
  for (const x of tpls) keyboard.text(`✖ ${x.name}`, `tpd:${x.id}`).row();
  return { text, keyboard };
}

export function registerTemplates(bot: Bot) {
  // ----- /newtemplate ИМЯ ЧЧ:ММ МЕСТ Место
  bot.command("newtemplate", async (ctx) => {
    const user = await ensureUser(ctx);
    if (ctx.chat.type !== "private") return ctx.reply(t(user.lang, "private_only"));

    const args = String(ctx.match).trim();
    if (!TEMPLATE_ARGS_RE.test(args)) return ctx.reply(t(user.lang, "tpl_usage"));

    const teams = await adminTeams(user.id);
    if (teams.length === 0) return ctx.reply(t(user.lang, "newtraining_no_admin_team"));

    if (teams.length > 1) {
      await sql`update users set pending_action = ${"newtemplate|" + args} where id = ${user.id}`;
      const kb = new InlineKeyboard();
      teams.forEach((x) => kb.text(x.name, `tt:${x.id}`).row());
      return ctx.reply(t(user.lang, "choose_team"), { reply_markup: kb });
    }
    return ctx.reply(await runNewTemplate(teams[0], user.id, user.lang, args));
  });

  // Выбор команды кнопкой (организатор в нескольких командах)
  bot.callbackQuery(/^tt:(\d+)$/, async (ctx) => {
    const teamId = (ctx.match as RegExpMatchArray)[1];
    const user = await ensureUser(ctx);
    const [u] = await sql`select pending_action from users where id = ${user.id}`;
    const pending = u?.pending_action ? String(u.pending_action) : "";
    if (!pending.startsWith("newtemplate|")) {
      return ctx.answerCallbackQuery({ text: t(user.lang, "newtraining_expired"), show_alert: true });
    }
    const team = (await adminTeams(user.id)).find((x) => String(x.id) === teamId);
    if (!team) return ctx.answerCallbackQuery({ text: t(user.lang, "not_organizer"), show_alert: true });

    const text = await runNewTemplate(team, user.id, user.lang, pending.slice("newtemplate|".length));
    await sql`update users set pending_action = null where id = ${user.id}`;
    try {
      await ctx.editMessageText(text);
    } catch (e) {
      console.error("editMessageText:", e);
    }
    return ctx.answerCallbackQuery();
  });

  // ----- /templates: список заготовок с кнопками удаления
  bot.command("templates", async (ctx) => {
    const user = await ensureUser(ctx);
    if (ctx.chat.type !== "private") return ctx.reply(t(user.lang, "private_only"));
    const teams = await adminTeams(user.id);
    if (teams.length === 0) return ctx.reply(t(user.lang, "newtraining_no_admin_team"));
    for (const tm of teams) {
      const { text, keyboard } = await renderList(tm.id, tm.name, user.lang);
      await ctx.reply(text, keyboard ? { reply_markup: keyboard } : undefined);
    }
  });

  bot.callbackQuery(/^tpd:(\d+)$/, async (ctx) => {
    const id = (ctx.match as RegExpMatchArray)[1];
    const user = await ensureUser(ctx);
    const [x] = await sql`
      select tp.id, tp.team_id, tm.name as team_name
      from training_templates tp
      join teams tm on tm.id = tp.team_id
      join memberships m on m.team_id = tp.team_id
      where tp.id = ${id} and m.user_id = ${user.id} and m.role = 'admin'`;
    if (!x) return ctx.answerCallbackQuery({ text: t(user.lang, "not_organizer"), show_alert: true });

    await sql`delete from training_templates where id = ${id}`;
    const { text, keyboard } = await renderList(x.team_id, x.team_name, user.lang);
    try {
      await ctx.editMessageText(text, keyboard ? { reply_markup: keyboard } : undefined);
    } catch (e) {
      console.error("editMessageText:", e);
    }
    return ctx.answerCallbackQuery({ text: t(user.lang, "tpl_deleted") });
  });

  // ----- /go ИМЯ [ДД.ММ]: создать тренировку по заготовке
  bot.command("go", async (ctx) => {
    const user = await ensureUser(ctx);
    const parts = String(ctx.match).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0 || parts.length > 2 || (parts[1] && !DATE_RE.test(parts[1]))) {
      return ctx.reply(t(user.lang, "go_usage"));
    }
    const [name, dateArg] = parts;

    // --- В группе: команда определяется по группе, убираем сообщение-команду
    if (ctx.chat.type !== "private") {
      const [team] = await sql`
        select tm.id, tm.name, tm.timezone, tm.language, tm.chat_id
        from teams tm join memberships m on m.team_id = tm.id
        where tm.chat_id = ${ctx.chat.id} and m.user_id = ${user.id} and m.role = 'admin'`;
      if (!team) return ctx.reply(t(user.lang, "newtraining_notlinked"));
      const tpl = await findTemplate(team.id, name);
      if (!tpl) {
        await ctx.reply(t(user.lang, "go_notfound", { name }));
        return tryDelete(ctx);
      }
      const res = await launch(ctx.api, team, user.id, tpl, dateArg, user.lang);
      if (!res.ok) await ctx.reply(res.text); // при успехе опрос в группе сам всё показывает
      return tryDelete(ctx);
    }

    // --- В личном чате: ищем заготовку во всех командах, где вы организатор
    const teams = await adminTeams(user.id);
    if (teams.length === 0) return ctx.reply(t(user.lang, "newtraining_no_admin_team"));
    const found: { team: Row; tpl: Template }[] = [];
    for (const tm of teams) {
      const tpl = await findTemplate(tm.id, name);
      if (tpl) found.push({ team: tm, tpl });
    }
    if (found.length === 0) return ctx.reply(t(user.lang, "go_notfound", { name }));

    if (found.length > 1) {
      const kb = new InlineKeyboard();
      for (const f of found) kb.text(f.team.name, `tg:${f.tpl.id}:${dateArg ?? "-"}`).row();
      return ctx.reply(t(user.lang, "newtraining_choose_team"), { reply_markup: kb });
    }
    const res = await launch(ctx.api, found[0].team, user.id, found[0].tpl, dateArg, user.lang);
    return ctx.reply(res.text);
  });

  // Выбор команды кнопкой для /go
  bot.callbackQuery(/^tg:(\d+):(-|\d{1,2}\.\d{1,2})$/, async (ctx) => {
    const [, tplId, dateRaw] = ctx.match as RegExpMatchArray;
    const user = await ensureUser(ctx);
    const [x] = await sql`
      select tp.id, tp.team_id, tp.name, tp.start_time, tp.place, tp.map_url, tp.needed_players,
             tm.name as team_name, tm.timezone, tm.language, tm.chat_id
      from training_templates tp
      join teams tm on tm.id = tp.team_id
      join memberships m on m.team_id = tp.team_id
      where tp.id = ${tplId} and m.user_id = ${user.id} and m.role = 'admin'`;
    if (!x) return ctx.answerCallbackQuery({ text: t(user.lang, "not_organizer"), show_alert: true });

    const team = { id: x.team_id, name: x.team_name, timezone: x.timezone, language: x.language, chat_id: x.chat_id };
    const res = await launch(ctx.api, team, user.id, x as unknown as Template, dateRaw === "-" ? undefined : dateRaw, user.lang);
    try {
      await ctx.editMessageText(res.text);
    } catch (e) {
      console.error("editMessageText:", e);
    }
    return ctx.answerCallbackQuery();
  });
}
