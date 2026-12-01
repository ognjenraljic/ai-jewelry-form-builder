// Tema portala prije prvog crtanja (CSP ne dozvoljava inline skriptu): vrijednost iz localStorage jl_theme.
try { var t = localStorage.getItem('jl_theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}
