-- Kural: Yönetici (grup/site/veli yöneticisi, işletme yöneticisi, kurum sahibi) üye numarasıyla eklediği kişileri tam adla görür.
-- Diğer üyeler ve sakinler ad + soyad baş harfi görür.
create temp table if not exists mask_res2 (fn text, durum text);
do $$
declare
  f text; d text; d2 text; r record;
  -- yöneticiye giden bildirimler / yalnız yöneticinin çağırdığı işlemler: tam ad
  full_fns text[] := array['accept_group_invite','group_invite_by_user_no','group_remove_member','group_respond_invitation','group_review_join_request',
    'group_transfer_management','veli_meeting_book','veli_meeting_cancel_booking','institution_management_data'];
  -- listeler: çağıran yöneticiyse tam ad, değilse kısaltılmış
  cond_fns text[] := array['business_leave_list','business_log_list','business_shift_list','business_staff_list','business_task_list',
    'group_announcements_list','group_event_rsvps_list','group_incident_list','group_ops_tasks_list','group_staff_list','group_tasks_list',
    'site_dues_list','site_requests_list','site_unit_list','site_unit_notices_list','veli_form_responses_list','veli_meeting_slots','veli_students_list'];
  v_mgr text;
begin
  foreach f in array full_fns || cond_fns loop
    for r in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = f loop
      begin
        d := pg_get_functiondef(r.oid);
        if f = any(full_fns) then
          d2 := regexp_replace(d, 'public\.mask_public_name\(([a-z_]+)\.display_name\)', '\1.display_name', 'g');
          d2 := replace(d2, 'public.mask_public_name(display_name) into', 'display_name into');
        else
          if position('p_group_id' in d) > 0 then v_mgr := 'public.is_group_manager(p_group_id)';
          elsif position('p_business_id' in d) > 0 then v_mgr := 'public.is_business_manager(p_business_id)';
          else v_mgr := null; end if;
          if v_mgr is null then
            d2 := regexp_replace(d, 'public\.mask_public_name\(([a-z_]+)\.display_name\)', '\1.display_name', 'g');
          else
            d2 := regexp_replace(d, 'public\.mask_public_name\(([a-z_]+)\.display_name\)',
              '(case when ' || v_mgr || ' then \1.display_name else public.mask_public_name(\1.display_name) end)', 'g');
          end if;
        end if;
        if d2 = d then insert into mask_res2 values (f, 'değişiklik yok');
        else execute d2; insert into mask_res2 values (f, case when f = any(full_fns) then 'tam ad' when v_mgr is null then 'tam ad (yönetici aracı)' else 'yöneticiye tam ad' end);
        end if;
      exception when others then insert into mask_res2 values (f, 'HATA: ' || sqlerrm);
      end;
    end loop;
  end loop;
end $$;

-- Grup üye listesi: kişinin kendisi ve grup yöneticisi tam ad
do $$
declare d text;
begin
  d := pg_get_functiondef('public.group_members_detail(uuid)'::regprocedure);
  d := replace(d, 'case when gm.profile_id = auth.uid() then', 'case when gm.profile_id = auth.uid() or public.is_group_manager(p_group_id) then');
  execute d;
  insert into mask_res2 values ('group_members_detail', 'yöneticiye tam ad');
end $$;

-- Kurum/işletme paylaşımında "Paylaşan" personel adı kurum sahibine tam görünsün: kayıtta tam ad tutulur
CREATE OR REPLACE FUNCTION public.fill_author_snapshot()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  select p.display_name, p.user_no, (p.verified = true or p.role = 'admin')
    into new.author_display, new.author_no, new.author_verified
  from public.profiles p
  where p.id = new.author_id;
  -- Sakin paylaşımı: yalnızca ad + soyadın ilk harfi. Kurum/işletme paylaşımı: personel adı tam (yalnız yöneticiye görünür).
  if new.institution_id is null and new.business_id is null then
    new.author_display := public.mask_public_name(new.author_display);
  end if;
  return new;
end;
$function$;
update public.posts po set author_display = pr.display_name
from public.profiles pr
where pr.id = po.author_id and (po.institution_id is not null or po.business_id is not null) and po.author_display is distinct from pr.display_name;

select fn, durum from mask_res2 order by durum desc, fn;
