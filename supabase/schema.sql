-- VIRELEO Assist — Supabase Schema & Role-Based Row-Level Security
-- Run this script once in your Supabase Dashboard -> SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Profiles (mirrors auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  company_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Workspaces
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'VIRELEO Assist',
  industry text not null default 'SaaS & Software',
  team_size text not null default '6-20',
  support_email text not null default 'support@vireleo.com',
  default_language text not null default 'en',
  business_hours text not null default '24_7',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Workspace Members
create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  role text not null default 'Support Agent' check (role in ('Admin', 'Support Agent', 'Viewer')),
  status text not null default 'pending' check (status in ('active', 'pending')),
  created_at timestamptz not null default now()
);

-- 4. AI Chatbot Configuration
create table if not exists public.chatbot_configs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
  assistant_name text not null default 'VIRELEO Support Assistant',
  greeting text not null default 'Hello! Welcome to VIRELEO. How can I help you with our product or pricing today?',
  tone text not null default 'professional' check (tone in ('professional', 'warm', 'direct')),
  fallback_message text not null default 'Thanks for your question. Leave your email below and a specialist will follow up shortly.',
  primary_goal text not null default 'both' check (primary_goal in ('support', 'leads', 'both')),
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 5. Conversations
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  visitor_name text not null,
  visitor_email text not null default '',
  channel text not null default 'Website Widget',
  status text not null default 'needs_reply' check (status in ('needs_reply', 'resolved')),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 6. Conversation Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender text not null check (sender in ('visitor', 'assistant', 'agent')),
  author text not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- 7. Leads
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  name text not null,
  email text not null,
  company text not null default 'Independent',
  source text not null default 'Website Chat',
  stage text not null default 'new' check (stage in ('new', 'qualified', 'contacted')),
  created_at timestamptz not null default now()
);

-- 8. Knowledge Base Articles
create table if not exists public.knowledge_articles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  category text not null default 'FAQs' check (category in ('FAQs', 'Policies', 'Guides')),
  excerpt text not null,
  published boolean not null default true,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 9. Integrations
create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider_key text not null,
  name text not null,
  category text not null,
  description text not null,
  state text not null default 'available' check (state in ('connected', 'available', 'attention')),
  updated_at timestamptz not null default now(),
  unique (workspace_id, provider_key)
);

-- Indexes & Uniqueness
create index if not exists idx_workspaces_owner on public.workspaces(owner_id);
create index if not exists idx_members_workspace on public.workspace_members(workspace_id);
create index if not exists idx_members_user on public.workspace_members(user_id);
create unique index if not exists idx_members_workspace_email on public.workspace_members(workspace_id, lower(email));
create index if not exists idx_conversations_workspace on public.conversations(workspace_id, updated_at desc);
create index if not exists idx_messages_conversation on public.messages(conversation_id, created_at asc);
create index if not exists idx_messages_workspace on public.messages(workspace_id);
create index if not exists idx_leads_workspace on public.leads(workspace_id, created_at desc);
create index if not exists idx_articles_workspace on public.knowledge_articles(workspace_id, updated_at desc);
create index if not exists idx_integrations_workspace on public.integrations(workspace_id);

