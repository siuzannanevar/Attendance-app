-- Этап 15: учёт посещаемости и оплаты (вкладка «Статистика» на сайте, видна организаторам).
-- Одна строка = один игрок на одной прошедшей тренировке:
--   attended — реально был на тренировке (организатор отмечает сам; пока не отмечено, на сайте
--              подставляется ответ «Иду»), paid — заплатил за эту тренировку.
-- Игрок может заплатить после тренировки: отметку «оплатил» можно поставить позже, в любой день.
create table attendance (
  training_id bigint not null references trainings(id) on delete cascade,
  user_id bigint not null references users(id) on delete cascade,
  attended boolean not null default false,
  paid boolean not null default false,
  marked_by bigint references users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (training_id, user_id)
);

create index attendance_user_idx on attendance (user_id);
