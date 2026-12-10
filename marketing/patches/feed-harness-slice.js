const fs = require('fs');
let h = fs.readFileSync(__dirname + '/feed-out.html', 'utf8');
const a = h.indexOf('<div class="prod-feed-list"');
let s = h.slice(a).replace(/<i data-ic="[a-z-]+"><\/i>/g, '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="6"/></svg>');
fs.writeFileSync(__dirname + '/feed-out-list.html', s);
console.log(s.length);
