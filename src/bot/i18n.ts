// Все тексты бота на трёх языках. Чтобы изменить формулировку — правьте здесь.
// В {фигурных скобках} подставляются значения.

export type Lang = "et" | "ru" | "en";
export const LANGS: Lang[] = ["et", "ru", "en"];

export const LANG_NAMES: Record<Lang, string> = { et: "Eesti", ru: "Русский", en: "English" };
export const LOCALES: Record<Lang, string> = { et: "et-EE", ru: "ru-RU", en: "en-GB" };

export function isLang(x: unknown): x is Lang {
  return typeof x === "string" && (LANGS as string[]).includes(x);
}

// Язык по умолчанию — язык интерфейса Telegram у пользователя
export function pickLang(code?: string | null): Lang {
  const c = (code ?? "").toLowerCase();
  if (c.startsWith("ru")) return "ru";
  if (c.startsWith("et")) return "et";
  return "en";
}

const ru = {
  help:
    "Привет! Я помогаю командам собирать ответы на тренировки.\n" +
    "\n" +
    "В личном чате со мной:\n" +
    "/newteam Название — создать команду\n" +
    "/join КОД — вступить в команду по коду\n" +
    "/invite — ссылка-приглашение для игроков (её можно отправить в группу)\n" +
    "/newschedule ДНИ ЧЧ:ММ МЕСТ Место — регулярные тренировки (опросы и напоминания приходят сами)\n" +
    "/schedule — расписание\n" +
    "/timing ОПРОС НАПОМИНАНИЕ — за сколько часов публиковать (по умолчанию 48 и 24)\n" +
    "/newtraining ДД.ММ ЧЧ:ММ МЕСТ Место — разовая тренировка\n" +
    "/newtemplate ИМЯ ЧЧ:ММ МЕСТ Место — сохранить заготовку тренировки\n" +
    "/templates — заготовки (список, удаление)\n" +
    "/go ИМЯ [ДД.ММ] — создать тренировку по заготовке\n" +
    "/canceltraining — отменить тренировку\n" +
    "/reserve — запасные игроки (список и код)\n" +
    "/login — ссылка для входа на сайт\n" +
    "/members — участники команды (удалить, не считать себя)\n" +
    "/leave — выйти из команды\n" +
    "/myteams — мои команды\n" +
    "/language — выбрать язык\n" +
    "\n" +
    "В группе команды (один раз, для организатора):\n" +
    "/linkgroup — привязать группу к команде\n" +
    "/language — язык сообщений группы",

  newteam_private: "Команду лучше создавать в личном чате со мной.",
  newteam_usage: "Напишите название: /newteam Волейбол колледж",
  newteam_name_taken: "Название «{name}» уже занято. Выберите другое: /newteam Новое название",
  team_created:
    "Команда «{name}» создана, вы организатор.\nСсылка-приглашение для игроков: {link}\nИли код: {code}\n\n" +
    "Отправьте ссылку в группу команды: игроки нажмут на неё и сразу вступят. Код тоже работает: /join {code} в личном чате со мной.",

  join_private: "Код лучше отправлять мне в личные сообщения, чтобы его не видела вся группа.",
  join_usage: "Напишите код: /join ABC234",
  join_bad: "Код не найден или отозван.",
  joined: "Вы в команде «{name}».",
  start_new:
    "Привет! Я собираю ответы на тренировки.\n\nЧтобы вступить в команду, отправьте мне код от организатора (например, ABC234) или нажмите на ссылку-приглашение в группе.\n\nХотите создать свою команду? Напишите /newteam Название",
  start_member:
    "Привет! Вы в командах:\n{teams}\n\nОтвечать на тренировки можно кнопками в группе. Чтобы вступить в другую команду, отправьте мне её код.\n\n/myteams — мои команды · /login — вход на сайт · /leave — выйти из команды · /language — язык",
  invite_title:
    "Ссылки-приглашения. Отправьте ссылку в группу команды: игроки нажмут на неё и сразу вступят.",
  invite_item: "«{team}»\n{link}\nКод: {code}",

  no_teams: "Вы пока не состоите ни в одной команде.",
  role_admin: "организатор",
  role_player: "участник",

  linkgroup_private: "Эту команду нужно написать в группе, которую вы хотите привязать.",
  linkgroup_no_team:
    "Команда, где вы организатор, не найдена. Проверьте название или создайте команду: /newteam в личном чате со мной.",
  linkgroup_many: "У вас несколько команд. Укажите название: /linkgroup Название\n{list}",
  linkgroup_fail: "Не получилось привязать: возможно, эта группа уже привязана к другой команде.",
  linkgroup_ok:
    "Группа привязана к команде «{name}». Теперь организатор может создавать тренировки: /newtraining",

  newtraining_notlinked:
    "Эта группа не привязана к команде, или вы не организатор этой команды. Привязка: /linkgroup",
  newtraining_format:
    "Формат: /newtraining ДД.ММ ЧЧ:ММ МЕСТ Место\nПример: /newtraining 15.10 19:00 12 Спортзал колледжа\nСсылку на карту (Google Maps и т.п.) можно добавить в конце: под опросом появится кнопка «Открыть на карте».\n\nМЕСТ — сколько игроков нужно на тренировку. Столько человек получат места, остальные встанут в очередь. Если идёт меньше, бот предупредит вас и позовёт запасных. 0 — без ограничения.",
  newtraining_baddate: "Похоже, дата или время указаны неверно. Пример: 15.10 19:00",
  newtraining_nodate: "Не получилось определить дату. Пример: 15.10 19:00",
  newtraining_no_admin_team: "Вы не организатор ни одной команды. Создайте команду: /newteam",
  newtraining_group_missing:
    "Группа команды «{team}» ещё не привязана. Добавьте бота в группу команды и отправьте там /linkgroup",
  newtraining_choose_team: "Для какой команды создать тренировку?",
  newtraining_expired: "Черновик тренировки устарел. Отправьте /newtraining ещё раз.",
  training_published: "Готово: опрос о тренировке отправлен в группу команды «{team}».",
  newtraining_post_failed:
    "Не получилось отправить опрос в группу. Проверьте, что бот добавлен в группу и может писать сообщения.",

  poll_title: "{team}: тренировка",
  poll_going: "Идут ({count}):",
  poll_not_going: "Не идут: {n}",
  poll_no_answer: "Не ответили: {n}",
  btn_going: "Иду",
  btn_not_going: "Не иду",

  cb_not_found: "Тренировка не найдена.",
  cb_past: "Эта тренировка уже прошла.",
  cb_not_member:
    "Сначала вступите в команду: откройте бота в личных сообщениях и отправьте /join КОД",
  cb_already: "Ваш ответ уже записан.",
  cb_saved_going: "Ответ записан: иду",
  cb_saved_not_going: "Ответ записан: не иду",

  private_only: "Эту команду нужно писать мне в личные сообщения.",
  not_organizer: "Это действие доступно только организатору команды.",
  choose_team: "Для какой команды?",

  schedule_usage:
    "Формат: /newschedule ДНИ ЧЧ:ММ МЕСТ Место\nПример: /newschedule ср,пт 19:00 12 Спортзал колледжа\nСсылку на карту можно добавить в конце после места.\nДни: пн, вт, ср, чт, пт, сб, вс (или цифры 1–7)\nЧерез неделю: добавьте /2 к дням, например пт/2 (раз в 3 недели — /3, раз в 4 — /4). Чтобы начать со следующей недели, добавьте + в конце дней: пт+ (каждую неделю) или пт/2+ (раз в 2 недели)\n\nМЕСТ — сколько игроков нужно на тренировку. Столько человек получат места, остальные встанут в очередь. Если идёт меньше, бот предупредит вас и позовёт запасных. 0 — без ограничения.",
  schedule_bad_day:
    "Не понимаю день недели «{day}». Используйте: пн, вт, ср, чт, пт, сб, вс или цифры 1–7.",
  schedule_bad_time: "Время указано неверно. Пример: 19:00",
  schedule_added:
    "Расписание добавлено: {slots}.\nОпрос приходит в группу за {poll} ч до тренировки, напоминание — за {remind} ч.\nПосмотреть и изменить: /schedule",
  schedule_no_group:
    "Группа команды ещё не привязана, поэтому опросы пока не будут публиковаться. Добавьте бота в группу и отправьте там /linkgroup.",
  schedule_timing_line: "Опрос: за {poll} ч до тренировки · напоминание: за {remind} ч",
  schedule_empty: "Расписания пока нет. Добавьте: /newschedule",
  slot_deleted: "Удалено",
  every_n_weeks: "раз в {n} нед.",
  schedule_first: "Ближайшая тренировка: {when}",

  timing_usage:
    "Формат: /timing ОПРОС НАПОМИНАНИЕ (в часах до тренировки)\nПример: /timing 48 24 — опрос за 48 ч, напоминание за 24 ч",
  timing_bad:
    "Числа должны быть от 1 до 336, и опрос должен идти раньше напоминания (первое число не меньше второго).",
  timing_saved: "Сохранено для «{team}»: опрос за {poll} ч, напоминание за {remind} ч до тренировки.",

  reminder_group:
    "Скоро тренировка: {when}.\nПока идут: {count}.\nЕщё не ответили: {names}\nПожалуйста, нажмите кнопку в опросе.",
  alert_shortage:
    "{team}: на тренировку {when} пока идут {going} из {needed}. Не хватает: {missing}.",
  alert_unanswered: "Ещё не ответили: {names}.",
  org_full: "✅ {team}: на тренировку {when} набралось нужное число игроков: {count}.",
  cancel_choose: "Какую тренировку отменить?",
  cancel_none: "Нет ближайших тренировок, которые можно отменить.",
  cancel_confirm: "Отменить тренировку {when} ({team})? В группу уйдёт сообщение об отмене.",
  cancel_yes: "Да, отменить",
  cancel_gone: "Эта тренировка уже отменена или прошла.",
  reserve_title: "Запасные команды «{team}»",
  reserve_empty: "Пока никого нет.",
  reserve_list_intro: "Очередь (бот спрашивает сверху вниз):",
  reserve_code:
    "Ссылка для запасных: {link}\nИли код: {code} (/join {code} в личке с ботом)\nДобавлять их в группу не нужно. Если игроков не хватает, бот сам напишет им лично: «Сможете прийти?». Кнопки ⬆ поднимают человека в очереди, ✖ убирают из запасных.",
  reserve_choose_team: "Для какой команды?",
  reserve_joined: "Вы в запасных команды «{name}». Если игроков не хватит, бот напишет вам лично.",
  reserve_ask: "Не хватает игроков на тренировку {when} ({team}). Сможете прийти?",
  reserve_org_asked: "Не хватает игроков на тренировку {when} ({team}). Запрос отправлен запасным: {names}.",
  btn_call: "Позвать ещё в группе",
  event_reg_reminder: "⏰ Скоро закончится регистрация на турнир «{title}»: до {deadline}.\nСам турнир: {when}.",
  btn_register: "Зарегистрироваться",
  btn_invite_text: "Текст для приглашения",
  btn_map: "📍 Открыть на карте",
  call_group:
    "Нужно ещё игроков: {missing}! Тренировка {when}. Нажмите «Иду» в опросе выше или позовите друга.",
  call_sent: "Отправлено в группу.",
  call_enough: "Игроков уже достаточно.",
  tpl_usage:
    "Формат: /newtemplate ИМЯ ЧЧ:ММ МЕСТ Место\nПример: /newtemplate ср 19:00 12 Спортзал колледжа\n\nЗаготовка — это сохранённые время, число игроков и место для разовых тренировок. Потом тренировку можно создать одной командой: /go ср\n\nИмя — одно слово до 20 символов (буквы, цифры, - и _). Если имя — день недели (ср, пт…), то /go без даты берёт ближайший такой день. Заготовка с тем же именем будет обновлена.\nМЕСТ — сколько игроков нужно: столько получат места, остальные встанут в очередь; 0 — без ограничения. Ссылку на карту можно добавить в конце после места.",
  tpl_saved: "Заготовка «{name}» сохранена: {details}.\nСоздать тренировку: /go {name} (или с датой: /go {name} ДД.ММ).",
  tpl_error: "Не получилось сохранить заготовку. Проверьте данные и попробуйте ещё раз.",
  tpl_list_title: "Заготовки команды «{team}»",
  tpl_list_empty: "Заготовок пока нет. Создать: /newtemplate ср 19:00 12 Спортзал",
  tpl_list_hint: "Создать тренировку: /go ИМЯ [ДД.ММ]. Если имя — день недели (ср, пт…), дату можно не указывать. Кнопка ✖ удаляет заготовку.",
  tpl_deleted: "Заготовка удалена.",
  go_usage:
    "Формат: /go ИМЯ [ДД.ММ]\nПримеры:\n/go ср — опрос на ближайшую среду по заготовке «ср»\n/go игра 25.12 — опрос на 25.12 по заготовке «игра»\nЗаготовки: /templates, создать: /newtemplate",
  go_notfound: "Заготовки «{name}» нет. Список заготовок: /templates",
  go_needdate: "Для заготовки «{name}» нужна дата: /go {name} ДД.ММ",
  btn_nudge: "Напомнить неответившим",
  nudge_group:
    "⏰ Напоминание о тренировке {when}.\nЕщё не ответили: {names}.\nПожалуйста, нажмите «Иду» или «Не иду» в опросе выше. Места получают те, кто ответил первым: если не ответите, место может занять кто-то другой.",
  nudge_sent: "Напоминание отправлено в группу.",
  nudge_none: "Все уже ответили.",
  invite_text:
    "{team}: ищем игроков на тренировку {when}{place}. Нужно ещё {missing}. Пишите: {contact}",
  invite_text_hint: "Перешлите это сообщение в другие чаты:",

  members_not_playing: " · не играет",
  btn_play_off: "Я не играю — не считать меня",
  btn_play_on: "Я играю — считать меня",
  play_saved_on: "Теперь вы учитываетесь в счётчике.",
  play_saved_off: "Вас больше не считают среди неответивших.",
  member_removed: "Удалено: {name}",
  cannot_remove_self: "Себя удалить нельзя. Чтобы выйти из команды, используйте /leave",
  you_were_removed: "Организатор удалил вас из команды «{team}».",
  leave_choose: "Из какой команды выйти?",
  leave_confirm: "Выйти из команды «{team}»? Ваши ответы на будущие тренировки будут удалены.",
  btn_yes_leave: "Да, выйти",
  btn_cancel: "Отмена",
  leave_done: "Вы вышли из команды «{team}».",
  leave_last_admin: "Вы единственный организатор этой команды, поэтому выйти нельзя.",
  leave_cancelled: "Отменено.",

  members_hint: "— назначить организатором, — снять роль, — удалить из команды.",
  owner_only: "Менять роль и удалять организаторов может только создатель команды.",
  promoted: "{name} теперь организатор.",
  demoted: "{name} больше не организатор.",
  you_are_organizer:
    "Вас назначили организатором команды «{team}». Теперь вам доступны /newtraining, /newschedule, /members и другие команды организатора.",
  you_not_organizer: "Вы больше не организатор команды «{team}».",

  login_link_text:
    "Откройте сайт. Кнопка «в Telegram» входит автоматически, а ссылка для браузера работает один раз и действует 10 минут.",
  btn_open_app: "Открыть в Telegram",
  btn_open_site: "Открыть в браузере",
  login_confirm_text:
    "Подтвердите вход на сайт в браузере. Если вы этого не запрашивали, просто проигнорируйте это сообщение.",
  btn_login_confirm: "Да, войти",
  login_confirmed: "Готово! Вернитесь в браузер: вход выполнится автоматически.",

  cb_cancelled: "Эта тренировка отменена.",
  training_cancelled: "Тренировка {when} отменена.",

  btn_later: "Отвечу позже",
  poll_waitlist: "В очереди ({n}):",
  poll_free: "Свободных мест: {n}",
  poll_later: "Ответят позже: {n}",
  cb_in_queue: "Мест нет, вы в очереди: №{n}",
  cb_saved_later: "Напомню через час",
  promoted_dm: "Освободилось место! Вы идёте на тренировку {when} ({team}).",
  org_left: "{name} больше не идёт на тренировку {when}. Идут: {count}.",
  org_free: "Свободных мест: {free}.",
  org_promoted: "Из очереди занял место: {names}.",
  later_reminder: "Вы просили напомнить про тренировку. Вот что сейчас:",

  btn_guests: "Иду с кем-то",
  btn_no_names: "Без имён",
  guest_unnamed: "Гость",
  poll_guest: "{name} (гость от {host})",
  cb_guests_dm: "Продолжим в личных сообщениях",
  cb_guests_nodm: "Откройте бота в личных сообщениях, нажмите Старт и повторите.",
  guests_ask: "Сколько человек вы приведёте с собой на тренировку {when}?",
  guests_names_ask:
    "Напишите имена гостей через запятую (например: Аня, Борис) или нажмите «Без имён».",
  guests_done: "Готово. Гостей: {n}. Мест подтверждено: {in}, в очереди: {queued}.",
  guests_toomany: "Слишком много гостей: максимум 12 на тренировку.",
  guests_yours: "Ваши гости на этой тренировке (нажмите, чтобы убрать):",
  btn_remove_guest: "❌ {name}",
  guest_removed: "Гость убран.",
  guest_remove_none: "Этого гостя уже нет в списке.",
  promoted_guest_dm: "Освободилось место для вашего гостя {name}: тренировка {when} ({team}).",

  lang_choose_user: "Language / Keel / Язык:",
  lang_choose_group: "Group language / Grupi keel / Язык группы:",
  lang_saved_user: "Язык: {language}.",
  lang_saved_group: "Язык сообщений группы: {language}.",
  lang_group_not_linked: "Сначала привяжите группу: /linkgroup",
  lang_group_not_admin: "Менять язык группы может только организатор команды.",
};

