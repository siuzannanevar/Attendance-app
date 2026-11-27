import { sql } from "@/lib/db";
import { wt } from "@/lib/web-i18n";
import { LOCALES, type Lang } from "@/bot/i18n";
import { autoAttendance } from "@/lib/attendance";
import { saveAttendanceAction } from "./actions";

// Вкладка «Статистика» (только организатор): таблица участники × тренировки выбранного месяца.
// «Был» считается АВТОМАТИЧЕСКИ из ответов «Иду» (подтверждённое место; очередь не считается).
// Организатор может вручную исправить клетку — такие исправления хранятся отдельно и помечены точкой.
// Запасные игроки тоже в списке.

// Месяц в формате "YYYY-MM" в часовом поясе команды
export function monthOf(d: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: timezone, year: "numeric", month: "2-digit" }).formatToParts(d);
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  return `${y}-${m}`;
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function StatsTab(props: {
  teamId: string;
  timezone: string;
  lang: Lang;
  month: string; // "YYYY-MM"
  base: string;
}) {
  const { teamId, timezone, lang, month, base } = props;
  const currentMonth = monthOf(new Date(), timezone);

  let trainings: { id: string; starts_at: Date; needed_players: number | null }[];
  let members: { id: string; first_name: string; plays: boolean; reserve: boolean }[];
  const saved = new Map<string, boolean>(); // ручные исправления организатора
  let auto = new Set<string>(); // то, что получилось автоматически из ответов

  try {
    trainings = (await sql`
      select id, starts_at, needed_players from trainings
      where team_id = ${teamId} and starts_at <= now() and cancelled_at is null
        and to_char(starts_at at time zone ${timezone}, 'YYYY-MM') = ${month}
      order by starts_at asc`) as unknown as typeof trainings;
    members = (await sql`
      select u.id, u.first_name, m.plays, (m.reserve_order is not null) as reserve
      from memberships m join users u on u.id = m.user_id
      where m.team_id = ${teamId}
      order by u.first_name`) as unknown as typeof members;

    if (trainings.length > 0) {
      const ids = trainings.map((x) => String(x.id));
      const att = await sql`
        select training_id, user_id, attended from attendance where training_id in ${sql(ids)}`;
      for (const r of att) saved.set(`${r.training_id}:${r.user_id}`, r.attended);
      auto = await autoAttendance(trainings);
    }
  } catch (e) {
    console.error("StatsTab:", e); // скорее всего не выполнена миграция 015
    return <div className="notice notice-err">{wt(lang, "stats_not_ready")}</div>;
  }

  const was = (tid: string, uid: string) => {
    const s = saved.get(`${tid}:${uid}`);
    return s === undefined ? auto.has(`${tid}:${uid}`) : s;
  };

  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALES[lang], { ...o, timeZone: timezone }).format(d);
  const dayMonth = (d: Date) => fmt(d, { day: "2-digit", month: "2-digit" });

  // Участники: те, кто играет, все запасные, и любые другие, кто был на тренировках в этом месяце
  const rows = members
    .map((m) => {
      const attended = trainings.filter((tr) => was(String(tr.id), String(m.id)));
      return { ...m, att: attended.length, dates: attended.map((tr) => dayMonth(tr.starts_at)).join(", ") };
    })
    .filter((m) => m.plays || m.reserve || m.att > 0)
    .sort((a, b) => b.att - a.att || a.first_name.localeCompare(b.first_name));

  const [my, mm] = month.split("-").map(Number);
  const monthTitle = new Intl.DateTimeFormat(LOCALES[lang], { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(my, mm - 1, 1))
  );
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const hasNext = month < currentMonth;

  return (
    <section className="section">
      <div className="section-head">
        <h2 className="section-title">{wt(lang, "stats_title")}</h2>
      </div>

      <div className="cal-nav" style={{ marginBottom: 12 }}>
        <a className="cal-arrow" href={`${base}?tab=stats&month=${prev}`} aria-label="←">‹</a>
        <span className="cal-month" style={{ textTransform: "capitalize" }}>{monthTitle}</span>
        {hasNext ? (
          <a className="cal-arrow" href={`${base}?tab=stats&month=${next}`} aria-label="→">›</a>
        ) : (
          <span className="cal-arrow" aria-hidden="true" style={{ visibility: "hidden" }}>›</span>
        )}
      </div>

      {trainings.length === 0 ? (
        <div className="empty">{wt(lang, "stats_empty")}</div>
      ) : (
        <>
          <p className="faint small">{wt(lang, "stats_hint")}</p>

          <form action={saveAttendanceAction}>
            <input type="hidden" name="team" value={teamId} />
            <input type="hidden" name="month" value={month} />
            {trainings.map((tr) => (
              <input key={tr.id} type="hidden" name="tr" value={String(tr.id)} />
            ))}
            {rows.map((m) => (
              <input key={m.id} type="hidden" name="u" value={String(m.id)} />
            ))}

            <div className="stats-scroll card">
              <table className="stats-table">
                <thead>
                  <tr>
                    <th className="st-name">{wt(lang, "stats_col_player")}</th>
                    <th>{wt(lang, "stats_col_att")}</th>
                    <th className="st-dates">{wt(lang, "stats_col_dates")}</th>
                    {trainings.map((tr) => (
                      <th key={tr.id} className="st-date">
                        <span className="st-wd">{fmt(tr.starts_at, { weekday: "short" })}</span>
                        <span>{dayMonth(tr.starts_at)}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((m) => (
                    <tr key={m.id}>
                      <td className="st-name">
                        {m.first_name}
                        {m.reserve && <span className="st-reserve"> · {wt(lang, "stats_reserve")}</span>}
                      </td>
                      <td className="st-num">{m.att}</td>
                      <td className="st-dates">{m.dates || "—"}</td>
                      {trainings.map((tr) => (
                        <td key={tr.id} className={saved.has(`${tr.id}:${m.id}`) ? "st-cell st-manual" : "st-cell"}>
                          <label className="st-cb st-att" title={wt(lang, "stats_legend_att")}>
                            <input
                              type="checkbox"
                              name={`a:${tr.id}:${m.id}`}
                              defaultChecked={was(String(tr.id), String(m.id))}
                            />
                            <span>✓</span>
                          </label>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td className="st-name">{wt(lang, "stats_total")}</td>
                    <td className="st-num">{rows.reduce((a, m) => a + m.att, 0)}</td>
                    <td />
                    {trainings.map((tr) => (
                      <td key={tr.id} className="st-num">
                        {rows.filter((m) => was(String(tr.id), String(m.id))).length}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="form-actions" style={{ marginTop: 16 }}>
              <button type="submit" className="btn btn-primary">
                {wt(lang, "stats_save")}
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
