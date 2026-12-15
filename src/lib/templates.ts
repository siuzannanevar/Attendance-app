import { sql } from "@/lib/db";
import { parseWeekdays } from "@/bot/format";

// Заготовки разовых тренировок (таблица training_templates, миграция 019).
// Общий код для бота (/newtemplate, /templates, /go) и сайта.

// Имя: одно слово до 20 символов (буквы любого языка, цифры, «-» и «_»)
export const TEMPLATE_NAME_RE = /^[\p{L}\d_-]{1,20}$/u;
// «ср 19:00 12 Место [ссылка на карту]»
export const TEMPLATE_ARGS_RE = /^([\p{L}\d_-]{1,20})\s+(\d{1,2}):(\d{2})\s+(\d{1,3})\s*(.*)$/u;
// «25.12»
export const DATE_RE = /^(\d{1,2})\.(\d{1,2})$/;

export type Template = {
  id: string;
  team_id: string;
  name: string;
  start_time: string; // «19:00:00»
  place: string | null;
  map_url: string | null;
  needed_players: number | null;
};

export async function listTemplates(teamId: string | number): Promise<Template[]> {
  const rows = await sql`
    select id, team_id, name, start_time, place, map_url, needed_players
    from training_templates
    where team_id = ${teamId}
    order by name_key`;
  return rows as unknown as Template[];
}

export async function findTemplate(teamId: string | number, name: string): Promise<Template | null> {
  const [r] = await sql`
    select id, team_id, name, start_time, place, map_url, needed_players
    from training_templates
    where team_id = ${teamId} and name_key = ${name.toLowerCase()}`;
  return (r as unknown as Template) ?? null;
}

export type TemplateFields = {
  name: string;
  time: string; // «19:00»
  need: number; // 0 = без ограничения
  place: string;
  mapUrl: string | null; // уже проверенная ссылка
};

// Создаёт заготовку или обновляет ту, что уже есть с таким именем. Возвращает код: tpl_saved или tpl_badname.
export async function saveTemplate(
  teamId: string | number,
  userId: string | number,
  f: TemplateFields
): Promise<"tpl_saved" | "tpl_badname"> {
  if (!TEMPLATE_NAME_RE.test(f.name)) return "tpl_badname";
  const need = Math.max(0, Math.min(999, Math.trunc(f.need) || 0));
  const place = f.place.replace(/\s+/g, " ").trim().slice(0, 100);
  await sql`
    insert into training_templates (team_id, name, name_key, start_time, place, map_url, needed_players, created_by)
    values (${teamId}, ${f.name}, ${f.name.toLowerCase()}, ${f.time}::time, ${place || null}, ${f.mapUrl},
            ${need || null}, ${userId})
    on conflict (team_id, name_key) do update set
      name = excluded.name, start_time = excluded.start_time, place = excluded.place,
      map_url = excluded.map_url, needed_players = excluded.needed_players`;
  return "tpl_saved";
}

// Если имя заготовки — день недели («ср», «fri»), то дата по умолчанию — ближайший такой день,
// когда время заготовки ещё не прошло (в часовом поясе команды). Иначе null: дату нужно указать.
export async function nextDateFor(
  teamId: string | number,
  name: string,
  time: string
): Promise<{ day: number; month: number } | null> {
  const p = parseWeekdays(name);
  if (!("days" in p) || p.days.length !== 1) return null;
  const [r] = await sql`
    select to_char(x.d, 'DD') as dd, to_char(x.d, 'MM') as mm
    from teams tm
    cross join generate_series(0, 7) as g(n)
    cross join lateral (select ((now() at time zone tm.timezone)::date + g.n) as d) x
    where tm.id = ${teamId}
      and extract(isodow from x.d) = ${p.days[0]}::int
      and ((x.d + ${time}::time) at time zone tm.timezone) > now()
    order by x.d
    limit 1`;
  return r ? { day: Number(r.dd), month: Number(r.mm) } : null;
}

// Строка в том же формате, что и у /newtraining: «25.12 19:00 12 Место ссылка» (её разберёт publishTraining)
export function templateArgs(tpl: Template, day: number, month: number): string {
  const time = String(tpl.start_time).slice(0, 5);
  return `${day}.${month} ${time} ${tpl.needed_players ?? 0} ${tpl.place ?? ""} ${tpl.map_url ?? ""}`;
}
