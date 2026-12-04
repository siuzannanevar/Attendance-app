-- Напоминание в группу об окончании регистрации на турнир. По умолчанию выключено:
-- организатор включает его отдельно для конкретного турнира.
--   registration_deadline — до какого времени можно зарегистрироваться;
--   remind_hours_before   — за сколько часов до конца регистрации напомнить (пусто = не напоминать);
--   reminded_at           — когда напоминание уже было отправлено (чтобы не отправлять дважды).
alter table events add column registration_deadline timestamptz;
alter table events add column remind_hours_before int check (remind_hours_before between 1 and 336);
alter table events add column reminded_at timestamptz;
