const fs = require('fs');
const p = require('path').join(__dirname, '..', 'gonullu-modulleri-2026-12-08.sql');
let s = fs.readFileSync(p, 'utf8');
const a = "    if r.hood_id is null then select hood_id into r.hood_id from public.institutions where id = r.institution_id; end if;\n    insert into public.groups (hood_id, owner_id, name, description, kind, visibility, institution_id)\n    values (r.hood_id,";
const b = "    insert into public.groups (hood_id, owner_id, name, description, kind, visibility, institution_id)\n    values (coalesce(r.hood_id, (select i2.hood_id from public.institutions i2 where i2.id = r.institution_id)),";
if (s.split(a).length !== 2) throw new Error('yok');
s = s.replace(a, b);
fs.writeFileSync(p, s, 'utf8');
console.log('ok');
