create or replace function public.admin_delete_counselling_requests(
  target_id text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted_count integer;
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Admin access required.'
      using errcode = '42501';
  end if;

  if target_id is null then
    delete from public.counselling_requests
    where true;
  else
    delete from public.counselling_requests
    where id::text = target_id;
  end if;

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function public.admin_delete_counselling_requests(text)
  from public, anon, authenticated;
grant execute on function public.admin_delete_counselling_requests(text)
  to authenticated;
