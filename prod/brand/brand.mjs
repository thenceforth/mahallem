// Mahallemiz kurumsal marka modülü (ES module).
// Kullanım:
//   import { BRAND, logoImg } from '/brand/brand.mjs';
//   logoImg(22) // <img class="prod-brand-logo"...>
export const BRAND = Object.freeze({
  name: 'Mahallemiz',
  mark: '/brand/logo-mark.svg',
  markPng: '/icons/icon-512.png?v=2',
  emailMark: 'https://mahallemiz.net/brand/logo-mark-64.png',
  colors: Object.freeze({ green: '#16694C', cream: '#F7F3EC', page: '#F6F1E7', ink: '#173F32' })
});

export function logoUrl() {
  return BRAND.mark;
}

export function logoPngUrl() {
  return BRAND.markPng;
}

export function logoImg(size, className) {
  var px = Number(size) || 22;
  return '<img class="prod-brand-logo' + (className ? ' ' + className : '') + '" src="' + BRAND.mark + '" width="' + px + '" height="' + px + '" alt="">';
}

export default BRAND;
