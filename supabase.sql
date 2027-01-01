create table public.members(email text primary key, role text check(role in ('Admin','Tester','Developer')) not null);
alter table public.members enable row level security;
create function public.my_role() returns text language sql stable security definer set search_path='' as $$
 select m.role from public.members m join auth.users u on lower(u.email)=lower(m.email) where u.id=auth.uid() and u.email_confirmed_at is not null limit 1
$$;
grant select,insert,update,delete on public.members to authenticated;
create policy roster on public.members for select to authenticated using(public.my_role() is not null);
create policy manage on public.members for all to authenticated using(public.my_role()='Admin') with check(public.my_role()='Admin');
create table public.workspace(id int primary key check(id=1),rev int default 0 not null, body jsonb not null);
insert into public.workspace(id,body) values(1,'{"bugs":[],"suites":[]}');
alter table public.workspace enable row level security;
grant select,update on public.workspace to authenticated;
create policy view_team on public.workspace for select to authenticated using(public.my_role() is not null);
create policy edit_team on public.workspace for update to authenticated using(public.my_role() is not null) with check(public.my_role() is not null);
create function public.guard_workspace() returns trigger language plpgsql as $$
declare b jsonb; previous jsonb; idx int:=0; changes text; actor text:=auth.jwt()->>'email';
begin
new.rev:=old.rev+1;
if jsonb_typeof(new.body->'bugs') is distinct from 'array' or jsonb_typeof(new.body->'suites') is distinct from 'array' then raise exception 'Invalid workspace'; end if;
if public.my_role()='Developer' and (new.body-'bugs'<>old.body-'bugs' or jsonb_array_length(new.body->'bugs')<>jsonb_array_length(old.body->'bugs')) then raise exception 'Status only'; end if;
for b in select value from jsonb_array_elements(new.body->'bugs') loop
previous:=old.body->'bugs'->idx;
if b->>'status' is null or b->>'status' not in ('Open','In progress','In review','Resolved') then raise exception 'Invalid status'; end if;
if public.my_role()='Developer' and (b-array['status','closed','history']) is distinct from (previous-array['status','closed','history']) then raise exception 'Status only'; end if;
b:=jsonb_set(b,'{history}',coalesce(previous->'history','[]'));
b:=jsonb_set(b,'{closed}',case when b->>'status'<>'Resolved' then '0'::jsonb when previous->>'status'='Resolved' then previous->'closed' else to_jsonb(floor(extract(epoch from now())*1000)) end);
if previous is null then changes:='Created';
else select string_agg(case when k in ('owner','severity','priority','status') then k||' → '||(b->>k) else k end, ', ') into changes from jsonb_object_keys(b) k where k not in ('history','closed') and previous->k is distinct from b->k; end if;
if changes is not null then b:=jsonb_set(b,'{history}',jsonb_build_array(now()::text||' · '||actor||' · '||changes)||(b->'history')); end if;
new.body:=jsonb_set(new.body,array['bugs',idx::text],b);
idx:=idx+1;
end loop;
return new;
end $$;
create trigger enforce_changes before update on public.workspace for each row execute function public.guard_workspace();
