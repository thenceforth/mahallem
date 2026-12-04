begin;

-- Aynı tabloda gereksiz çoklu permissive politikaları birleştir
drop policy if exists business_documents_admin_read on public.business_documents;
drop policy if exists business_documents_read on public.business_documents;
create policy business_documents_read on public.business_documents for select to authenticated
using ((select public.is_admin()) or public.is_business_manager(business_id));

drop policy if exists business_modules_read on public.business_modules;
drop policy if exists business_modules_write on public.business_modules;
create policy business_modules_read on public.business_modules for select to authenticated using (true);
create policy business_modules_insert on public.business_modules for insert to authenticated with check (public.is_business_manager(business_id));
create policy business_modules_update on public.business_modules for update to authenticated using (public.is_business_manager(business_id)) with check (public.is_business_manager(business_id));
create policy business_modules_delete on public.business_modules for delete to authenticated using (public.is_business_manager(business_id));

drop policy if exists business_sites_public_read on public.business_sites;
drop policy if exists business_sites_read on public.business_sites;
create policy business_sites_read on public.business_sites for select to authenticated
using (((published = true) and exists (select 1 from public.businesses b where b.id = business_sites.business_id and b.status = 'active')) or public.is_business_manager(business_id));

drop policy if exists businesses_admin_read on public.businesses;
drop policy if exists businesses_read on public.businesses;
create policy businesses_read on public.businesses for select to authenticated
using (public.is_admin() or status = 'active' or public.is_business_manager(id));

drop policy if exists event_rsvps_read on public.event_rsvps;
drop policy if exists event_rsvps_write on public.event_rsvps;
create policy event_rsvps_all on public.event_rsvps for all to authenticated
using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- auth.<function>() çağrılarını sorgu başına bir kez değerlendir
alter policy "age_confirmations_self_read" on public.age_confirmations using ((profile_id = (select auth.uid())));
alter policy "appointments_insert" on public.appointments with check ((customer_id = (select auth.uid())));
alter policy "appointments_read" on public.appointments using (((customer_id = (select auth.uid())) OR is_business_manager(business_id)));
alter policy "appointments_update" on public.appointments using (((customer_id = (select auth.uid())) OR is_business_manager(business_id))) with check (((customer_id = (select auth.uid())) OR is_business_manager(business_id)));
alter policy "business_members_read" on public.business_members using (((profile_id = (select auth.uid())) OR is_business_manager(business_id)));
alter policy "business_members_update" on public.business_members using (((profile_id = (select auth.uid())) OR is_business_manager(business_id))) with check (((profile_id = (select auth.uid())) OR is_business_manager(business_id)));
alter policy "comments_delete" on public.comments using ((author_id = (select auth.uid())));
alter policy "comments_insert" on public.comments with check (((author_id = (select auth.uid())) AND has_accepted_terms() AND can_write_feed() AND can_read_post(post_id) AND can_write_content() AND has_current_age_and_consent()));
alter policy "comments_update" on public.comments using ((author_id = (select auth.uid()))) with check ((author_id = (select auth.uid())));
alter policy "digest_preferences_self_read" on public.digest_preferences using ((profile_id = (select auth.uid())));
alter policy "events_insert" on public.events with check (((host_id = (select auth.uid())) AND is_hood_member(hood_id)));
alter policy "events_update" on public.events using ((host_id = (select auth.uid()))) with check ((host_id = (select auth.uid())));
alter policy "group_feedback_read" on public.group_feedback using ((is_group_manager(group_id) OR (created_by = (select auth.uid())) OR ((published = true) AND is_group_member(group_id))));
alter policy "group_members_insert" on public.group_members with check ((profile_id = (select auth.uid())));
alter policy "group_members_read" on public.group_members using (((profile_id = (select auth.uid())) OR (EXISTS ( SELECT 1
   FROM groups g
  WHERE ((g.id = group_members.group_id) AND (g.owner_id = (select auth.uid())))))));
alter policy "group_modules_read" on public.group_modules using ((is_group_member(group_id) OR (EXISTS ( SELECT 1
   FROM groups g
  WHERE ((g.id = group_modules.group_id) AND (g.owner_id = (select auth.uid())))))));
alter policy "groups_insert" on public.groups with check (((owner_id = (select auth.uid())) AND is_hood_member(hood_id)));
alter policy "groups_read" on public.groups using (((deleted_at IS NULL) AND ((owner_id = (select auth.uid())) OR ((visibility = 'hood'::text) AND is_hood_member(hood_id)) OR is_group_member(id))));
alter policy "groups_update" on public.groups using (((owner_id = (select auth.uid())) AND (deleted_at IS NULL))) with check (((owner_id = (select auth.uid())) AND (deleted_at IS NULL)));
alter policy "hood_members_insert" on public.hood_members with check (((profile_id = (select auth.uid())) AND (status = 'member'::text)));
alter policy "hood_members_read" on public.hood_members using (((profile_id = (select auth.uid())) OR is_hood_member(hood_id)));
alter policy "institution_members_read" on public.institution_members using (((profile_id = (select auth.uid())) OR is_institution_member(institution_id) OR is_admin()));
alter policy "institutions_read" on public.institutions using (((status = 'active'::text) OR (owner_id = (select auth.uid())) OR is_institution_member(id) OR is_admin()));
alter policy "notification_preferences_self" on public.notification_preferences using ((profile_id = (select auth.uid()))) with check ((profile_id = (select auth.uid())));
alter policy "notifications_self" on public.notifications using ((profile_id = (select auth.uid()))) with check ((profile_id = (select auth.uid())));
alter policy "post_poll_votes_self" on public.post_poll_votes using ((profile_id = (select auth.uid()))) with check ((profile_id = (select auth.uid())));
alter policy "post_rsvps_self" on public.post_rsvps using ((profile_id = (select auth.uid()))) with check ((profile_id = (select auth.uid())));
alter policy "posts_delete" on public.posts using ((author_id = (select auth.uid())));
alter policy "posts_insert" on public.posts with check (((author_id = (select auth.uid())) AND has_accepted_terms() AND can_write_feed() AND is_hood_member(hood_id) AND can_write_content() AND has_current_age_and_consent()));
alter policy "posts_update" on public.posts using ((author_id = (select auth.uid()))) with check ((author_id = (select auth.uid())));
alter policy "profiles_self_read" on public.profiles using ((id = (select auth.uid())));
alter policy "profiles_self_update" on public.profiles using ((id = (select auth.uid()))) with check ((id = (select auth.uid())));
alter policy "push_subscriptions_self" on public.push_subscriptions using ((profile_id = (select auth.uid()))) with check ((profile_id = (select auth.uid())));
alter policy "reports_insert" on public.reports with check (((reporter_id = (select auth.uid())) AND has_accepted_terms()));
alter policy "reports_self_read" on public.reports using ((reporter_id = (select auth.uid())));
alter policy "resident_verifications_read" on public.resident_verifications using (((profile_id = (select auth.uid())) OR is_admin()));
alter policy "user_blocks_self" on public.user_blocks using ((blocker_id = (select auth.uid()))) with check ((blocker_id = (select auth.uid())));
alter policy "user_devices_self_read" on public.user_devices using ((profile_id = (select auth.uid())));
alter policy "user_mfa_self" on public.user_mfa using ((profile_id = (select auth.uid()))) with check ((profile_id = (select auth.uid())));
alter policy "user_security_self" on public.user_security using ((profile_id = (select auth.uid()))) with check ((profile_id = (select auth.uid())));

commit;
