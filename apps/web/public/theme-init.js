// Applique le thème choisi (clair/sombre) avant le premier rendu pour éviter un flash.
try {
  var t = localStorage.getItem('cocon-theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) {}
