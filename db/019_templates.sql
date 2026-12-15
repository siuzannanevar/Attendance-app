-- Заготовки разовых тренировок: сохранённые время, число игроков и место.
-- Организатор создаёт заготовку один раз, потом запускает её одной командой в боте (/go ИМЯ)
-- или кнопкой «Создать из заготовки» на сайте: нужно указать только дату.
--   name      — имя как ввёл организатор (показываем как есть);
--   name_key  — то же имя в нижнем регистре: по нему ищем и следим, чтобы имена в команде не повторялись.
create table training_templates (
  id bigserial primary key,
  team_id bigint not null references teams(id) on delete cascade,
  name text not null,
  name_key text not null,
  start_time time not null,
  place text,
  map_url text,
  needed_players int,
  created_by bigint references users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (team_id, name_key)
);
