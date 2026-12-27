alter table public.states
  add column if not exists is_featured boolean not null default false,
  add column if not exists sort_order integer not null default 0;

create index if not exists states_featured_sort_order_idx
  on public.states (sort_order, name)
  where is_featured = true;
