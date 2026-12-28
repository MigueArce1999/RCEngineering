-- Facturas de los gastos y valores pendientes por justificar.
-- invoiced: valor que respalda la(s) factura(s). Pendiente = amount - invoiced (p. ej. se entregaron 900.000 y la factura es 870.000 → 30.000 pendientes).
alter table public.expenses
  add column if not exists invoiced bigint check (invoiced is null or invoiced >= 0),
  add column if not exists receipts text[] not null default '{}';

-- Bucket privado con las imágenes/PDF de las facturas: {project_id}/{archivo}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('expense-receipts', 'expense-receipts', false, 15728640, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists "expense_receipts_read" on storage.objects;
drop policy if exists "expense_receipts_insert" on storage.objects;
drop policy if exists "expense_receipts_update" on storage.objects;
drop policy if exists "expense_receipts_delete" on storage.objects;
create policy "expense_receipts_read" on storage.objects for select to authenticated
  using (bucket_id = 'expense-receipts' and public.has_permission('project.view'));
create policy "expense_receipts_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'expense-receipts' and public.has_permission('finance.manage'));
create policy "expense_receipts_update" on storage.objects for update to authenticated
  using (bucket_id = 'expense-receipts' and public.has_permission('finance.manage'))
  with check (bucket_id = 'expense-receipts' and public.has_permission('finance.manage'));
create policy "expense_receipts_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'expense-receipts' and public.has_permission('finance.manage'));
