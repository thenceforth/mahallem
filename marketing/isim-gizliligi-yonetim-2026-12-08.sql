-- Sitede (yönetim araçları dahil) sakin adları: ad + soyad baş harfi. Yalnızca platform yönetim paneli (admin_*) tam ad görür.
create temp table if not exists mask_res (fn text, durum text);
do $$
declare
  f text; d text; d2 text;
  fns text[] := array['accept_group_invite','business_leave_list','business_log_list','business_shift_list','business_staff_list','business_task_list',
    'group_announcements_list','group_event_rsvps_list','group_incident_list','group_invite_by_user_no','group_members_detail','group_ops_tasks_list',
    'group_remove_member','group_respond_invitation','group_review_join_request','group_shift_add','group_staff_list','group_tasks_list',
    'group_transfer_management','institution_management_data','my_blocked_users','site_dues_list','site_requests_list','site_unit_list',
    'site_unit_notices_list','veli_form_responses_list','veli_meeting_book','veli_meeting_cancel_booking','veli_meeting_slots','veli_students_list'];
  r record;
begin
  foreach f in array fns loop
    for r in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = f loop
      begin
        d := pg_get_functiondef(r.oid);
        d2 := regexp_replace(d, '([a-z_]+)\.display_name', 'public.mask_public_name(\1.display_name)', 'g');
        d2 := regexp_replace(d2, 'select display_name into', 'select public.mask_public_name(display_name) into', 'gi');
        -- grup üye listesinde kişinin kendisi tam adını görsün
        d2 := replace(d2, 'then public.mask_public_name(p.display_name) else public.mask_public_name(p.display_name) end', 'then p.display_name else public.mask_public_name(p.display_name) end');
        if d2 = d then
          insert into mask_res values (f, 'değişiklik yok');
        else
          execute d2;
          insert into mask_res values (f, 'kısaltıldı');
        end if;
      exception when others then
        insert into mask_res values (f, 'HATA: ' || sqlerrm);
      end;
    end loop;
  end loop;
end $$;

-- group_members_detail: yönetici istisnası kaldırıldı, yalnızca kişinin kendisi tam ad
do $$
declare d text;
begin
  d := pg_get_functiondef('public.group_members_detail(uuid)'::regprocedure);
  d := replace(d, 'case when public.is_group_manager(p_group_id) or gm.profile_id = auth.uid() then', 'case when gm.profile_id = auth.uid() then');
  execute d;
end $$;

-- Kurum/işletme paylaşımlarında saklanan paylaşan adı da kısaltılsın (kurum yönetim sayfasında görünür)
CREATE OR REPLACE FUNCTION public.fill_author_snapshot()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  select p.display_name, p.user_no, (p.verified = true or p.role = 'admin')
    into new.author_display, new.author_no, new.author_verified
  from public.profiles p
  where p.id = new.author_id;
  new.author_display := public.mask_public_name(new.author_display);
  return new;
end;
$function$;
update public.posts set author_display = public.mask_public_name(author_display) where author_display is distinct from public.mask_public_name(author_display);
-- Kurum/işletme adına yazılan yorumlarda author_display kurumun adıdır; onlara dokunma
update public.comments set author_display = public.mask_public_name(author_display) where institution_id is null and business_id is null and author_display is distinct from public.mask_public_name(author_display);

select fn, durum from mask_res order by durum desc, fn;
