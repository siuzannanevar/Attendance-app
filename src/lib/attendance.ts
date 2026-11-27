import { sql } from "@/lib/db";
import { loadSeatsMany, splitSeats } from "@/lib/seats";

// Автоматическая посещаемость: «был» = у участника было подтверждённое место на тренировке,
// то есть он ответил «Иду» и вошёл в первые N мест (N = число мест). Очередь и гости не считаются.
// Ключ набора: "<id тренировки>:<id участника>".
export async function autoAttendance(
  trainings: { id: string | number; needed_players: number | null }[]
): Promise<Set<string>> {
  const out = new Set<string>();
  if (trainings.length === 0) return out;
  const seatsBy = await loadSeatsMany(trainings.map((t) => t.id));
  for (const tr of trainings) {
    const cap = tr.needed_players ? Number(tr.needed_players) : 0; // 0 = мест без ограничения
    const { confirmed } = splitSeats(seatsBy[String(tr.id)] ?? [], cap);
    for (const s of confirmed) if (s.guestId === null) out.add(`${tr.id}:${s.hostId}`);
  }
  return out;
}

// То же по датам ("YYYY-MM-DD" в часовом поясе команды). Учитываются только уже начавшиеся,
// не отменённые тренировки. Если в один день две тренировки — «был», если был хотя бы на одной.
//  auto         — ключи "<дата>:<id участника>"
//  trainingDays — даты, на которые в боте была тренировка
export async function autoAttendanceByDay(teamId: string, timezone: string, days: string[]) {
  const auto = new Set<string>();
  const trainingDays = new Set<string>();
  if (days.length === 0) return { auto, trainingDays };

  const trs = await sql`
    select id, needed_players, to_char(starts_at at time zone ${timezone}, 'YYYY-MM-DD') as day
    from trainings
    where team_id = ${teamId} and cancelled_at is null and starts_at <= now()
      and to_char(starts_at at time zone ${timezone}, 'YYYY-MM-DD') in ${sql(days)}`;

  const dayOf = new Map<string, string>();
  for (const r of trs) {
    dayOf.set(String(r.id), String(r.day));
    trainingDays.add(String(r.day));
  }
  const byTraining = await autoAttendance(
    trs.map((r) => ({ id: String(r.id), needed_players: r.needed_players as number | null }))
  );
  for (const key of byTraining) {
    const [tid, uid] = key.split(":");
    const day = dayOf.get(tid);
    if (day) auto.add(`${day}:${uid}`);
  }
  return { auto, trainingDays };
}

// Дата "YYYY-MM-DD" (по умолчанию сегодняшняя) в часовом поясе команды
export function todayIn(timezone: string, at: Date = new Date()): string {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(at);
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return `${g("year")}-${g("month")}-${g("day")}`;
}
