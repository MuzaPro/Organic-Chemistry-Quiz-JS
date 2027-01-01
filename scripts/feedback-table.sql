-- One feedback table for all projects, in Supabase. js/feedback.js writes to it.
-- Run it once: Supabase dashboard > SQL Editor > paste > Run.
-- To read the feedback: Table Editor > feedback.

create table public.feedback (
    id          text primary key check (length(id) between 8 and 60),   -- made in the browser, so a repeat is stored only once
    created_at  timestamptz not null default now(),
    status      text not null default 'new',                            -- yours to change: fixed, no change needed
    project     text not null check (length(project) between 1 and 60),
    item        text not null check (length(item) between 1 and 200),   -- a question id, a page, a level
    title       text check (length(title) <= 300),
    problems    text check (length(problems) <= 500),
    details     text check (length(details) <= 5000),
    reviewer    text check (length(reviewer) <= 100),
    context     jsonb not null default '{}' check (length(context::text) <= 8000),
    link        text check (length(link) <= 500),
    written_at  timestamptz                                             -- by the clock of the reviewer's phone
);

-- Visitors can add feedback. They can't read, change or delete any, and can't set a status.
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant insert (id, project, item, title, problems, details, reviewer, context, link, written_at) on public.feedback to anon;
create policy "Visitors can add feedback" on public.feedback for insert to anon with check (true);
