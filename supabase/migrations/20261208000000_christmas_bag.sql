-- Christmas Bag: families, members, yearly wish lists and gift plans.
-- All tables are prefixed cb_ so they can live alongside another app's tables.
--
-- Who sees what (enforced by row level security):
--   * Everyone in a family sees the member list.
--   * Wish lists: the wisher and every adult (role parent or adult). Parents can edit any wish list.
--   * Gift plans: role "parent" members share one plan (scope 'parents'); everyone else has a
--     private plan (scope 'private') only they can see. Nobody ever sees a gift planned for them.
--   * Budgets follow the same rules as the plan they belong to.

create extension if not exists pg_trgm with schema extensions;

-- ---------- Tables ----------
create table public.cb_families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table public.cb_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.cb_families (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  email text check (email is null or (email = lower(email) and email like '%_@_%')),
  role text not null default 'kid' check (role in ('parent', 'adult', 'kid')),
  user_id uuid references auth.users (id) on delete set null,
  avatar jsonb not null default '{}'::jsonb check (pg_column_size(avatar) < 2000),
  created_at timestamptz not null default now(),
  unique (family_id, email),
  unique (family_id, user_id)
);
create index cb_members_user_id_idx on public.cb_members (user_id);
create index cb_members_email_idx on public.cb_members (email);

create table public.cb_wishes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.cb_families (id) on delete cascade,
  year int not null check (year between 2000 and 2200),
  member_id uuid not null references public.cb_members (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  price numeric(10, 2) not null default 0 check (price >= 0),
  link text check (link is null or (link ~* '^https?://' and char_length(link) <= 2000)),
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index cb_wishes_family_year_idx on public.cb_wishes (family_id, year);
create index cb_wishes_member_idx on public.cb_wishes (member_id);

create table public.cb_gifts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.cb_families (id) on delete cascade,
  year int not null check (year between 2000 and 2200),
  scope text not null check (scope in ('parents', 'private')),
  owner_id uuid not null references public.cb_members (id) on delete cascade,
  recipient_id uuid not null references public.cb_members (id) on delete cascade,
  wish_id uuid references public.cb_wishes (id) on delete set null,
  title text not null check (char_length(title) between 1 and 80),
  price numeric(10, 2) not null default 0 check (price >= 0),
  link text check (link is null or (link ~* '^https?://' and char_length(link) <= 2000)),
  status text not null default 'idea' check (status in ('idea', 'bought', 'wrapped')),
  caution_with text check (caution_with is null or char_length(caution_with) <= 40),
  created_at timestamptz not null default now(),
  check (owner_id <> recipient_id)
);
create index cb_gifts_family_year_idx on public.cb_gifts (family_id, year);
create index cb_gifts_owner_idx on public.cb_gifts (owner_id);
create index cb_gifts_recipient_idx on public.cb_gifts (recipient_id);
create index cb_gifts_wish_idx on public.cb_gifts (wish_id);

create table public.cb_budgets (
  family_id uuid not null references public.cb_families (id) on delete cascade,
  year int not null check (year between 2000 and 2200),
  plan_key text not null, -- 'parents' or the owning member's id
  recipient_id uuid not null references public.cb_members (id) on delete cascade,
  amount numeric(10, 2) not null default 0 check (amount >= 0),
  primary key (family_id, year, plan_key, recipient_id)
);
create index cb_budgets_recipient_idx on public.cb_budgets (recipient_id);

