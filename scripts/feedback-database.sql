-- One feedback database for all projects, in Supabase. js/feedback.js writes to it.
-- Run it once: Supabase dashboard > SQL Editor > paste > Run.
--
-- To add a tester: Table Editor > testers > Insert row, with a name and a background. The code fills itself in.
--   Their personal link is the address of a project with that code: ...?review&from=code
-- To read the feedback: Table Editor > feedback_overview, where every report has the background of who wrote it.

-- The people who test. Private: visitors can't see that this table exists
create table public.testers (
    code        text primary key default left(replace(gen_random_uuid()::text, '-', ''), 10) check (code ~ '^[a-z0-9-]{4,40}$'),
    name        text not null,
    background  text,                                                   -- what they know: weigh their feedback by it
    user_id     uuid unique references auth.users (id) on delete set null,   -- for later, when a tester gets a login
    created_at  timestamptz not null default now()
);

create table public.feedback (
    id          text primary key check (length(id) between 8 and 60),   -- made in the browser, so a repeat is stored only once
    created_at  timestamptz not null default now(),
    status      text not null default 'new',                            -- yours to change: fixed, no change needed
    project     text not null check (length(project) between 1 and 60),
    item        text not null check (length(item) between 1 and 200),   -- a question id, a page, a level
    title       text check (length(title) <= 300),
    problems    text check (length(problems) <= 500),
    details     text check (length(details) <= 5000),
    tester      text check (length(tester) <= 40),                      -- the code from a personal link. Not checked against testers, so a wrong code never loses feedback
    user_id     uuid default auth.uid() references auth.users (id) on delete set null,   -- filled in by the database if someone is logged in
    reviewer    text check (length(reviewer) <= 100),                   -- a name typed by someone without a personal link
    context     jsonb not null default '{}' check (length(context::text) <= 8000),
    link        text check (length(link) <= 500),
    written_at  timestamptz                                             -- by the clock of the reviewer's phone
);

-- Visitors, logged in or not, can add feedback. They can't read, change or delete anything, and can't set a status or a user
alter table public.testers enable row level security;
alter table public.feedback enable row level security;
revoke all on public.testers, public.feedback from anon, authenticated;
grant insert (id, project, item, title, problems, details, tester, reviewer, context, link, written_at) on public.feedback to anon, authenticated;
create policy "Visitors can add feedback" on public.feedback for insert to anon, authenticated with check (true);

-- Everything together, newest first
create view public.feedback_overview with (security_invoker = true) as
select f.created_at, f.status, f.project, f.item, f.title, f.problems, f.details,
       coalesce(t.name, f.reviewer) as who, t.background, f.context, f.link, f.id
from public.feedback f
left join lateral (
    select name, background from public.testers
    where user_id = f.user_id or code = f.tester
    order by (user_id = f.user_id) desc nulls last   -- a login says more than a link
    limit 1
) t on true
order by f.created_at desc;
revoke all on public.feedback_overview from anon, authenticated;
