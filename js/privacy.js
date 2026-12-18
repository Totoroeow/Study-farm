// privacy.js — shows the language the player chose in the game first.
if (localStorage.getItem('studyfarm.lang') === 'ar') {
  const main = document.querySelector('main'), ar = document.getElementById('ar');
  main.insertBefore(ar, document.getElementById('en'));
  document.documentElement.lang = 'ar'; document.documentElement.dir = 'rtl';
  document.title = 'الخصوصية · مزرعة المذاكرة';
}
