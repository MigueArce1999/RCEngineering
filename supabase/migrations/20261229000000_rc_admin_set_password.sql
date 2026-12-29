-- El administrador (permiso users.manage) puede fijar una contraseña nueva a otra persona del equipo.
-- Se cierran sus sesiones abiertas para que deba entrar con la nueva.
create extension if not exists pgcrypto with schema extensions;

create or replace function public.admin_set_user_password(p_user_id uuid, p_password text)
returns void
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
begin
  if not public.has_permission('users.manage') then
    raise exception 'No tienes permiso para cambiar contraseñas.';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'Cambia tu propia contraseña desde tu cuenta.';
  end if;
  if length(coalesce(p_password, '')) < 8 then
    raise exception 'La contraseña debe tener al menos 8 caracteres.';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'Usuario no encontrado.';
  end if;
  update auth.users
     set encrypted_password = crypt(p_password, gen_salt('bf')),
         updated_at = now()
   where id = p_user_id;
  delete from auth.sessions where user_id = p_user_id;
end;
$$;

revoke all on function public.admin_set_user_password(uuid, text) from public, anon;
grant execute on function public.admin_set_user_password(uuid, text) to authenticated;