const en: typeof ru = {
  help:
    "Hi! I help teams collect attendance for trainings.\n" +
    "\n" +
    "In a private chat with me:\n" +
    "/newteam Name — create a team\n" +
    "/join CODE — join a team with an invite code\n" +
    "/invite — invite link for players (post it in the group)\n" +
    "/newschedule DAYS HH:MM PLACES Place — recurring trainings (polls and reminders are sent automatically)\n" +
    "/schedule — the schedule\n" +
    "/timing POLL REMINDER — how many hours before to post (default 48 and 24)\n" +
    "/newtraining DD.MM HH:MM PLACES Place — a one-off training\n" +
    "/newtemplate NAME HH:MM PLACES Place — save a training template\n" +
    "/templates — templates (list, delete)\n" +
    "/go NAME [DD.MM] — create a training from a template\n" +
    "/canceltraining — cancel a training\n" +
    "/reserve — substitute players (list and code)\n" +
    "/login — sign-in link for the website\n" +
    "/members — team members (remove, mark yourself as not playing)\n" +
    "/leave — leave a team\n" +
    "/myteams — my teams\n" +
    "/language — choose language\n" +
    "\n" +
    "In the team's group (once, for organizers):\n" +
    "/linkgroup — link this group to your team\n" +
    "/language — language of the group's messages",

  newteam_private: "Please create a team in a private chat with me.",
  newteam_usage: "Add a name: /newteam College volleyball",
  newteam_name_taken: "The name “{name}” is already taken. Please choose another: /newteam New name",
  team_created:
    "Team “{name}” created, you are the organizer.\nInvite link for players: {link}\nOr code: {code}\n\n" +
    "Post the link in the team's group: players tap it and join right away. The code works too: /join {code} in a private chat with me.",

  join_private: "Please send the code to me in a private chat so the whole group doesn't see it.",
  join_usage: "Add the code: /join ABC234",
  join_bad: "Code not found or revoked.",
  joined: "You joined “{name}”.",
  start_new:
    "Hi! I help teams collect attendance for trainings.\n\nTo join a team, send me the code from your organizer (for example, ABC234) or tap the invite link in your group.\n\nWant to create your own team? Send /newteam Name",
  start_member:
    "Hi! You are in these teams:\n{teams}\n\nYou answer trainings with the buttons in the group. To join another team, send me its code.\n\n/myteams — my teams · /login — sign in to the website · /leave — leave a team · /language — language",
  invite_title:
    "Invite links. Post a link in the team's group: players tap it and join right away.",
  invite_item: "“{team}”\n{link}\nCode: {code}",

  no_teams: "You are not in any team yet.",
  role_admin: "organizer",
  role_player: "player",

  linkgroup_private: "Send this command in the group you want to link.",
  linkgroup_no_team:
    "No team found where you are an organizer. Check the name or create a team with /newteam in a private chat with me.",
  linkgroup_many: "You have several teams. Add the name: /linkgroup Name\n{list}",
  linkgroup_fail: "Could not link: this group may already be linked to another team.",
  linkgroup_ok:
    "The group is linked to team “{name}”. Organizers can now create trainings: /newtraining",

  newtraining_notlinked:
    "This group is not linked to a team, or you are not an organizer of that team. Link it with /linkgroup",
  newtraining_format:
    "Format: /newtraining DD.MM HH:MM PLACES Place\nExample: /newtraining 15.10 19:00 12 College gym\nYou can add a map link (Google Maps etc.) at the end: the poll will get an “Open on map” button.\n\nPLACES — how many players you need. That many get a spot, the rest go on the waiting list. If fewer are going, the bot warns you and calls the substitutes. 0 — no limit.",
  newtraining_baddate: "The date or time looks invalid. Example: 15.10 19:00",
  newtraining_nodate: "Could not work out the date. Example: 15.10 19:00",
  newtraining_no_admin_team: "You are not an organizer of any team. Create one: /newteam",
  newtraining_group_missing:
    "The group of team “{team}” is not linked yet. Add the bot to the team's group and send /linkgroup there.",
  newtraining_choose_team: "Which team is the training for?",
  newtraining_expired: "The training draft has expired. Please send /newtraining again.",
  training_published: "Done: the training poll has been sent to the group of “{team}”.",
  newtraining_post_failed:
    "Could not send the poll to the group. Make sure the bot is in the group and can post messages.",

  poll_title: "{team}: training",
  poll_going: "Going ({count}):",
  poll_not_going: "Not going: {n}",
  poll_no_answer: "No answer yet: {n}",
  btn_going: "I'm in",
  btn_not_going: "I'm out",

  cb_not_found: "Training not found.",
  cb_past: "This training has already taken place.",
  cb_not_member:
    "Join the team first: open the bot in a private chat and send /join CODE",
  cb_already: "Your answer is already saved.",
  cb_saved_going: "Saved: you're going",
  cb_saved_not_going: "Saved: you're not going",

  private_only: "Please send this command to me in a private chat.",
  not_organizer: "Only a team organizer can do this.",
  choose_team: "Which team?",

  schedule_usage:
    "Format: /newschedule DAYS HH:MM PLACES Place\nExample: /newschedule wed,fri 19:00 12 College gym\nYou can add a map link at the end, after the place.\nDays: mon, tue, wed, thu, fri, sat, sun (or numbers 1–7)\nEvery other week: add /2 to the days, e.g. fri/2 (every 3 weeks — /3, every 4 — /4). To start from next week add + after the days: fri+ (weekly) or fri/2+ (every other week)\n\nPLACES — how many players you need. That many get a spot, the rest go on the waiting list. If fewer are going, the bot warns you and calls the substitutes. 0 — no limit.",
  schedule_bad_day:
    "I don't understand the weekday “{day}”. Use: mon, tue, wed, thu, fri, sat, sun or numbers 1–7.",
  schedule_bad_time: "The time looks invalid. Example: 19:00",
  schedule_added:
    "Schedule added: {slots}.\nThe poll is posted to the group {poll} h before training, the reminder {remind} h before.\nView and edit: /schedule",
  schedule_no_group:
    "The team's group is not linked yet, so polls will not be posted. Add the bot to the group and send /linkgroup there.",
  schedule_timing_line: "Poll: {poll} h before training · reminder: {remind} h before",
  schedule_empty: "No schedule yet. Add one: /newschedule",
  slot_deleted: "Deleted",
  every_n_weeks: "every {n} weeks",
  schedule_first: "Next training: {when}",

  timing_usage:
    "Format: /timing POLL REMINDER (hours before training)\nExample: /timing 48 24 — poll 48 h before, reminder 24 h before",
  timing_bad:
    "Numbers must be between 1 and 336, and the poll must come before the reminder (first number not smaller than the second).",
  timing_saved: "Saved for “{team}”: poll {poll} h before, reminder {remind} h before.",

  reminder_group:
    "Training soon: {when}.\nGoing so far: {count}.\nNo answer yet: {names}\nPlease press a button in the poll.",
  alert_shortage:
    "{team}: for the training on {when}, {going} of {needed} are going. Missing: {missing}.",
  alert_unanswered: "No answer yet: {names}.",
  org_full: "✅ {team}: enough players for the training on {when}: {count}.",
  cancel_choose: "Which training do you want to cancel?",
  cancel_none: "There are no upcoming trainings to cancel.",
  cancel_confirm: "Cancel the training {when} ({team})? A cancellation message will be sent to the group.",
  cancel_yes: "Yes, cancel it",
  cancel_gone: "This training is already cancelled or has passed.",
  reserve_title: "Substitutes of “{team}”",
  reserve_empty: "Nobody yet.",
  reserve_list_intro: "Queue (the bot asks from top to bottom):",
  reserve_code:
    "Substitutes link: {link}\nOr code: {code} (/join {code} in a private chat with the bot)\nThey do not need to be in the group. If there are not enough players, the bot writes to them personally: “Can you come?”. ⬆ moves a person up the queue, ✖ removes them from substitutes.",
  reserve_choose_team: "Which team?",
  reserve_joined: "You are a substitute of team “{name}”. If there are not enough players, the bot will write to you personally.",
  reserve_ask: "Not enough players for the training {when} ({team}). Can you come?",
  reserve_org_asked: "Not enough players for the training {when} ({team}). Asked the substitutes: {names}.",
  btn_call: "Call for players in the group",
  event_reg_reminder: "⏰ Registration for the tournament “{title}” closes soon: {deadline}.\nTournament: {when}.",
  btn_register: "Register",
  btn_invite_text: "Invitation text",
  btn_map: "📍 Open on map",
  call_group:
    "We need {missing} more players! Training {when}. Press “I'm in” in the poll above or bring a friend.",
  call_sent: "Sent to the group.",
  call_enough: "There are already enough players.",
  tpl_usage:
    "Format: /newtemplate NAME HH:MM PLACES Place\nExample: /newtemplate wed 19:00 12 College gym\n\nA template saves the time, number of players and place for one-off trainings. Later you can create the training with one command: /go wed\n\nThe name is one word, up to 20 characters (letters, digits, - and _). If the name is a weekday (wed, fri…), /go without a date uses the nearest such day. A template with the same name is updated.\nPLACES — how many players you need: that many get a spot, the rest go on the waiting list; 0 — no limit. You can add a map link at the end, after the place.",
  tpl_saved: "Template “{name}” saved: {details}.\nCreate a training: /go {name} (or with a date: /go {name} DD.MM).",
  tpl_error: "Could not save the template. Check the data and try again.",
  tpl_list_title: "Templates of team “{team}”",
  tpl_list_empty: "No templates yet. Create one: /newtemplate wed 19:00 12 Gym",
  tpl_list_hint: "Create a training: /go NAME [DD.MM]. If the name is a weekday (wed, fri…), you can leave out the date. The ✖ button deletes a template.",
  tpl_deleted: "Template deleted.",
  go_usage:
    "Format: /go NAME [DD.MM]\nExamples:\n/go wed — poll for the nearest Wednesday from the template “wed”\n/go game 25.12 — poll for 25.12 from the template “game”\nTemplates: /templates, create: /newtemplate",
  go_notfound: "There is no template “{name}”. List of templates: /templates",
  go_needdate: "The template “{name}” needs a date: /go {name} DD.MM",
  btn_nudge: "Remind those who haven't answered",
  nudge_group:
    "⏰ Reminder about the training on {when}.\nNo answer yet: {names}.\nPlease press “I'm in” or “I'm out” in the poll above. Spots go to those who answer first: if you don't answer, someone else may take your spot.",
  nudge_sent: "Reminder sent to the group.",
  nudge_none: "Everyone has already answered.",
  invite_text:
    "{team}: looking for players for training {when}{place}. {missing} more needed. Contact: {contact}",
  invite_text_hint: "Forward this message to other chats:",

  members_not_playing: " · not playing",
  btn_play_off: "I don't play — don't count me",
  btn_play_on: "I play — count me",
  play_saved_on: "You are now counted in the poll.",
  play_saved_off: "You are no longer counted among those who haven't answered.",
  member_removed: "Removed: {name}",
  cannot_remove_self: "You can't remove yourself. To leave the team, use /leave",
  you_were_removed: "An organizer removed you from team “{team}”.",
  leave_choose: "Which team do you want to leave?",
  leave_confirm: "Leave team “{team}”? Your answers for upcoming trainings will be removed.",
  btn_yes_leave: "Yes, leave",
  btn_cancel: "Cancel",
  leave_done: "You left “{team}”.",
  leave_last_admin: "You are the only organizer of this team, so you can't leave.",
  leave_cancelled: "Cancelled.",

  members_hint: "— make organizer, — remove organizer role, — remove from team.",
  owner_only: "Only the team's creator can change or remove organizers.",
  promoted: "{name} is now an organizer.",
  demoted: "{name} is no longer an organizer.",
  you_are_organizer:
    "You have been made an organizer of team “{team}”. You can now use /newtraining, /newschedule, /members and other organizer commands.",
  you_not_organizer: "You are no longer an organizer of team “{team}”.",

  login_link_text:
    "Open the website. The “in Telegram” button signs you in automatically; the browser link works once and expires in 10 minutes.",
  btn_open_app: "Open in Telegram",
  btn_open_site: "Open in browser",
  login_confirm_text:
    "Confirm sign-in to the website in your browser. If you did not request this, just ignore this message.",
  btn_login_confirm: "Yes, sign me in",
  login_confirmed: "Done! Go back to your browser: you will be signed in automatically.",

  cb_cancelled: "This training was cancelled.",
  training_cancelled: "Training {when} is cancelled.",

  btn_later: "Answer later",
  poll_waitlist: "Waiting list ({n}):",
  poll_free: "Spots left: {n}",
  poll_later: "Will answer later: {n}",
  cb_in_queue: "No spots left, you're on the waiting list: #{n}",
  cb_saved_later: "I'll remind you in an hour",
  promoted_dm: "A spot opened up! You're going to the training on {when} ({team}).",
  org_left: "{name} is no longer going to the training on {when}. Going: {count}.",
  org_free: "Spots left: {free}.",
  org_promoted: "Moved up from the waiting list: {names}.",
  later_reminder: "You asked for a reminder about the training. Here is the current status:",

  btn_guests: "I'm bringing someone",
  btn_no_names: "No names",
  guest_unnamed: "Guest",
  poll_guest: "{name} (guest of {host})",
  cb_guests_dm: "Let's continue in a private message",
  cb_guests_nodm: "Open the bot in a private chat, press Start and try again.",
  guests_ask: "How many people are you bringing to the training on {when}?",
  guests_names_ask:
    "Send the guests' names separated by commas (e.g. Anna, Boris) or press “No names”.",
  guests_done: "Done. Guests: {n}. Spots confirmed: {in}, on the waiting list: {queued}.",
  guests_toomany: "Too many guests: 12 per training at most.",
  guests_yours: "Your guests for this training (tap to remove):",
  btn_remove_guest: "❌ {name}",
  guest_removed: "Guest removed.",
  guest_remove_none: "This guest is already gone from the list.",
  promoted_guest_dm: "A spot opened up for your guest {name}: training on {when} ({team}).",

  lang_choose_user: "Language / Keel / Язык:",
  lang_choose_group: "Group language / Grupi keel / Язык группы:",
  lang_saved_user: "Language: {language}.",
  lang_saved_group: "Group language: {language}.",
  lang_group_not_linked: "Link the group first: /linkgroup",
  lang_group_not_admin: "Only a team organizer can change the group language.",
};

