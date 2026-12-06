-- rollback test 142
do $$
declare m uuid := gen_random_uuid(); o uuid := gen_random_uuid(); x uuid := gen_random_uuid(); g uuid := gen_random_uuid(); e uuid; d uuid; ok boolean;
begin
  insert into auth.users (id, aud, role, email, raw_user_meta_data) values (m,'authenticated','authenticated','m142@t.test','{"display_name":"Mgr"}'),(x,'authenticated','authenticated','x142@t.test','{"display_name":"Oth"}');
  insert into public.groups (id, hood_id, owner_id, name, kind) values (g,(select id from public.hoods limit 1),m,'T142','site');
  perform set_config('request.jwt.claims', json_build_object('sub',m,'role','authenticated')::text, true);
  set local role authenticated;
  e := public.site_add_event(g,'meeting','Eski','a',now(),'y');
  d := public.site_add_decision(g,e,'Karar','k');
  perform public.group_event_update(e,'Yeni','b',now(),'z','general_meeting');
  if (select title||kind from public.group_events where id=e) <> 'Yenigeneral_meeting' then raise exception 'update fail'; end if;
  perform public.group_event_update(d,'Karar2','k2',null,null,null);
  if (select title from public.group_events where id=d) <> 'Karar2' then raise exception 'dec update fail'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub',x,'role','authenticated')::text, true);
  begin perform public.group_event_delete(e); raise exception 'MEMBER-DELETED'; exception when others then if sqlerrm='MEMBER-DELETED' then raise; end if; end;
  perform set_config('request.jwt.claims', json_build_object('sub',m,'role','authenticated')::text, true);
  perform public.group_event_delete(e);
  reset role;
  if exists (select 1 from public.group_events where id in (e,d)) then raise exception 'cascade fail'; end if;
  raise exception 'TEST-OK 142';
end $$;
