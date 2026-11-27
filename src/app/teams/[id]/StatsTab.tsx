import { sql } from "@/lib/db";
import { wt } from "@/lib/web-i18n";
import { LOCALES, type Lang } from "@/bot/i18n";
import { autoAttendanceByDay, todayIn } from "@/lib/attendance";
import { saveAttendanceAction } from "./actions";

// Вкладка «Статистика» (только организатор): таблица участники × дни тренировок выбранного месяца.
// Колонки — ТОЛЬКО дни, когда тренировка реально была (не отменена и уже началась).
// Организатор может вручную исправить клетку — такие клетки помечены точкой.
// Запасные игроки тоже в списке.

// Месяц "YYYY-MM" в часовом поясе команды
export function monthOf(d: Date, timezone: string): string {
  return todayIn(timezone, d).slice(0, 7);
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

const utcMs = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

export default async function StatsTab(props: {
  teamId: string;
  timezone: string;
  lang: Lang;
  month: string; // "YYYY-MM"
  base: string;
}) {
  const { teamId, timezone, lang, month, base } = props;
  const currentMonth = todayIn(timezone).slice(0, 7);

  // Все даты месяца
  const [my, mm] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(my, mm, 0)).getUTCDate();
  const allDays = Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);

  let members: { id: string; first_name: string; plays: boolean; reserve: boolean }[];
  const saved = new Map<string, boolean>(); // ручные исправления организатора, ключ "дата:id"
  let auto = new Set<string>(); // автоматически из ответов, ключ "дата:id"
  let trainingDays = new Set<string>(); // даты, когда была тренировка

  try {
    members = (await sql`
      select u.id, u.first_name, m.plays, (m.reserve_order is not null) as reserve
      from memberships m join users u on u.id = m.user_id
      where m.team_id = ${teamId}
      order by u.first_name`) as unknown as typeof members;
    const manual = await sql`
      select to_char(day, 'YYYY-MM-DD') as d, user_id, attended from attendance
      where team_id = ${teamId} and to_char(day, 'YYYY-MM') = ${month}`;
    for (const r of manual) saved.set(`${r.d}:${r.user_id}`, r.attended);
    const res = await autoAttendanceByDay(teamId, timezone, allDays);
    auto = res.auto;
    trainingDays = res.trainingDays;
  } catch (e) {
    console.error("StatsTab:", e); // скорее всего не выполнена миграция 016
    return <div className="notice notice-err">{wt(lang, "stats_not_ready")}</div>;
  }

  // Колонки — только дни реальных тренировок в этом месяце
  const cols = allDays.filter((d) => trainingDays.has(d));
  const pastCols = cols;

  const was = (day: string, uid: string) => {
    const s = saved.get(`${day}:${uid}`);
    return s === undefined ? auto.has(`${day}:${uid}`) : s;
  };

  const fmtUTC = (day: string, o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALES[lang], { ...o, timeZone: "UTC" }).format(new Date(utcMs(day)));
  const dayMonth = (day: string) => fmtUTC(day, { day: "2-digit", month: "2-digit" });

  // Участники: те, кто играет, все запасные, и любые другие, кто был на тренировках в этом месяце
  const rows = members
    .map((m) => {
      const attended = pastCols.filter((d) => was(d, String(m.id)));
      return { ...m, att: attended.length, dates: attended.map(dayMonth).join(", ") };
    })
    .filter((m) => m.plays || m.reserve || m.att > 0)
    .sort((a, b) => b.att - a.att || a.first_name.localeCompare(b.first_name));

  const monthTitle = fmtUTC(`${month}-01`, { month: "long", year: "numeric" });
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const hasNext = month < currentMonth;
  const totalVisits = rows.reduce((a, m) => a + m.att, 0);

  return (
    <section className="section">
      <div className="section-head">
        <h2 className="section-title">{wt(lang, "stats_title")}</h2>
      </div>

      <div className="cal-nav" style={{ marginBottom: 8 }}>
        <a className="cal-arrow" href={`${base}?tab=stats&month=${prev}`} aria-label="←">‹</a>
        <span className="cal-month" style={{ textTransform: "capitalize" }}>{monthTitle}</span>
        {hasNext ? (
          <a className="cal-arrow" href={`${base}?tab=stats&month=${next}`} aria-label="→">›</a>
        ) : (
          <span className="cal-arrow" aria-hidden="true" style={{ visibility: "hidden" }}>›</span>
        )}
      </div>
      <p className="muted small" style={{ textAlign: "center", margin: "0 0 14px" }}>
        {wt(lang, "stats_summary", { d: pastCols.length, n: totalVisits })}
      </p>

      {cols.length === 0 ? (
        <div className="empty">{wt(lang, "stats_empty")}</div>
      ) : (
        <>
          <p className="faint small">{wt(lang, "stats_hint")}</p>

          <form action={saveAttendanceAction}>
            <input type="hidden" name="team" value={teamId} />
            <input type="hidden" name="month" value={month} />
            {pastCols.map((d) => (
              <input key={d} type="hidden" name="d" value={d} />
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
                    {cols.map((d) => (
                      <th key={d} className="st-date">
                        <span className="st-wd">{fmtUTC(d, { weekday: "short" })}</span>
                        <span>{dayMonth(d)}</span>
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
                      {cols.map((d) => {
                        const cls = saved.has(`${d}:${m.id}`) ? "st-cell st-manual" : "st-cell";
                        return (
                          <td key={d} className={cls}>
                            <label className="st-cb st-att" title={wt(lang, "stats_legend_att")}>
                              <input
                                type="checkbox"
                                name={`a:${d}:${m.id}`}
                                defaultChecked={was(d, String(m.id))}
                              />
                              <span>✓</span>
                            </label>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td className="st-name">{wt(lang, "stats_total")}</td>
                    <td className="st-num">{totalVisits}</td>
                    <td />
                    {cols.map((d) => (
                      <td key={d} className="st-num">
                        {rows.filter((m) => was(d, String(m.id))).length}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>

            <p className="faint small st-legend-line">
              <span className="st-dot" /> {wt(lang, "stats_legend_manual")}
            </p>

            <div className="form-actions" style={{ marginTop: 12 }}>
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
