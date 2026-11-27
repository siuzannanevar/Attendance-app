-- Этап 16: посещаемость хранится по ДАТАМ (а не по тренировкам в боте), чтобы можно было
-- вести статистику и за даты, когда бота ещё не было.
-- Автоматически «был» считается из ответов «Иду»; эта таблица хранит только РУЧНЫЕ исправления организатора.
-- Заменяет таблицу из 015 (там были только тестовые отметки).
drop table if exists attendance;

create table attendance (
  team_id bigint not null references teams(id) on delete cascade,
  day date not null,                      -- дата тренировки в часовом поясе команды
  user_id bigint not null references users(id) on delete cascade,
  attended boolean not null,              -- true/false перекрывает автоматику
  marked_by bigint references users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (team_id, day, user_id)
);

create index attendance_user_idx on attendance (user_id);
