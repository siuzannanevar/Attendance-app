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
