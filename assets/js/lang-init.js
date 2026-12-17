/* Early zero-flash language selector: ?lang=zh|en > localStorage > en */
(function () {
  var l = new URLSearchParams(location.search).get('lang');
  if (l !== 'zh' && l !== 'en') {
    try { l = localStorage.getItem('rf-lang'); } catch (e) {}
  }
  if (l !== 'zh' && l !== 'en') l = 'en';
  document.documentElement.dataset.lang = l;
  document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en';
})();
