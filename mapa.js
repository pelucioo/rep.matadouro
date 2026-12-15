// Mapa da Casa: a república e os lugares próximos (posições e tempos tirados do Google Maps).
(() => {
  const el = document.getElementById("casa-mapa");
  if (!el || !window.L) return;

  const lugares = {
    casa:       { nome: "República Matadouro", info: "R. Rafael de Abreu Sampaio Vidal, 2411 · Centro", pos: [-22.0072383, -47.8832492], casa: true },
    jau:        { nome: "Jaú Serve", info: "Mercado mais próximo · 13 min a pé", pos: [-22.004746, -47.890468], lado: "cima" },
    rodoviaria: { nome: "Rodoviária", info: "11 min a pé", pos: [-22.0054, -47.88953], lado: "" },
    usp:        { nome: "USP", info: "Entrada da Matemática (ICMC) · 19 min a pé · 5 min de bike", pos: [-22.0062972, -47.8952052], lado: "esq" },
    ufscar:     { nome: "UFSCar", info: "De ônibus, com ponto perto de casa", pos: [-21.9839942, -47.8815371], lado: "esq" }
  };

  const toque = window.matchMedia("(pointer: coarse)").matches;
  const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const mapa = L.map(el, {
    scrollWheelZoom: false,   // a roda do mouse continua rolando a página
    dragging: !toque,         // no celular, um dedo rola a página; dois dedos dão zoom
    zoomSnap: 0.5
  });

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapa);

  const marcadores = {};
  Object.entries(lugares).forEach(([id, l]) => {
    const icone = l.casa
      ? L.divIcon({ className: "pino pino-casa", html: '<img src="img/logo.webp" alt="">', iconSize: [44, 44], iconAnchor: [22, 22], popupAnchor: [0, -24] })
      : L.divIcon({ className: "pino" + (l.lado ? " pino-" + l.lado : ""), html: '<span class="pino-ponto"></span><span class="pino-nome">' + l.nome + "</span>", iconSize: [14, 14], iconAnchor: [7, 7], popupAnchor: [0, -10] });
    const rota = "https://www.google.com/maps/dir/?api=1&origin=" + lugares.casa.pos.join(",") + "&destination=" + l.pos.join(",") + "&travelmode=walking";
    const popup = "<strong>" + l.nome + "</strong><br>" + l.info + (l.casa ? "" : '<br><a href="' + rota + '" target="_blank" rel="noopener">como chegar ↗</a>');
    marcadores[id] = L.marker(l.pos, { icon: icone, title: l.nome, keyboard: true, zIndexOffset: l.casa ? 1000 : 0 })
      .bindPopup(popup)
      .addTo(mapa);
  });

  const todos = L.latLngBounds(Object.values(lugares).map(l => l.pos));
  const enquadrar = () => mapa.fitBounds(todos, { paddingTopLeft: [48, 30], paddingBottomRight: [30, 30], animate: false });
  enquadrar();

  // O mapa nasce dentro de um painel escondido (no computador); refaz as medidas quando aparece ou muda de tamanho.
  let medida = "";
  new ResizeObserver(() => {
    const agora = el.offsetWidth + "x" + el.offsetHeight;
    if (!el.offsetWidth || agora === medida) return;
    medida = agora;
    mapa.invalidateSize();
    enquadrar();
  }).observe(el);

  const botoes = [...document.querySelectorAll(".local-lugares button")];
  botoes.forEach(b => b.addEventListener("click", () => {
    const id = b.dataset.lugar;
    botoes.forEach(o => o.setAttribute("aria-pressed", String(o === b)));
    if (id === "casa") enquadrar();
    else mapa.flyTo(lugares[id].pos, 16, { animate: !semMovimento, duration: 0.8 });
    marcadores[id].openPopup();
  }));
})();
