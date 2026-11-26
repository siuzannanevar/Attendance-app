import { sql } from "@/lib/db";
import { wt } from "@/lib/web-i18n";
import { LOCALES, type Lang } from "@/bot/i18n";
import { saveAttendanceAction } from "./actions";

export const STATS_COUNTS = [12, 26, 52];

// Вкладка «Статистика» (только организатор): таблица игроки × прошедшие тренировки.
// В каждой клетке две отметки: «был» (✓) и «оплатил» (€). Пока отметки не сохранены,
// «был» подставляется из ответа «Иду».
export default async function StatsTab(props: {
  teamId: string;
  timezone: string;
  lang: Lang;
  count: number;
  base: string;
}) {
  const { teamId, timezone, lang, count, base } = props;

  let trainings: { id: string; starts_at: Date }[];
  let members: { id: string; first_name: string; plays: boolean }[];
  const saved = new Map<string, { attended: boolean; paid: boolean }>();
  const going = new Set<string>();

  try {
    trainings = (await sql`
      select id, starts_at from trainings
      where team_id = ${teamId} and starts_at <= now() and cancelled_at is null
      order by starts_at desc
      limit ${count}`) as unknown as typeof trainings;
    members = (await sql`
      select u.id, u.first_name, m.plays
      from memberships m join users u on u.id = m.user_id
      where m.team_id = ${teamId}
      order by u.first_name`) as unknown as typeof members;

    if (trainings.length > 0) {
      const ids = trainings.map((x) => String(x.id));
      const att = await sql`
        select training_id, user_id, attended, paid from attendance where training_id in ${sql(ids)}`;
      for (const r of att) saved.set(`${r.training_id}:${r.user_id}`, { attended: r.attended, paid: r.paid });
      const rs = await sql`
        select training_id, user_id from rsvps where training_id in ${sql(ids)} and status = 'going'`;
      for (const r of rs) going.add(`${r.training_id}:${r.user_id}`);
    }
  } catch (e) {
    console.error("StatsTab:", e); // скорее всего не выполнена миграция 015
    return <div className="notice notice-err">{wt(lang, "stats_not_ready")}</div>;
  }

  const cell = (tid: string, uid: string) => {
    const s = saved.get(`${tid}:${uid}`);
    return { att: s ? s.attended : going.has(`${tid}:${uid}`), paid: s ? s.paid : false };
  };

  // Игроки: те, кто играет, и любые другие, у кого есть отметки за показанный период
  const rows = members
    .map((m) => {
      let att = 0;
      let paid = 0;
      let debt = 0;
      for (const tr of trainings) {
        const c = cell(String(tr.id), String(m.id));
        if (c.att) att++;
        if (c.paid) paid++;
        if (c.att && !c.paid) debt++;
      }
      return { ...m, att, paid, debt };
    })
    .filter((m) => m.plays || m.att > 0 || m.paid > 0)
    .sort((a, b) => b.att - a.att || a.first_name.localeCompare(b.first_name));

  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALES[lang], { ...o, timeZone: timezone }).format(d);

  const nextCount = STATS_COUNTS.find((c) => c > count);

  return (
    <section className="section">
      <div className="section-head">
        <h2 className="section-title">{wt(lang, "stats_title")}</h2>
      </div>

      {trainings.length === 0 ? (
        <div className="empty">{wt(lang, "stats_empty")}</div>
      ) : (
        <>
          <p className="faint small">{wt(lang, "stats_hint")}</p>
          <div className="stats-legend">
            <span className="st-cb st-att"><span>✓</span></span> {wt(lang, "stats_legend_att")}
            <span className="st-cb st-paid"><span>€</span></span> {wt(lang, "stats_legend_paid")}
          </div>

          <form action={saveAttendanceAction}>
            <input type="hidden" name="team" value={teamId} />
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
                    <th title={wt(lang, "stats_col_att")}>{wt(lang, "stats_col_att")}</th>
                    <th title={wt(lang, "stats_col_paid")}>{wt(lang, "stats_col_paid")}</th>
                    <th title={wt(lang, "stats_debt_hint")}>{wt(lang, "stats_col_debt")}</th>
                    {trainings.map((tr) => (
                      <th key={tr.id} className="st-date">
                        <span className="st-wd">{fmt(tr.starts_at, { weekday: "short" })}</span>
                        <span>{fmt(tr.starts_at, { day: "2-digit", month: "2-digit" })}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((m) => (
                    <tr key={m.id}>
                      <td className="st-name">{m.first_name}</td>
                      <td className="st-num">{m.att}</td>
                      <td className="st-num">{m.paid}</td>
                      <td className={m.debt > 0 ? "st-num st-debt" : "st-num"}>{m.debt > 0 ? m.debt : "—"}</td>
                      {trainings.map((tr) => {
                        const c = cell(String(tr.id), String(m.id));
                        return (
                          <td key={tr.id} className="st-cell">
                            <label className="st-cb st-att" title={wt(lang, "stats_legend_att")}>
                              <input type="checkbox" name={`a:${tr.id}:${m.id}`} defaultChecked={c.att} />
                              <span>✓</span>
                            </label>
                            <label className="st-cb st-paid" title={wt(lang, "stats_legend_paid")}>
                              <input type="checkbox" name={`p:${tr.id}:${m.id}`} defaultChecked={c.paid} />
                              <span>€</span>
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
                    <td className="st-num">{rows.reduce((a, m) => a + m.att, 0)}</td>
                    <td className="st-num">{rows.reduce((a, m) => a + m.paid, 0)}</td>
                    <td className="st-num">{rows.reduce((a, m) => a + m.debt, 0) || "—"}</td>
                    {trainings.map((tr) => (
                      <td key={tr.id} className="st-num">
                        {rows.filter((m) => cell(String(tr.id), String(m.id)).att).length}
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
              {nextCount && (
                <a className="link small" href={`${base}?tab=stats&count=${nextCount}`}>
                  {wt(lang, "stats_more")}
                </a>
              )}
            </div>
            <p className="faint small">{wt(lang, "stats_shown", { n: trainings.length })}</p>
          </form>
        </>
      )}
    </section>
  );
}
