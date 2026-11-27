-- Этап 15: учёт посещаемости (вкладка «Статистика» на сайте, видна организаторам).
-- Одна строка = один участник (в том числе запасной) на одной прошедшей тренировке:
-- Посещаемость считается автоматически из ответов «Иду» (подтверждённое место). Эта таблица хранит
-- только РУЧНЫЕ исправления организатора: attended = true/false перекрывает автоматику.
create table attendance (
  training_id bigint not null references trainings(id) on delete cascade,
  user_id bigint not null references users(id) on delete cascade,
  attended boolean not null default false,
  marked_by bigint references users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (training_id, user_id)
);

create index attendance_user_idx on attendance (user_id);
