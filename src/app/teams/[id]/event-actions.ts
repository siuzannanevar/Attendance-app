"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { bot } from "@/bot";
import { sql } from "@/lib/db";
import { runTick } from "@/lib/tick";
import { getCurrentUser } from "@/lib/session";
import { normalizeMapUrl } from "@/lib/map-url";

// Ссылка на регистрацию проверяется так же, как ссылка на карту: только http/https с настоящим доменом
const normalizeRegistrationUrl = normalizeMapUrl;

// Только организатор команды
async function requireAdmin(teamId: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  if (!/^\d+$/.test(teamId)) redirect("/dashboard");
  const [team] = await sql`
    select tm.id, tm.timezone, m.role
    from teams tm join memberships m on m.team_id = tm.id
    where tm.id = ${teamId} and m.user_id = ${user.id}`;
  if (!team || team.role !== "admin") redirect("/dashboard");
  return { user, team };
}

function done(teamId: string, code: string): never {
  revalidatePath(`/teams/${teamId}`);
  redirect(`/teams/${teamId}?n=${code}`);
}

// ---------- Добавить турнир в календарь
export async function createEventAction(formData: FormData): Promise<void> {
  const teamId = String(formData.get("team") ?? "");
  const { user, team } = await requireAdmin(teamId);

  const title = String(formData.get("title") ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const place = String(formData.get("place") ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  const mapRaw = String(formData.get("map_url") ?? "").trim();
  const mapUrl = mapRaw ? normalizeMapUrl(mapRaw) : null;
  if (mapRaw && !mapUrl) done(teamId, "event_badmap");
  const regRaw = String(formData.get("registration_url") ?? "").trim();
  const regUrl = regRaw ? normalizeRegistrationUrl(regRaw) : null;
  if (regRaw && !regUrl) done(teamId, "event_badreg");
  // «Регистрация до» (в часовом поясе команды) и напоминание в группу (по умолчанию выключено)
  const regDate = String(formData.get("reg_date") ?? "");
  const regTimeRaw = String(formData.get("reg_time") ?? "") || "23:59";
  const remindRaw = String(formData.get("remind") ?? "");
  const remindHours = [6, 24, 48, 72].includes(Number(remindRaw)) ? Number(remindRaw) : null;
  if (regDate && (!/^\d{4}-\d{2}-\d{2}$/.test(regDate) || !/^\d{1,2}:\d{2}$/.test(regTimeRaw))) done(teamId, "format");
  if (remindHours && !regDate) done(teamId, "event_need_deadline");
  const description = String(formData.get("description") ?? "").replace(/\r\n/g, "\n").trim().slice(0, 1000);
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");

  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{1,2}:\d{2}$/.test(time)) {
    done(teamId, "format");
  }

  try {
    // дата и время задаются в часовом поясе команды
    await sql`
      insert into events (team_id, kind, title, starts_at, place, map_url, registration_url,
                          registration_deadline, remind_hours_before, description, created_by)
      values (${team.id}, 'tournament', ${title},
              ((${date}::date + ${time}::time) at time zone ${team.timezone}),
              ${place || null}, ${mapUrl}, ${regUrl},
              ${regDate ? sql`((${regDate}::date + ${regTimeRaw}::time) at time zone ${team.timezone})` : null},
              ${regDate ? remindHours : null}, ${description || null}, ${user.id})`;
  } catch (e) {
    console.error("createEvent:", e); // например, не выполнены миграции 017/018
    done(teamId, "err");
  }
  // Если время напоминания уже наступило, оно уйдёт в группу сразу
  try {
    await runTick(bot.api, teamId);
  } catch (e) {
    console.error("runTick after createEvent:", e);
  }
  done(teamId, "event_created");
}

// ---------- Включить / выключить напоминание в группу для турнира
export async function toggleEventReminderAction(formData: FormData): Promise<void> {
  const teamId = String(formData.get("team") ?? "");
  const eventId = String(formData.get("event") ?? "");
  const on = formData.get("on") === "1";
  const { team } = await requireAdmin(teamId);
  if (!/^\d+$/.test(eventId)) done(teamId, "err");

  // Результат считаем внутри try, а переходы на страницу (done) делаем снаружи
  let problem: string | null = null;
  try {
    const [ev] = await sql`
      select remind_hours_before, registration_deadline from events
      where id = ${eventId} and team_id = ${team.id}`;
    if (!ev) {
      problem = "err";
    } else if (!on) {
      await sql`update events set remind_hours_before = null where id = ${eventId} and team_id = ${team.id}`;
    } else if (!ev.registration_deadline) {
      problem = "event_need_deadline";
    } else if (new Date(ev.registration_deadline) <= new Date()) {
      problem = "event_deadline_past";
    } else {
      // по умолчанию за 1 день; если час напоминания уже выбирали при создании, оставляем его
      await sql`
        update events set remind_hours_before = ${ev.remind_hours_before ?? 24}, reminded_at = null
        where id = ${eventId} and team_id = ${team.id}`;
    }
  } catch (e) {
    console.error("toggleEventReminder:", e); // например, не выполнена миграция 018
    problem = "err";
  }
  if (problem) done(teamId, problem);
  if (on) {
    try {
      await runTick(bot.api, teamId); // если пора, напоминание уйдёт сразу
    } catch (e) {
      console.error("runTick after reminder toggle:", e);
    }
  }
  done(teamId, on ? "remind_on" : "remind_off");
}

// ---------- Удалить событие
export async function deleteEventAction(formData: FormData): Promise<void> {
  const teamId = String(formData.get("team") ?? "");
  const eventId = String(formData.get("event") ?? "");
  const { team } = await requireAdmin(teamId);
  if (!/^\d+$/.test(eventId)) done(teamId, "err");
  await sql`delete from events where id = ${eventId} and team_id = ${team.id}`;
  done(teamId, "event_deleted");
}