const et: typeof ru = {
  help:
    "Tere! Aitan meeskondadel treeningutel osalemist kokku koguda.\n" +
    "\n" +
    "Privaatvestluses minuga:\n" +
    "/newteam Nimi — loo meeskond\n" +
    "/join KOOD — liitu meeskonnaga kutsekoodiga\n" +
    "/invite — kutselink mängijatele (postita see gruppi)\n" +
    "/newschedule PÄEVAD HH:MM PLACES Koht — regulaarsed treeningud (küsitlused ja meeldetuletused tulevad ise)\n" +
    "/schedule — ajakava\n" +
    "/timing KÜSITLUS MEELDETULETUS — mitu tundi enne postitada (vaikimisi 48 ja 24)\n" +
    "/newtraining PP.KK HH:MM PLACES Koht — ühekordne treening\n" +
    "/newtemplate NIMI HH:MM PLACES Koht — salvesta treeningumall\n" +
    "/templates — mallid (loend, kustutamine)\n" +
    "/go NIMI [PP.KK] — loo treening mallist\n" +
    "/canceltraining — tühista treening\n" +
    "/reserve — varumängijad (nimekiri ja kood)\n" +
    "/login — sisselogimise link veebisaidile\n" +
    "/members — meeskonna liikmed (eemalda, ära arvesta ennast)\n" +
    "/leave — lahku meeskonnast\n" +
    "/myteams — minu meeskonnad\n" +
    "/language — vali keel\n" +
    "\n" +
    "Meeskonna grupis (üks kord, korraldajale):\n" +
    "/linkgroup — seo see grupp oma meeskonnaga\n" +
    "/language — grupisõnumite keel",

  newteam_private: "Palun loo meeskond minuga privaatvestluses.",
  newteam_usage: "Lisa nimi: /newteam Kolledži võrkpall",
  newteam_name_taken: "Nimi „{name}“ on juba kasutusel. Vali mõni teine: /newteam Uus nimi",
  team_created:
    "Meeskond „{name}” on loodud, sina oled korraldaja.\nMängijate kutselink: {link}\nVõi kood: {code}\n\n" +
    "Postita link meeskonna gruppi: mängijad puudutavad seda ja liituvad kohe. Kood töötab samuti: /join {code} privaatvestluses minuga.",

  join_private: "Palun saada kood mulle privaatsõnumina, et kogu grupp seda ei näeks.",
  join_usage: "Lisa kood: /join ABC234",
  join_bad: "Koodi ei leitud või see on tühistatud.",
  joined: "Liitusid meeskonnaga „{name}”.",
  start_new:
    "Tere! Aitan meeskondadel treeningutel osalemist kokku koguda.\n\nMeeskonnaga liitumiseks saada mulle korraldaja antud kood (nt ABC234) või puuduta grupis olevat kutselinki.\n\nSoovid luua oma meeskonna? Saada /newteam Nimi",
  start_member:
    "Tere! Oled meeskondades:\n{teams}\n\nTreeningutele vastad grupis olevate nuppudega. Teise meeskonnaga liitumiseks saada mulle selle kood.\n\n/myteams — minu meeskonnad · /login — sisene veebisaidile · /leave — lahku meeskonnast · /language — keel",
  invite_title:
    "Kutselingid. Postita link meeskonna gruppi: mängijad puudutavad seda ja liituvad kohe.",
  invite_item: "„{team}”\n{link}\nKood: {code}",

  no_teams: "Sa ei kuulu veel ühessegi meeskonda.",
  role_admin: "korraldaja",
  role_player: "mängija",

  linkgroup_private: "Saada see käsk grupis, mida soovid siduda.",
  linkgroup_no_team:
    "Meeskonda, kus sa oled korraldaja, ei leitud. Kontrolli nime või loo meeskond käsuga /newteam privaatvestluses minuga.",
  linkgroup_many: "Sul on mitu meeskonda. Lisa nimi: /linkgroup Nimi\n{list}",
  linkgroup_fail: "Sidumine ei õnnestunud: see grupp võib olla juba teise meeskonnaga seotud.",
  linkgroup_ok:
    "Grupp on seotud meeskonnaga „{name}”. Nüüd saab korraldaja treeninguid luua: /newtraining",

  newtraining_notlinked:
    "See grupp pole meeskonnaga seotud või sa pole selle meeskonna korraldaja. Seo grupp käsuga /linkgroup",
  newtraining_format:
    "Vorming: /newtraining PP.KK HH:MM MÄNGIJAID Koht\nNäide: /newtraining 15.10 19:00 12 Kolledži spordisaal\nLõppu võib lisada kaardilingi (Google Maps vms): küsitluse alla ilmub nupp „Ava kaardil“.\n\nMÄNGIJAID — mitu mängijat on vaja. Nii paljud saavad koha, ülejäänud lähevad ootejärjekorda. Kui tulijaid on vähem, hoiatab bot sind ja kutsub varumängijaid. 0 — piiranguta.",
  newtraining_baddate: "Kuupäev või kellaaeg tundub vale. Näide: 15.10 19:00",
  newtraining_nodate: "Kuupäeva ei õnnestunud tuvastada. Näide: 15.10 19:00",
  newtraining_no_admin_team: "Sa ei ole ühegi meeskonna korraldaja. Loo meeskond: /newteam",
  newtraining_group_missing:
    "Meeskonna „{team}” grupp pole veel seotud. Lisa bot meeskonna gruppi ja saada seal /linkgroup.",
  newtraining_choose_team: "Millise meeskonna treening see on?",
  newtraining_expired: "Treeningu mustand aegus. Saada /newtraining uuesti.",
  training_published: "Valmis: treeningu küsitlus saadeti meeskonna „{team}” gruppi.",
  newtraining_post_failed:
    "Küsitlust ei õnnestunud gruppi saata. Veendu, et bot on grupis ja saab sõnumeid saata.",

  poll_title: "{team}: treening",
  poll_going: "Tulevad ({count}):",
  poll_not_going: "Ei tule: {n}",
  poll_no_answer: "Pole vastanud: {n}",
  btn_going: "Tulen",
  btn_not_going: "Ei tule",

  cb_not_found: "Treeningut ei leitud.",
  cb_past: "See treening on juba toimunud.",
  cb_not_member:
    "Liitu kõigepealt meeskonnaga: ava bot privaatvestluses ja saada /join KOOD",
  cb_already: "Sinu vastus on juba salvestatud.",
  cb_saved_going: "Salvestatud: tuled",
  cb_saved_not_going: "Salvestatud: sa ei tule",

  private_only: "Palun saada see käsk mulle privaatsõnumina.",
  not_organizer: "See on kättesaadav ainult meeskonna korraldajale.",
  choose_team: "Millise meeskonna jaoks?",

  schedule_usage:
    "Vorming: /newschedule PÄEVAD HH:MM PLACES Koht\nNäide: /newschedule k,r 19:00 12 Kolledži spordisaal\nKaardilingi võib lisada lõppu, koha järele.\nPäevad: e, t, k, n, r, l, p (või numbrid 1–7)\nIga teine nädal: lisa päevadele /2, nt r/2 (iga 3. nädal — /3, iga 4. — /4). Et alustada järgmisest nädalast, lisa päevadele +: r+ (iga nädal) või r/2+ (iga teine nädal)\n\nMÄNGIJAID — mitu mängijat on vaja. Nii paljud saavad koha, ülejäänud lähevad ootejärjekorda. Kui tulijaid on vähem, hoiatab bot sind ja kutsub varumängijaid. 0 — piiranguta.",
  schedule_bad_day:
    "Ma ei saa nädalapäevast „{day}” aru. Kasuta: e, t, k, n, r, l, p või numbreid 1–7.",
  schedule_bad_time: "Kellaaeg tundub vale. Näide: 19:00",
  schedule_added:
    "Ajakava lisatud: {slots}.\nKüsitlus postitatakse gruppi {poll} h enne treeningut, meeldetuletus {remind} h enne.\nVaata ja muuda: /schedule",
  schedule_no_group:
    "Meeskonna gruppi pole veel seotud, seetõttu küsitlusi ei postitata. Lisa bot gruppi ja saada seal /linkgroup.",
  schedule_timing_line: "Küsitlus: {poll} h enne treeningut · meeldetuletus: {remind} h enne",
  schedule_empty: "Ajakava pole veel. Lisa: /newschedule",
  slot_deleted: "Kustutatud",
  every_n_weeks: "iga {n}. nädal",
  schedule_first: "Lähim treening: {when}",

  timing_usage:
    "Vorming: /timing KÜSITLUS MEELDETULETUS (tunnid enne treeningut)\nNäide: /timing 48 24 — küsitlus 48 h enne, meeldetuletus 24 h enne",
  timing_bad:
    "Arvud peavad olema vahemikus 1–336 ja küsitlus peab tulema enne meeldetuletust (esimene arv ei tohi olla väiksem kui teine).",
  timing_saved: "Salvestatud meeskonnale „{team}”: küsitlus {poll} h enne, meeldetuletus {remind} h enne.",

  reminder_group:
    "Peagi on treening: {when}.\nPraegu tulevad: {count}.\nPole vastanud: {names}\nPalun vajuta küsitluses nuppu.",
  alert_shortage:
    "{team}: treeninguks {when} tuleb praegu {going}/{needed}. Puudu: {missing}.",
  alert_unanswered: "Pole vastanud: {names}.",
  org_full: "✅ {team}: treeninguks {when} on vajalik arv mängijaid koos: {count}.",
  cancel_choose: "Millise treeningu soovid tühistada?",
  cancel_none: "Tühistatavaid tulevasi treeninguid pole.",
  cancel_confirm: "Kas tühistada treening {when} ({team})? Gruppi saadetakse teade tühistamise kohta.",
  cancel_yes: "Jah, tühista",
  cancel_gone: "See treening on juba tühistatud või möödunud.",
  reserve_title: "Meeskonna „{team}” varumängijad",
  reserve_empty: "Veel pole kedagi.",
  reserve_list_intro: "Järjekord (bot küsib ülevalt alla):",
  reserve_code:
    "Varumängijate link: {link}\nVõi kood: {code} (/join {code} privaatvestluses botiga)\nGruppi lisada pole vaja. Kui mängijaid napib, kirjutab bot neile ise: „Kas saad tulla?”. ⬆ tõstab inimese järjekorras ette, ✖ eemaldab varumängijate hulgast.",
  reserve_choose_team: "Millise meeskonna jaoks?",
  reserve_joined: "Oled meeskonna „{name}” varumängijate hulgas. Kui mängijaid napib, kirjutab bot sulle.",
  reserve_ask: "Treeningule {when} ({team}) napib mängijaid. Kas saad tulla?",
  reserve_org_asked: "Treeningule {when} ({team}) napib mängijaid. Päring saadetud varumängijatele: {names}.",
  btn_call: "Kutsu gruppi lisamängijaid",
  event_reg_reminder: "⏰ Turniiri „{title}“ registreerimine lõpeb varsti: {deadline}.\nTurniir: {when}.",
  btn_register: "Registreeru",
  btn_invite_text: "Kutsetekst",
  btn_map: "📍 Ava kaardil",
  call_group:
    "Vaja on veel {missing} mängijat! Treening {when}. Vajuta ülal küsitluses „Tulen” või too sõber kaasa.",
  call_sent: "Gruppi saadetud.",
  call_enough: "Mängijaid on juba piisavalt.",
  tpl_usage:
    "Vorming: /newtemplate NIMI HH:MM PLACES Koht\nNäide: /newtemplate k 19:00 12 Kolledži spordisaal\n\nMall salvestab ühekordsete treeningute aja, mängijate arvu ja koha. Hiljem saab treeningu luua ühe käsuga: /go k\n\nNimi on üks sõna, kuni 20 märki (tähed, numbrid, - ja _). Kui nimi on nädalapäev (k, r…), võtab /go ilma kuupäevata lähima sellise päeva. Sama nimega mall uuendatakse.\nPLACES — mitu mängijat on vaja: nii paljud saavad koha, ülejäänud lähevad ootejärjekorda; 0 — piiranguta. Kaardilingi võib lisada lõppu, koha järele.",
  tpl_saved: "Mall „{name}” salvestatud: {details}.\nLoo treening: /go {name} (või kuupäevaga: /go {name} PP.KK).",
  tpl_error: "Malli salvestamine ei õnnestunud. Kontrolli andmeid ja proovi uuesti.",
  tpl_list_title: "Meeskonna „{team}” mallid",
  tpl_list_empty: "Malle pole veel. Loo: /newtemplate k 19:00 12 Spordisaal",
  tpl_list_hint: "Loo treening: /go NIMI [PP.KK]. Kui nimi on nädalapäev (k, r…), võib kuupäeva ära jätta. Nupp ✖ kustutab malli.",
  tpl_deleted: "Mall kustutatud.",
  go_usage:
    "Vorming: /go NIMI [PP.KK]\nNäited:\n/go k — küsitlus lähimaks kolmapäevaks malli „k” järgi\n/go mäng 25.12 — küsitlus 25.12 malli „mäng” järgi\nMallid: /templates, loo: /newtemplate",
  go_notfound: "Malli „{name}” pole. Mallide loend: /templates",
  go_needdate: "Mall „{name}” vajab kuupäeva: /go {name} PP.KK",
  btn_nudge: "Tuleta meelde vastamata jätnutele",
  nudge_group:
    "⏰ Meeldetuletus treeningu kohta: {when}.\nVeel pole vastanud: {names}.\nPalun vajuta ülal küsitluses „Tulen” või „Ei tule”. Kohad saavad need, kes vastavad esimesena: kui sa ei vasta, võib koha võtta keegi teine.",
  nudge_sent: "Meeldetuletus saadetud gruppi.",
  nudge_none: "Kõik on juba vastanud.",
  invite_text:
    "{team}: otsime mängijaid treeninguks {when}{place}. Vaja on veel {missing}. Kontakt: {contact}",
  invite_text_hint: "Edasta see sõnum teistesse vestlustesse:",

  members_not_playing: " · ei mängi",
  btn_play_off: "Ma ei mängi — ära arvesta mind",
  btn_play_on: "Ma mängin — arvesta mind",
  play_saved_on: "Sind arvestatakse nüüd küsitluses.",
  play_saved_off: "Sind ei loeta enam vastamata jätnute hulka.",
  member_removed: "Eemaldatud: {name}",
  cannot_remove_self: "Iseennast ei saa eemaldada. Meeskonnast lahkumiseks kasuta /leave",
  you_were_removed: "Korraldaja eemaldas sind meeskonnast „{team}”.",
  leave_choose: "Millisest meeskonnast soovid lahkuda?",
  leave_confirm: "Kas lahkuda meeskonnast „{team}”? Sinu vastused tulevastele treeningutele kustutatakse.",
  btn_yes_leave: "Jah, lahku",
  btn_cancel: "Tühista",
  leave_done: "Lahkusid meeskonnast „{team}”.",
  leave_last_admin: "Sa oled selle meeskonna ainus korraldaja, seega ei saa lahkuda.",
  leave_cancelled: "Tühistatud.",

  members_hint: "— määra korraldajaks, — võta korraldaja roll, — eemalda meeskonnast.",
  owner_only: "Organisaatorite rolli muuta ja neid eemaldada saab ainult meeskonna looja.",
  promoted: "{name} on nüüd korraldaja.",
  demoted: "{name} ei ole enam korraldaja.",
  you_are_organizer:
    "Sind määrati meeskonna „{team}” korraldajaks. Nüüd saad kasutada käske /newtraining, /newschedule, /members ja teisi korraldaja käske.",
  you_not_organizer: "Sa ei ole enam meeskonna „{team}” korraldaja.",

  login_link_text:
    "Ava sait. Nupp „Telegramis” logib automaatselt sisse; brauseri link toimib ühe korra ja kehtib 10 minutit.",
  btn_open_app: "Ava Telegramis",
  btn_open_site: "Ava brauseris",
  login_confirm_text:
    "Kinnita sisselogimine veebisaidile brauseris. Kui sa seda ei küsinud, ignoreeri seda sõnumit.",
  btn_login_confirm: "Jah, logi sisse",
  login_confirmed: "Valmis! Mine tagasi brauserisse: sisselogimine toimub automaatselt.",

  cb_cancelled: "See treening on tühistatud.",
  training_cancelled: "Treening {when} on tühistatud.",

  btn_later: "Vastan hiljem",
  poll_waitlist: "Ootejärjekorras ({n}):",
  poll_free: "Vabu kohti: {n}",
  poll_later: "Vastavad hiljem: {n}",
  cb_in_queue: "Kohti pole, oled ootejärjekorras: nr {n}",
  cb_saved_later: "Tuletan tunni aja pärast meelde",
  promoted_dm: "Vabanes koht! Sa tuled treeningule {when} ({team}).",
  org_left: "{name} ei tule enam treeningule {when}. Tulevad: {count}.",
  org_free: "Vabu kohti: {free}.",
  org_promoted: "Ootejärjekorrast sai koha: {names}.",
  later_reminder: "Palusid treeningust meelde tuletada. Praegune seis:",

  btn_guests: "Tulen kellegagi",
  btn_no_names: "Ilma nimedeta",
  guest_unnamed: "Külaline",
  poll_guest: "{name} (külaline, tõi {host})",
  cb_guests_dm: "Jätkame privaatsõnumites",
  cb_guests_nodm: "Ava bot privaatvestluses, vajuta Start ja proovi uuesti.",
  guests_ask: "Mitu inimest tood treeningule {when} kaasa?",
  guests_names_ask:
    "Saada külaliste nimed komadega eraldatult (nt Anna, Boris) või vajuta „Ilma nimedeta”.",
  guests_done: "Valmis. Külalisi: {n}. Kohti kinnitatud: {in}, ootejärjekorras: {queued}.",
  guests_toomany: "Liiga palju külalisi: maksimaalselt 12 treeningu kohta.",
  guests_yours: "Sinu külalised sellel treeningul (vajuta, et eemaldada):",
  btn_remove_guest: "❌ {name}",
  guest_removed: "Külaline eemaldatud.",
  guest_remove_none: "Seda külalist enam nimekirjas pole.",
  promoted_guest_dm: "Vabanes koht sinu külalisele {name}: treening {when} ({team}).",

  lang_choose_user: "Language / Keel / Язык:",
  lang_choose_group: "Group language / Grupi keel / Язык группы:",
  lang_saved_user: "Keel: {language}.",
  lang_saved_group: "Grupi keel: {language}.",
  lang_group_not_linked: "Seo kõigepealt grupp: /linkgroup",
  lang_group_not_admin: "Grupi keelt saab muuta ainult meeskonna korraldaja.",
};

const messages: Record<Lang, typeof ru> = { ru, en, et };

export type MsgKey = keyof typeof ru;

export function t(lang: Lang, key: MsgKey, params: Record<string, string | number> = {}): string {
  // Один проход: вставленный текст (например, название команды) повторно не обрабатывается
  return messages[lang][key].replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
}
