// Barra lateral (escritorio) y barra inferior (móvil) comunes a las vistas de la app.
// shortcut: se inyecta con JS para no repetir el marcado en cada maqueta; en React será un componente.
(() => {
  const page = document.body.dataset.page;
  const I = {
    inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    consulta: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
    guias: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7M8 11h5"/>',
    historial: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  };
  const items = [['inicio', 'Inicio', 'inicio.html'], ['consulta', 'Consultar', 'consulta.html'], ['guias', 'Guías', 'guia.html'], ['historial', 'Historial', '#'], ['perfil', 'Perfil', 'perfil.html']];
  const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
  const link = ([k, t, h]) => `<a href="${h}"${k === page ? ' aria-current="page"' : ''}>${svg(k)}${t}</a>`;
  const logo = '<a class="logo" href="inicio.html" style="color:#fff"><img src="../logo/a-horizontal-oscuro.svg" alt="LexIA" height="36" style="height:36px;width:auto;display:block"></a>';

  document.querySelector('.shell').insertAdjacentHTML('afterbegin', `
    <aside class="side dark" aria-label="Navegación principal">
      ${logo}
      <a class="btn btn--primary btn--sm" href="consulta.html">+ Nueva consulta</a>
      <ul class="nav">${items.map(i => `<li>${link(i)}</li>`).join('')}</ul>
      <div class="biz"><b>Dulcería La Ceiba S.R.L.</b>MIPYME · La Habana<span class="net">Sin conexión: guías disponibles</span></div>
    </aside>`);
  document.querySelector('.main').insertAdjacentHTML('afterbegin', `
    <header class="topbar dark">${logo}<a class="ref" href="perfil.html" style="background:transparent;color:var(--ink-300);border-color:var(--line-dark)">Perfil</a></header>`);
  document.body.insertAdjacentHTML('beforeend', `
    <nav class="tabbar" aria-label="Navegación principal">${items.map(link).join('')}</nav>
    <div class="ilus-note">Maqueta · textos jurídicos ilustrativos</div>`);
})();