-- ---------- Helpers (security definer so policies don't recurse) ----------
create function public.cb_my_member(fam uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.cb_members where family_id = fam and user_id = (select auth.uid())
$$;

create function public.cb_my_role(fam uuid) returns text
language sql stable security definer set search_path = '' as $$
  select role from public.cb_members where family_id = fam and user_id = (select auth.uid())
$$;

create function public.cb_member_in_family(mid uuid, fam uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cb_members where id = mid and family_id = fam)
$$;

create function public.cb_wish_in_family(wid uuid, fam uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select wid is null or exists (select 1 from public.cb_wishes where id = wid and family_id = fam)
$$;

-- Can the current user see/edit a gift or budget in this plan for this recipient?
create function public.cb_can_see_plan(fam uuid, plan_scope text, owner uuid, recipient uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    recipient <> public.cb_my_member(fam)
    and (
      (plan_scope = 'parents' and public.cb_my_role(fam) = 'parent')
      or (plan_scope = 'private' and owner = public.cb_my_member(fam))
    ), false)
$$;

-- ---------- Row level security ----------
alter table public.cb_families enable row level security;
alter table public.cb_members enable row level security;
alter table public.cb_wishes enable row level security;
alter table public.cb_gifts enable row level security;
alter table public.cb_budgets enable row level security;

revoke all on public.cb_families, public.cb_members, public.cb_wishes, public.cb_gifts, public.cb_budgets from anon;

-- Families: members read, parents rename. Created only through cb_create_family().
create policy "members read family" on public.cb_families for select to authenticated
  using (public.cb_my_member(id) is not null);
create policy "parents rename family" on public.cb_families for update to authenticated
  using (public.cb_my_role(id) = 'parent') with check (public.cb_my_role(id) = 'parent');
revoke insert, delete on public.cb_families from authenticated;
revoke update on public.cb_families from authenticated;
grant update (name) on public.cb_families to authenticated;

-- Members: everyone in the family reads; parents manage. user_id is only set by cb_claim_invites().
create policy "members read members" on public.cb_members for select to authenticated
  using (public.cb_my_member(family_id) is not null);
create policy "parents add members" on public.cb_members for insert to authenticated
  with check (public.cb_my_role(family_id) = 'parent');
create policy "parents edit members" on public.cb_members for update to authenticated
  using (public.cb_my_role(family_id) = 'parent') with check (public.cb_my_role(family_id) = 'parent');
create policy "parents remove members" on public.cb_members for delete to authenticated
  using (public.cb_my_role(family_id) = 'parent' and user_id is distinct from (select auth.uid()));
revoke insert, update on public.cb_members from authenticated;
grant insert (family_id, display_name, email, role, avatar) on public.cb_members to authenticated;
grant update (display_name, email, role, avatar) on public.cb_members to authenticated;

-- Wishes: the wisher and all adults read; the wisher and parents write.
create policy "read wishes" on public.cb_wishes for select to authenticated
  using (member_id = public.cb_my_member(family_id) or public.cb_my_role(family_id) in ('parent', 'adult'));
create policy "add wishes" on public.cb_wishes for insert to authenticated
  with check (
    (member_id = public.cb_my_member(family_id) or public.cb_my_role(family_id) = 'parent')
    and public.cb_member_in_family(member_id, family_id));
create policy "edit wishes" on public.cb_wishes for update to authenticated
  using (member_id = public.cb_my_member(family_id) or public.cb_my_role(family_id) = 'parent')
  with check (member_id = public.cb_my_member(family_id) or public.cb_my_role(family_id) = 'parent');
create policy "remove wishes" on public.cb_wishes for delete to authenticated
  using (member_id = public.cb_my_member(family_id) or public.cb_my_role(family_id) = 'parent');
revoke update on public.cb_wishes from authenticated;
grant update (title, price, link, note) on public.cb_wishes to authenticated;

-- Gifts: see cb_can_see_plan. New gifts are always owned by the person adding them.
create policy "read gifts" on public.cb_gifts for select to authenticated
  using (public.cb_can_see_plan(family_id, scope, owner_id, recipient_id));
create policy "add gifts" on public.cb_gifts for insert to authenticated
  with check (
    owner_id = public.cb_my_member(family_id)
    and public.cb_can_see_plan(family_id, scope, owner_id, recipient_id)
    and public.cb_member_in_family(recipient_id, family_id)
    and public.cb_wish_in_family(wish_id, family_id));
create policy "edit gifts" on public.cb_gifts for update to authenticated
  using (public.cb_can_see_plan(family_id, scope, owner_id, recipient_id))
  with check (public.cb_can_see_plan(family_id, scope, owner_id, recipient_id));
create policy "remove gifts" on public.cb_gifts for delete to authenticated
  using (public.cb_can_see_plan(family_id, scope, owner_id, recipient_id));
revoke update on public.cb_gifts from authenticated;
grant update (title, price, link, status, caution_with) on public.cb_gifts to authenticated;

-- Budgets: same rules as the plan they belong to.
create function public.cb_can_see_budget(fam uuid, key text, recipient uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    recipient <> public.cb_my_member(fam)
    and public.cb_member_in_family(recipient, fam)
    and (
      (key = 'parents' and public.cb_my_role(fam) = 'parent')
      or key = public.cb_my_member(fam)::text
    ), false)
$$;
create policy "read budgets" on public.cb_budgets for select to authenticated
  using (public.cb_can_see_budget(family_id, plan_key, recipient_id));
create policy "add budgets" on public.cb_budgets for insert to authenticated
  with check (public.cb_can_see_budget(family_id, plan_key, recipient_id));
create policy "edit budgets" on public.cb_budgets for update to authenticated
  using (public.cb_can_see_budget(family_id, plan_key, recipient_id))
  with check (public.cb_can_see_budget(family_id, plan_key, recipient_id));
create policy "remove budgets" on public.cb_budgets for delete to authenticated
  using (public.cb_can_see_budget(family_id, plan_key, recipient_id));
-- (Budgets keep full update rights: the app upserts them, and the policy's check still applies.)

-- A family always keeps at least one parent.
create function public.cb_keep_a_parent() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.role = 'parent'
     and (tg_op = 'DELETE' or new.role <> 'parent')
     and exists (select 1 from public.cb_families where id = old.family_id)
     and not exists (
       select 1 from public.cb_members
       where family_id = old.family_id and role = 'parent' and id <> old.id) then
    raise exception 'A family needs at least one parent';
  end if;
  return coalesce(new, old);
end $$;
create trigger cb_keep_a_parent before update or delete on public.cb_members
  for each row execute function public.cb_keep_a_parent();

-- ---------- RPCs ----------
-- Start a new family with the caller as its first parent.
create function public.cb_create_family(family_name text, my_name text, my_avatar jsonb default '{}'::jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  fam uuid;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  insert into public.cb_families (name, created_by) values (trim(family_name), uid) returning id into fam;
  insert into public.cb_members (family_id, display_name, email, role, user_id, avatar)
  values (fam, trim(my_name), (select lower(email) from auth.users where id = uid), 'parent', uid, coalesce(my_avatar, '{}'::jsonb));
  return fam;
end $$;

-- Link the signed-in user to every family that invited their (verified) email address.
create function public.cb_claim_invites() returns int
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  my_email text;
  n int;
begin
  select lower(email) into my_email from auth.users where id = uid and email_confirmed_at is not null;
  if my_email is null then return 0; end if;
  update public.cb_members m set user_id = uid
  where m.user_id is null and m.email = my_email
    and not exists (select 1 from public.cb_members o where o.family_id = m.family_id and o.user_id = uid);
  get diagnostics n = row_count;
  return n;
end $$;

-- Anyone can change their own avatar.
create function public.cb_update_my_avatar(fam uuid, new_avatar jsonb) returns void
language sql security definer set search_path = '' as $$
  update public.cb_members set avatar = coalesce(new_avatar, '{}'::jsonb)
  where family_id = fam and user_id = (select auth.uid())
$$;

-- For non-parents: has a parent already planned a similar gift for this person?
-- Returns the parent's name (so the app can say "check with Mom"), never the gift itself.
create function public.cb_check_duplicate(fam uuid, yr int, recipient uuid, gift_title text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := public.cb_my_member(fam);
  norm text := trim(regexp_replace(lower(coalesce(gift_title, '')), '[^a-z0-9]+', ' ', 'g'));
  hit text;
begin
  -- Never answer about yourself (that would reveal your own surprises), and parents already see the plan.
  if me is null or recipient = me or public.cb_my_role(fam) = 'parent' or char_length(norm) < 3 then
    return null;
  end if;
  select m.display_name into hit
  from public.cb_gifts g
  join public.cb_members m on m.id = g.owner_id
  cross join lateral (select trim(regexp_replace(lower(g.title), '[^a-z0-9]+', ' ', 'g')) as t) x
  where g.family_id = fam and g.year = yr and g.scope = 'parents' and g.recipient_id = recipient
    and (
      x.t = norm
      or (char_length(x.t) >= 3 and (position(x.t in norm) > 0 or position(norm in x.t) > 0))
      or extensions.similarity(x.t, norm) > 0.45
    )
  order by extensions.similarity(x.t, norm) desc
  limit 1;
  return hit;
end $$;

-- Only signed-in users may call the helpers and RPCs.
revoke execute on function
  public.cb_my_member(uuid), public.cb_my_role(uuid), public.cb_member_in_family(uuid, uuid),
  public.cb_wish_in_family(uuid, uuid), public.cb_can_see_plan(uuid, text, uuid, uuid),
  public.cb_can_see_budget(uuid, text, uuid), public.cb_create_family(text, text, jsonb),
  public.cb_claim_invites(), public.cb_update_my_avatar(uuid, jsonb),
  public.cb_check_duplicate(uuid, int, uuid, text)
from public, anon;
grant execute on function
  public.cb_my_member(uuid), public.cb_my_role(uuid), public.cb_member_in_family(uuid, uuid),
  public.cb_wish_in_family(uuid, uuid), public.cb_can_see_plan(uuid, text, uuid, uuid),
  public.cb_can_see_budget(uuid, text, uuid), public.cb_create_family(text, text, jsonb),
  public.cb_claim_invites(), public.cb_update_my_avatar(uuid, jsonb),
  public.cb_check_duplicate(uuid, int, uuid, text)
to authenticated;