-- Role Resolution Helpers (SECURITY DEFINER to avoid recursive RLS)
create or replace function public.get_workspace_role(target_workspace_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null then null
    when exists (
      select 1
      from public.workspaces w
      where w.id = target_workspace_id
        and w.owner_id = auth.uid()
    ) then 'Admin'
    else (
      select wm.role
      from public.workspace_members wm
      where wm.workspace_id = target_workspace_id
        and wm.status = 'active'
        and (
          wm.user_id = auth.uid()
          or (
            wm.user_id is null
            and lower(wm.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
            and exists (
              select 1
              from auth.users u
              where u.id = auth.uid()
                and u.email_confirmed_at is not null
            )
          )
        )
      order by case wm.role
        when 'Admin' then 1
        when 'Support Agent' then 2
        else 3
      end
      limit 1
    )
  end;
$$;

create or replace function public.has_workspace_access(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.get_workspace_role(target_workspace_id) is not null;
$$;

create or replace function public.is_workspace_admin(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.get_workspace_role(target_workspace_id) = 'Admin';
$$;

create or replace function public.is_workspace_operator(target_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.get_workspace_role(target_workspace_id) in ('Admin', 'Support Agent');
$$;

revoke all on function public.get_workspace_role(uuid) from public;
revoke all on function public.has_workspace_access(uuid) from public;
revoke all on function public.is_workspace_admin(uuid) from public;
revoke all on function public.is_workspace_operator(uuid) from public;

grant execute on function public.get_workspace_role(uuid) to authenticated;
grant execute on function public.has_workspace_access(uuid) to authenticated;
grant execute on function public.is_workspace_admin(uuid) to authenticated;
grant execute on function public.is_workspace_operator(uuid) to authenticated;

-- Trigger: auto-create profile row on auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, company_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'company_name', '')
  )
  on conflict (id) do update
  set
    full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
    email = coalesce(nullif(excluded.email, ''), public.profiles.email),
    company_name = coalesce(nullif(excluded.company_name, ''), public.profiles.company_name),
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Trigger: enforce authorized ownership transfer on public.workspaces
create or replace function public.protect_workspace_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and new.owner_id is distinct from old.owner_id then
    if current_setting('app.allow_owner_transfer', true) is distinct from 'true'
       or auth.uid() is distinct from old.owner_id then
      raise exception 'Only the workspace owner can transfer ownership through transfer_workspace_ownership().';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_workspace_owner on public.workspaces;
create trigger trg_protect_workspace_owner
  before update on public.workspaces
  for each row execute procedure public.protect_workspace_owner();

-- Trigger: mark workspace cascade deletion so owner-owned workspace deletion succeeds
create or replace function public.mark_workspace_deleting()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform set_config('app.deleting_workspace_id', old.id::text, true);
  return old;
end;
$$;

drop trigger if exists trg_mark_workspace_deleting on public.workspaces;
create trigger trg_mark_workspace_deleting
  before delete on public.workspaces
  for each row execute procedure public.mark_workspace_deleting();

-- Authorized RPC: explicitly transfer workspace ownership (current owner only)
create or replace function public.transfer_workspace_ownership(
  target_workspace_id uuid,
  new_owner_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_owner uuid;
  v_new_owner_email text;
  v_new_owner_confirmed boolean := false;
  v_target_member_id uuid;
  v_target_match_count integer := 0;
  v_needs_email_confirmation boolean := false;
  v_prev_owner_email text;
  v_prev_owner_count integer := 0;
  v_prev_owner_name text;
  v_member_rec record;
begin
  if auth.uid() is null then
    raise exception 'Authentication required to transfer workspace ownership.';
  end if;

  select owner_id into v_current_owner
  from public.workspaces
  where id = target_workspace_id
  for update;

  if v_current_owner is null then
    raise exception 'Workspace not found.';
  end if;

  if v_current_owner is distinct from auth.uid() then
    raise exception 'Only the current workspace owner can transfer ownership.';
  end if;

  if new_owner_user_id is null or new_owner_user_id = v_current_owner then
    raise exception 'Select a different active workspace member as the new owner.';
  end if;

  select u.email, (u.email_confirmed_at is not null)
  into v_new_owner_email, v_new_owner_confirmed
  from auth.users u
  where u.id = new_owner_user_id;

  if not found then
    raise exception 'New owner user account not found.';
  end if;

  -- Lock all membership rows associated with the new owner (linked or unlinked email) and reject duplicates
  for v_member_rec in
    select wm.id, wm.user_id, wm.email, wm.status
    from public.workspace_members wm
    where wm.workspace_id = target_workspace_id
      and (
        wm.user_id = new_owner_user_id
        or (
          wm.user_id is null
          and v_new_owner_email is not null
          and v_new_owner_email <> ''
          and lower(wm.email) = lower(v_new_owner_email)
        )
      )
    order by wm.created_at asc
    for update
  loop
    v_target_match_count := v_target_match_count + 1;
    if v_member_rec.status = 'active' then
      if v_member_rec.user_id = new_owner_user_id then
        v_target_member_id := v_member_rec.id;
      elsif v_member_rec.user_id is null
            and v_new_owner_email is not null
            and v_new_owner_email <> ''
            and lower(v_member_rec.email) = lower(v_new_owner_email) then
        if v_new_owner_confirmed then
          v_target_member_id := v_member_rec.id;
        else
          v_needs_email_confirmation := true;
        end if;
      end if;
    end if;
  end loop;

  if v_target_match_count > 1 then
    raise exception 'Duplicate membership records exist for the new owner. Resolve duplicates before transferring ownership.';
  end if;

  if v_needs_email_confirmation then
    raise exception 'New owner must confirm their email address before receiving workspace ownership.';
  end if;

  if v_target_member_id is null then
    raise exception 'New owner must already be an active member of the workspace.';
  end if;

  select u.email into v_prev_owner_email
  from auth.users u
  where u.id = v_current_owner;

  -- Lock all membership rows belonging to the previous owner (linked or unlinked by email)
  for v_member_rec in
    select wm.id
    from public.workspace_members wm
    where wm.workspace_id = target_workspace_id
      and wm.id <> v_target_member_id
      and (
        wm.user_id = v_current_owner
        or (
          wm.user_id is null
          and v_prev_owner_email is not null
          and lower(wm.email) = lower(v_prev_owner_email)
        )
      )
    order by wm.created_at asc
    for update
  loop
    v_prev_owner_count := v_prev_owner_count + 1;
  end loop;

  -- Promote the new owner to active Admin (and link user_id if unlinked) before updating workspaces.owner_id
  update public.workspace_members
  set user_id = coalesce(user_id, new_owner_user_id),
      role = 'Admin',
      status = 'active'
  where id = v_target_member_id;

  -- Authorize and perform the ownership transfer on public.workspaces
  perform set_config('app.allow_owner_transfer', 'true', true);

  update public.workspaces
  set owner_id = new_owner_user_id,
      updated_at = now()
  where id = target_workspace_id;

  perform set_config('app.allow_owner_transfer', 'false', true);

  -- Demote all membership rows belonging to the previous owner to active Support Agent
  if v_prev_owner_count > 0 then
    update public.workspace_members wm
    set user_id = coalesce(wm.user_id, v_current_owner),
        role = 'Support Agent',
        status = 'active'
    where wm.workspace_id = target_workspace_id
      and wm.id <> v_target_member_id
      and (
        wm.user_id = v_current_owner
        or (
          wm.user_id is null
          and v_prev_owner_email is not null
          and lower(wm.email) = lower(v_prev_owner_email)
        )
      );
  else
    select nullif(trim(p.full_name), '')
    into v_prev_owner_name
    from public.profiles p
    where p.id = v_current_owner;

    insert into public.workspace_members (workspace_id, user_id, name, email, role, status)
    values (
      target_workspace_id,
      v_current_owner,
      coalesce(
        v_prev_owner_name,
        nullif(split_part(coalesce(v_prev_owner_email, ''), '@', 1), ''),
        'Former Owner'
      ),
      coalesce(v_prev_owner_email, ''),
      'Support Agent',
      'active'
    );
  end if;
end;
$$;

revoke all on function public.transfer_workspace_ownership(uuid, uuid) from public;
grant execute on function public.transfer_workspace_ownership(uuid, uuid) to authenticated;

-- Trigger: protect workspace owner membership from removal, demotion, deactivation, or user_id/email reassignment
create or replace function public.protect_workspace_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_workspace_id uuid;
  v_owner_id uuid;
  v_owner_email text;
  v_is_owner_row boolean := false;
begin
  v_workspace_id := coalesce(old.workspace_id, new.workspace_id);

  select w.owner_id into v_owner_id
  from public.workspaces w
  where w.id = v_workspace_id;

  if v_owner_id is not null then
    select u.email into v_owner_email
    from auth.users u
    where u.id = v_owner_id;
  end if;

  if tg_op = 'INSERT' then
    v_is_owner_row := (new.user_id is not null and new.user_id = v_owner_id)
      or (new.user_id is null and v_owner_email is not null and lower(new.email) = lower(v_owner_email));

    if v_is_owner_row then
      if new.role <> 'Admin' or new.status <> 'active' then
        raise exception 'The workspace owner membership must remain an active Admin.';
      end if;
      if exists (
        select 1
        from public.workspace_members wm
        where wm.workspace_id = new.workspace_id
          and (
            wm.user_id = v_owner_id
            or (wm.user_id is null and v_owner_email is not null and lower(wm.email) = lower(v_owner_email))
          )
      ) then
        raise exception 'The workspace owner already has a membership record in this workspace.';
      end if;
    end if;

    return new;
  end if;

  v_is_owner_row := (old.user_id is not null and old.user_id = v_owner_id)
    or (old.user_id is null and v_owner_email is not null and lower(old.email) = lower(v_owner_email));

  if tg_op = 'DELETE' then
    if v_owner_id is null
       or current_setting('app.deleting_workspace_id', true) = old.workspace_id::text then
      return old;
    end if;

    if v_is_owner_row then
      raise exception 'The workspace owner cannot be removed from workspace_members.';
    end if;

    return old;
  end if;

  if tg_op = 'UPDATE' then
    if new.workspace_id is distinct from old.workspace_id then
      raise exception 'Cannot move a workspace member to another workspace.';
    end if;

    if auth.uid() is not null
       and old.user_id is not null
       and new.user_id is distinct from old.user_id then
      raise exception 'Cannot reassign user_id on an existing linked workspace member.';
    end if;

    if new.user_id is distinct from old.user_id and new.user_id = v_owner_id then
      raise exception 'Cannot reassign a membership record to the workspace owner.';
    end if;

    if v_is_owner_row then
      if new.user_id is distinct from old.user_id then
        raise exception 'The workspace owner membership user_id cannot be changed.';
      end if;
      if new.role <> 'Admin' or new.status <> 'active' then
        raise exception 'The workspace owner must remain an active Admin.';
      end if;
      if auth.uid() is not null
         and auth.uid() is distinct from v_owner_id
         and lower(new.email) is distinct from lower(old.email) then
        raise exception 'Only the workspace owner can update the owner membership email.';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_workspace_owner_membership on public.workspace_members;
create trigger trg_protect_workspace_owner_membership
  before insert or update or delete on public.workspace_members
  for each row execute procedure public.protect_workspace_owner_membership();

-- Enable Row-Level Security on all 9 tables
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.chatbot_configs enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.leads enable row level security;
alter table public.knowledge_articles enable row level security;
alter table public.integrations enable row level security;

-- Schema and least-privilege table grants for authenticated role (RLS enforces row-level isolation)
grant usage on schema public to authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table
  public.workspaces,
  public.workspace_members,
  public.chatbot_configs,
  public.conversations,
  public.messages,
  public.leads,
  public.knowledge_articles,
  public.integrations
  to authenticated;

-- 1. Profiles policies (self only)
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Workspaces policies (All members read; Admin update; Owner insert/delete)
drop policy if exists "Members can view accessible workspaces" on public.workspaces;
create policy "Members can view accessible workspaces"
  on public.workspaces for select
  to authenticated
  using (auth.uid() = owner_id or public.has_workspace_access(id));

drop policy if exists "Authenticated users can create workspaces" on public.workspaces;
create policy "Authenticated users can create workspaces"
  on public.workspaces for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "Owners can update workspaces" on public.workspaces;
drop policy if exists "Admins can update workspaces" on public.workspaces;
create policy "Admins can update workspaces"
  on public.workspaces for update
  to authenticated
  using (public.is_workspace_admin(id))
  with check (public.is_workspace_admin(id));

drop policy if exists "Owners can delete workspaces" on public.workspaces;
create policy "Owners can delete workspaces"
  on public.workspaces for delete
  to authenticated
  using (auth.uid() = owner_id);

-- 3. Workspace Members policies (All members read; Admin only manage)
drop policy if exists "Workspace access on members" on public.workspace_members;
drop policy if exists "Members can view workspace members" on public.workspace_members;
create policy "Members can view workspace members"
  on public.workspace_members for select
  to authenticated
  using (public.has_workspace_access(workspace_id));

drop policy if exists "Admins can insert workspace members" on public.workspace_members;
create policy "Admins can insert workspace members"
  on public.workspace_members for insert
  to authenticated
  with check (public.is_workspace_admin(workspace_id));

drop policy if exists "Admins can update workspace members" on public.workspace_members;
create policy "Admins can update workspace members"
  on public.workspace_members for update
  to authenticated
  using (public.is_workspace_admin(workspace_id))
  with check (public.is_workspace_admin(workspace_id));

drop policy if exists "Admins can delete workspace members" on public.workspace_members;
create policy "Admins can delete workspace members"
  on public.workspace_members for delete
  to authenticated
  using (
    public.is_workspace_admin(workspace_id)
    and not exists (
      select 1
      from public.workspaces w
      where w.id = workspace_id
        and w.owner_id = workspace_members.user_id
    )
  );

-- 4. Chatbot Configs policies (All members read; Admin only manage)
drop policy if exists "Workspace access on chatbot_configs" on public.chatbot_configs;
drop policy if exists "Members can view chatbot_configs" on public.chatbot_configs;
create policy "Members can view chatbot_configs"
  on public.chatbot_configs for select
  to authenticated
  using (public.has_workspace_access(workspace_id));

drop policy if exists "Admins can insert chatbot_configs" on public.chatbot_configs;
create policy "Admins can insert chatbot_configs"
  on public.chatbot_configs for insert
  to authenticated
  with check (public.is_workspace_admin(workspace_id));

drop policy if exists "Admins can update chatbot_configs" on public.chatbot_configs;
create policy "Admins can update chatbot_configs"
  on public.chatbot_configs for update
  to authenticated
  using (public.is_workspace_admin(workspace_id))
  with check (public.is_workspace_admin(workspace_id));

drop policy if exists "Admins can delete chatbot_configs" on public.chatbot_configs;
create policy "Admins can delete chatbot_configs"
  on public.chatbot_configs for delete
  to authenticated
  using (public.is_workspace_admin(workspace_id));

-- 5. Conversations policies (All members read; Admin & Support Agent insert/update; Admin delete)
drop policy if exists "Workspace access on conversations" on public.conversations;
drop policy if exists "Members can view conversations" on public.conversations;
create policy "Members can view conversations"
  on public.conversations for select
  to authenticated
  using (public.has_workspace_access(workspace_id));

drop policy if exists "Operators can insert conversations" on public.conversations;
create policy "Operators can insert conversations"
  on public.conversations for insert
  to authenticated
  with check (public.is_workspace_operator(workspace_id));

drop policy if exists "Operators can update conversations" on public.conversations;
create policy "Operators can update conversations"
  on public.conversations for update
  to authenticated
  using (public.is_workspace_operator(workspace_id))
  with check (public.is_workspace_operator(workspace_id));

drop policy if exists "Admins can delete conversations" on public.conversations;
create policy "Admins can delete conversations"
  on public.conversations for delete
  to authenticated
  using (public.is_workspace_admin(workspace_id));

-- 6. Messages policies (All members read; Admin & Support Agent insert in same workspace; Admin update/delete)
drop policy if exists "Workspace access on messages" on public.messages;
drop policy if exists "Members can view messages" on public.messages;
create policy "Members can view messages"
  on public.messages for select
  to authenticated
  using (public.has_workspace_access(workspace_id));

drop policy if exists "Operators can insert messages" on public.messages;
create policy "Operators can insert messages"
  on public.messages for insert
  to authenticated
  with check (
    public.is_workspace_operator(workspace_id)
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and c.workspace_id = messages.workspace_id
    )
  );

drop policy if exists "Admins can update messages" on public.messages;
create policy "Admins can update messages"
  on public.messages for update
  to authenticated
  using (public.is_workspace_admin(workspace_id))
  with check (
    public.is_workspace_admin(workspace_id)
    and exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and c.workspace_id = messages.workspace_id
    )
  );

drop policy if exists "Admins can delete messages" on public.messages;
create policy "Admins can delete messages"
  on public.messages for delete
  to authenticated
  using (public.is_workspace_admin(workspace_id));

-- 7. Leads policies (All members read; Admin & Support Agent insert/update in same workspace; Admin delete)
drop policy if exists "Workspace access on leads" on public.leads;
drop policy if exists "Members can view leads" on public.leads;
create policy "Members can view leads"
  on public.leads for select
  to authenticated
  using (public.has_workspace_access(workspace_id));

drop policy if exists "Operators can insert leads" on public.leads;
create policy "Operators can insert leads"
  on public.leads for insert
  to authenticated
  with check (
    public.is_workspace_operator(workspace_id)
    and (
      conversation_id is null
      or exists (
        select 1
        from public.conversations c
        where c.id = conversation_id
          and c.workspace_id = leads.workspace_id
      )
    )
  );

drop policy if exists "Operators can update leads" on public.leads;
create policy "Operators can update leads"
  on public.leads for update
  to authenticated
  using (public.is_workspace_operator(workspace_id))
  with check (
    public.is_workspace_operator(workspace_id)
    and (
      conversation_id is null
      or exists (
        select 1
        from public.conversations c
        where c.id = conversation_id
          and c.workspace_id = leads.workspace_id
      )
    )
  );

drop policy if exists "Admins can delete leads" on public.leads;
create policy "Admins can delete leads"
  on public.leads for delete
  to authenticated
  using (public.is_workspace_admin(workspace_id));

-- 8. Knowledge Base Articles policies (All members read; Admin only manage)
drop policy if exists "Workspace access on knowledge_articles" on public.knowledge_articles;
drop policy if exists "Members can view knowledge_articles" on public.knowledge_articles;
create policy "Members can view knowledge_articles"
  on public.knowledge_articles for select
  to authenticated
  using (public.has_workspace_access(workspace_id));

drop policy if exists "Admins can insert knowledge_articles" on public.knowledge_articles;
create policy "Admins can insert knowledge_articles"
  on public.knowledge_articles for insert
  to authenticated
  with check (public.is_workspace_admin(workspace_id));

drop policy if exists "Admins can update knowledge_articles" on public.knowledge_articles;
create policy "Admins can update knowledge_articles"
  on public.knowledge_articles for update
  to authenticated
  using (public.is_workspace_admin(workspace_id))
  with check (public.is_workspace_admin(workspace_id));

drop policy if exists "Admins can delete knowledge_articles" on public.knowledge_articles;
create policy "Admins can delete knowledge_articles"
  on public.knowledge_articles for delete
  to authenticated
  using (public.is_workspace_admin(workspace_id));

-- 9. Integrations policies (All members read; Admin only manage)
drop policy if exists "Workspace access on integrations" on public.integrations;
drop policy if exists "Members can view integrations" on public.integrations;
create policy "Members can view integrations"
  on public.integrations for select
  to authenticated
  using (public.has_workspace_access(workspace_id));

drop policy if exists "Admins can insert integrations" on public.integrations;
create policy "Admins can insert integrations"
  on public.integrations for insert
  to authenticated
  with check (public.is_workspace_admin(workspace_id));

drop policy if exists "Admins can update integrations" on public.integrations;
create policy "Admins can update integrations"
  on public.integrations for update
  to authenticated
  using (public.is_workspace_admin(workspace_id))
  with check (public.is_workspace_admin(workspace_id));

drop policy if exists "Admins can delete integrations" on public.integrations;
create policy "Admins can delete integrations"
  on public.integrations for delete
  to authenticated
  using (public.is_workspace_admin(workspace_id));
