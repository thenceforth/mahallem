begin;

-- Eski imzalar, üyelik paylaşım yetkisi kontrolünü atlayabildiği için kaldırılır.
drop function if exists public.publish_institution_announcement(uuid, text, text);
drop function if exists public.publish_institution_announcement(uuid, text, text, boolean, text, timestamptz);
drop function if exists public.publish_institution_announcement(uuid, text, text, boolean, text, timestamptz, text, bigint);

commit;
