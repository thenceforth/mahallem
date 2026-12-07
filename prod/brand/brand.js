(function (root) {
  'use strict';
  var mark = '/brand/logo-mark.svg';
  var brand = {
    name: 'Mahallemiz',
    mark: mark,
    markPng: '/icons/icon-512.png?v=2',
    emailMark: 'https://mahallemiz.net/brand/logo-mark-64.png',
    colors: { green: '#16694C', cream: '#F7F3EC', page: '#F6F1E7', ink: '#173F32' },
    logoImg: function (size, className) {
      var px = Number(size) || 22;
      return '<img class="prod-brand-logo' + (className ? ' ' + className : '') + '" src="' + mark + '" width="' + px + '" height="' + px + '" alt="">';
    },
    logoUrl: function () { return mark; },
    logoPngUrl: function () { return brand.markPng; }
  };
  root.MHBrand = brand;
  if (!root.MHMods) root.MHMods = {};
  root.MHMods.brand = brand;
})(typeof window !== 'undefined' ? window : globalThis);
