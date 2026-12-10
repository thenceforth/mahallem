const fs = require('fs');
let css = fs.readFileSync('prod/styles.css', 'utf8').replace(/\r\n/g, '\n');
if (css.indexOf('.share-main') < 0) css += `
/* Herkese açık paylaşım sayfası */
.share-main { max-width: 640px; }
.share-card { padding: 20px; }
.share-head { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.share-head b { font-size: 15.5px; }
.share-head small { display: block; color: var(--prod-muted); font-size: 12.5px; margin-top: 2px; }
.share-avatar { width: 44px; height: 44px; flex: none; border-radius: 13px; display: grid; place-items: center; overflow: hidden; background: var(--prod-brand-soft); color: var(--prod-brand); font-weight: 750; }
.share-avatar img { width: 100%; height: 100%; object-fit: cover; }
.share-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-bottom: 10px; }
.share-confirm { color: var(--prod-brand); font-size: 12.5px; font-weight: 650; }
.share-body { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 16px; line-height: 1.6; }
.share-event { margin: 12px 0 0; color: var(--prod-muted); font-size: 14px; }
.share-poll { display: grid; gap: 6px; margin-top: 14px; }
.share-poll small { color: var(--prod-muted); }
.share-poll-row { position: relative; display: flex; justify-content: space-between; gap: 10px; padding: 9px 12px; border: 1px solid var(--prod-line); border-radius: 10px; overflow: hidden; font-size: 14px; }
.share-poll-row span:not(.share-poll-bar), .share-poll-row b { position: relative; }
.share-poll-bar { position: absolute; inset: 0 auto 0 0; background: color-mix(in srgb, var(--prod-brand) 13%, transparent); }
.share-foot { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--prod-line); }
.share-foot p { margin: 0; color: var(--prod-muted); font-size: 13px; }
.share-about { color: var(--prod-muted); font-size: 13.5px; line-height: 1.55; margin: 16px 4px; }
.share-cta { margin-top: 12px; }
`;
fs.writeFileSync('prod/styles.css', css);
console.log('ok');
