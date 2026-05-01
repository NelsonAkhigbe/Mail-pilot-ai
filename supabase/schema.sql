create extension if not exists "pgcrypto";

create type inbox_provider as enum ('gmail');
create type inbox_watch_status as enum ('not_connected', 'connected', 'watching', 'expired', 'error');
create type thread_status as enum ('new', 'auto_replied', 'needs_review', 'ignored', 'done');
create type email_category as enum (
  'quote_request',
  'booking_request',
  'service_question',
  'follow_up',
  'complaint',
  'refund',
  'legal',
  'invoice',
  'newsletter',
  'spam',
  'internal',
  'job_application',
  'unclear'
);
create type email_urgency as enum ('low', 'medium', 'high');
create type email_action as enum ('ignore', 'draft_only', 'auto_reply');
create type action_source as enum ('ai', 'rules', 'human', 'system');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  created_at timestamptz not null default now()
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  business_name text not null,
  business_type text not null,
  services text not null,
  tone text not null default 'friendly and concise',
  support_email text,
  website text,
  internal_domain text,
  auto_reply_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.connected_inboxes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  provider inbox_provider not null default 'gmail',
  email_address text not null,
  access_token_encrypted text not null,
  refresh_token_encrypted text not null,
  token_expires_at timestamptz,
  gmail_history_id text,
  watch_status inbox_watch_status not null default 'connected',
  watch_expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique (business_id, provider, email_address)
);

create table public.email_threads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  provider_thread_id text not null,
  subject text,
  sender_email text,
  last_message_at timestamptz,
  status thread_status not null default 'new',
  created_at timestamptz not null default now(),
  unique (business_id, provider_thread_id)
);

create table public.emails (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.email_threads(id) on delete cascade,
  provider_message_id text not null unique,
  message_id_header text,
  references_header text,
  from_email text not null,
  to_email text,
  subject text,
  body_text text,
  cleaned_body_text text,
  category email_category,
  urgency email_urgency,
  should_reply boolean,
  action email_action,
  final_action email_action,
  final_action_source action_source not null default 'system',
  ai_reason text,
  ai_reply_body text,
  final_reply_body text,
  confidence numeric(4, 3) check (confidence is null or (confidence >= 0 and confidence <= 1)),
  handled boolean not null default false,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.email_action_logs (
  id uuid primary key default gen_random_uuid(),
  email_id uuid not null references public.emails(id) on delete cascade,
  action email_action not null,
  source action_source not null,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index businesses_user_id_idx on public.businesses(user_id);
create index connected_inboxes_business_id_idx on public.connected_inboxes(business_id);
create index email_threads_business_status_idx on public.email_threads(business_id, status);
create index email_threads_last_message_at_idx on public.email_threads(last_message_at desc);
create index emails_thread_id_idx on public.emails(thread_id);
create index emails_action_idx on public.emails(action);
create index emails_final_action_idx on public.emails(final_action);
create index emails_handled_idx on public.emails(handled);

alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.connected_inboxes enable row level security;
alter table public.email_threads enable row level security;
alter table public.emails enable row level security;
alter table public.email_action_logs enable row level security;

create policy "Profiles are readable by owner"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Profiles are insertable by owner"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Profiles are updatable by owner"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Businesses belong to owner"
  on public.businesses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Connected inboxes belong to owner business"
  on public.connected_inboxes for all
  using (
    exists (
      select 1 from public.businesses
      where businesses.id = connected_inboxes.business_id
        and businesses.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses
      where businesses.id = connected_inboxes.business_id
        and businesses.user_id = auth.uid()
    )
  );

create policy "Threads belong to owner business"
  on public.email_threads for all
  using (
    exists (
      select 1 from public.businesses
      where businesses.id = email_threads.business_id
        and businesses.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses
      where businesses.id = email_threads.business_id
        and businesses.user_id = auth.uid()
    )
  );

create policy "Emails belong to owner business"
  on public.emails for all
  using (
    exists (
      select 1
      from public.email_threads
      join public.businesses on businesses.id = email_threads.business_id
      where email_threads.id = emails.thread_id
        and businesses.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.email_threads
      join public.businesses on businesses.id = email_threads.business_id
      where email_threads.id = emails.thread_id
        and businesses.user_id = auth.uid()
    )
  );

create policy "Action logs belong to owner business"
  on public.email_action_logs for all
  using (
    exists (
      select 1
      from public.emails
      join public.email_threads on email_threads.id = emails.thread_id
      join public.businesses on businesses.id = email_threads.business_id
      where emails.id = email_action_logs.email_id
        and businesses.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.emails
      join public.email_threads on email_threads.id = emails.thread_id
      join public.businesses on businesses.id = email_threads.business_id
      where emails.id = email_action_logs.email_id
        and businesses.user_id = auth.uid()
    )
  );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
