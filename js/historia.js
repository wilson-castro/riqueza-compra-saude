// A parte guiada do site. Um gráfico de bolhas fica parado na tela enquanto o texto rola, e cada
// passo do texto diz qual estado o gráfico deve mostrar. Depois vêm o gráfico da COVID-19 e o
// retrato do Brasil.

import { HALO, ANO_MIN, ANO_MAX, REGIOES, REGIOES4, RENDA, TINTA, TINTA_2, CURTO, fmt, tip,
         reduzMovimento } from "./base.js";
import { criarBolhas, modoCor, legendaResiduo } from "./bolhas.js";
import { criarEscolhaPaises, PALETA_DESTAQUE } from "./destaque.js";
import { meuPais, COR_MEU_PAIS } from "./meupais.js";

// Estado do gráfico em cada passo. O índice segue a ordem dos elementos .passo no HTML.
// As notas repetem dentro do gráfico um fato que já está no texto do passo.
// Dois passos usam a cor para mostrar a distância até a linha de tendência da expectativa de vida.
// Os demais usam a cor da região.
const PASSOS = [
  { x: "pib_pc_ppp", y: "expectativa_vida", t: 1990, sel: [] },
  { x: "pib_pc_ppp", y: "expectativa_vida", t: 2024, de: 1990, sel: [] },
  { x: "pib_pc_ppp", y: "expectativa_vida", t: 2024, de: 1990, sel: ["CHN", "IND"],
    notas: [{ iso3: "CHN", texto: "PIB per capita 13,6 vezes maior", lado: "direita" }, { iso3: "IND", texto: "De 58,6 para 72,0 anos", lado: "esquerda" }] },
  { x: "pib_pc_ppp", y: "expectativa_vida", t: 2023, sel: ["NGA", "ETH"], cor: "residuo",
    notas: [{ iso3: "NGA", texto: "15 anos abaixo da linha" }, { iso3: "ETH", texto: "Renda menor, expectativa de vida maior" }] },
  { x: "pib_pc_ppp", y: "expectativa_vida", t: 2023, sel: ["NGA", "SLB", "BRA"], cor: "residuo", layout: "fila",
    notas: [{ iso3: "NGA", texto: "15,3 anos abaixo" }, { iso3: "SLB", texto: "7,1 anos acima" }] },
  { x: "pib_pc_ppp", y: "fecundidade", t: 2024, de: 1990, sel: ["KOR", "NGA", "BGD"],
    notas: [{ iso3: "KOR", texto: "0,75 filho por mulher" }, { iso3: "BGD", texto: "De 4,5 para 2,1 filhos" }] },
  { x: "pib_pc_ppp", y: "populacao_65_mais", t: 2024, de: 1990, sel: ["JPN", "CHN"], rastro: false,
    notas: [{ iso3: "JPN", texto: "29,8% com 65 anos ou mais" }] },
  { x: "pib_pc_ppp", y: "diferenca_vida_genero", t: 2023, sel: ["UKR", "TGO", "BRA"], r: true,
    notas: [{ iso3: "UKR", texto: "Mulheres vivem 13,3 anos a mais" }, { iso3: "TGO", texto: "0,4 ano" }] },
  { x: "pib_pc_ppp", y: "fecundidade_adolescente", t: 2023, de: 1990, sel: ["BRA", "NER", "KOR"], curva: true, r: true,
    notas: [{ iso3: "NER", texto: "145 por mil" }, { iso3: "BRA", texto: "42,7 por mil" }] },
];

export function iniciarHistoria(D) {
  const svgNo = document.getElementById("svgHistoria");
  const anoLegenda = document.getElementById("anoHistoria");
  const barra = document.getElementById("barraProgresso");
  const repetir = document.getElementById("repetir");
  const legenda = document.getElementById("legendaHistoria");
  const legenda4 = Object.values(REGIOES4)
    .map(r => `<span class="item"><i class="bola" style="--c:${r.cor}"></i>${r.nome}</span>`).join("");
  let legendaDesenhada = "";
  function desenharLegenda() {
    const chave = modoCor(estado) + "|" + estado.y;
    if (chave === legendaDesenhada) return;
    legendaDesenhada = chave;
    legenda.innerHTML = modoCor(estado) === "residuo" ? legendaResiduo(D, estado.y) : legenda4;
  }
  const estado = { x: "pib_pc_ppp", y: "expectativa_vida", t: 1990, cor: "regiao",
                   selecionados: new Set(), foco: null, rastro: true, curva: false, mostrarR: false };
  // A altura livre desconta as legendas e as margens do cartão.
  const fixo = svgNo.closest(".grafico-fixo");
  const cartao = svgNo.parentElement;
  const numero = v => parseFloat(v) || 0;
  function alturaLivre() {
    const estiloFixo = getComputedStyle(fixo), estiloCartao = getComputedStyle(cartao);
    const outros = [...cartao.children].filter(no => no !== svgNo && !no.hidden);
    const ocupado = outros.reduce((soma, no) => {
      const estilo = getComputedStyle(no);
      return soma + no.getBoundingClientRect().height + numero(estilo.marginTop) + numero(estilo.marginBottom);
    }, 0);
    return fixo.clientHeight - numero(estiloFixo.paddingTop) - numero(estiloFixo.paddingBottom)
      - numero(estiloCartao.paddingTop) - numero(estiloCartao.paddingBottom)
      - ocupado - outros.length * numero(estiloCartao.rowGap);
  }
  const grafico = criarBolhas(svgNo, D, { alturaMax: Infinity, proporcaoLarga: 1 / 1.8, alturaLivre });
  let quadro = null, passoAtual = -1, esperaAnimar = null;

  let redesenho = null;
  // Legenda de tamanho com três círculos concêntricos, alinhados pela base, na mesma escala de raio
  // das bolhas. Cada valor fica ao lado do topo do seu círculo, ligado por um traço curto.
  const svgTamanho = d3.select("#tamanhoHistoria");
  let raioDesenhado = 0;
  function legendaTamanho() {
    const refs = [[5e8, "500 mi"], [1e8, "100 mi"], [1e7, "10 mi"]];
    const rMax = grafico.raio(5e8);
    if (!rMax || rMax === raioDesenhado) return;
    raioDesenhado = rMax;
    const H = 2 * rMax + 8, W = 2 * rMax + 52;
    svgTamanho.attr("width", W).attr("height", H).attr("viewBox", `0 0 ${W} ${H}`);
    const pos = refs.map(([v, rot]) => ({ r: grafico.raio(v), rot }));
    const g = svgTamanho.selectAll("g").data(pos).join(ent => {
      const s = ent.append("g");
      s.append("circle"); s.append("line"); s.append("text");
      return s;
    });
    const topo = p => H - 1 - 2 * p.r;
    g.select("circle").attr("cx", rMax).attr("cy", p => H - 1 - p.r).attr("r", p => p.r);
    g.select("line").attr("x1", rMax).attr("x2", 2 * rMax + 6).attr("y1", topo).attr("y2", topo);
    g.select("text").attr("x", 2 * rMax + 9).attr("y", topo).attr("dy", "0.35em").text(p => p.rot);
  }
  // Metadados do gráfico, que mudam a cada passo e a cada ano.
  const sobre = document.getElementById("sobreHistoria");
  const dialogoSobre = document.getElementById("dialogoSobre");
  document.getElementById("abrirSobre").addEventListener("click", () => dialogoSobre.showModal());
  // Os botões "O que é correlação?" da história e do painel abrem a mesma janela.
  const dialogoCorrelacao = document.getElementById("dialogoCorrelacao");
  document.querySelectorAll(".abrir-correlacao").forEach(b => b.addEventListener("click", () => dialogoCorrelacao.showModal()));
  document.getElementById("fecharCorrelacao").addEventListener("click", () => dialogoCorrelacao.close());
  dialogoCorrelacao.addEventListener("click", ev => { if (ev.target === dialogoCorrelacao) dialogoCorrelacao.close(); });
  // O botão do primeiro passo abre a mesma janela já na explicação da PPC.
  document.querySelectorAll(".abrir-ppc").forEach(b => b.addEventListener("click", () => {
    dialogoSobre.showModal();
    document.getElementById("explicaPPC").scrollIntoView({ block: "start" });
  }));
  document.getElementById("fecharSobre").addEventListener("click", () => dialogoSobre.close());
  // Clicar fora da janela também fecha.
  dialogoSobre.addEventListener("click", ev => { if (ev.target === dialogoSobre) dialogoSobre.close(); });
  let sobreDesenhado = "";
  function atualizarSobre(r) {
    const eixo = c => `${D.META[c].nome}, em ${D.META[c].unidade}. Escala ${D.ehLog(c) ? "logarítmica, em que distâncias iguais multiplicam o valor pelo mesmo número. De 1 a 10 ocupa o mesmo espaço que de 10 a 100" : "linear"}.`;
    const corTexto = modoCor(estado) === "residuo"
      ? "Distância até a linha tracejada, que é a reta de tendência do ano. Laranja fica abaixo e azul-petróleo fica acima."
      : "Região do país, em cinco grupos.";
    const linhas = [
      ["Fonte", "World Development Indicators, do Banco Mundial, versão de 08/10/2026."],
      ["Ano", String(r.ano)],
      ["Países no gráfico", `${r.visiveis} de ${D.info.size}. Quem não tem os dois dados no ano fica de fora.`],
      ["Eixo horizontal", eixo(estado.x)],
      ["Eixo vertical", eixo(estado.y)],
      ["Tamanho", "População. A área da bolha é proporcional ao número de habitantes."],
      ["Cor", corTexto],
    ];
    const html = linhas.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join("");
    if (html !== sobreDesenhado) { sobreDesenhado = html; sobre.innerHTML = html; }
  }

  function mostrar(dur = 0) {
    desenharLegenda();
    const r = grafico.atualizar(estado, { dur });
    atualizarSobre(r);
    legendaTamanho();
    pintarRefs();
    // Durante uma transição o gráfico não desenha os rastros. Ao fim dela, um novo desenho os traz de volta.
    clearTimeout(redesenho);
    if (dur) redesenho = setTimeout(() => grafico.atualizar(estado), dur + 30);
    anoLegenda.textContent = Math.min(ANO_MAX, Math.floor(estado.t));
    // Barra fina que mostra em que ponto do período de 1990 a 2024 o gráfico está.
    barra.value = estado.t;
    barra.style.setProperty("--pct", `${(estado.t - ANO_MIN) / (ANO_MAX - ANO_MIN) * 100}%`);
    barra.setAttribute("aria-valuetext", String(Math.min(ANO_MAX, Math.floor(estado.t))));
  }

  // Leva o tempo de um ano a outro a 3 anos por segundo, cerca de 11 segundos de 1990 a 2024.
  // Quem pediu menos movimento no sistema vai direto ao ano final.
  // As notas do passo só aparecem quando o tempo chega ao ano final, porque falam desse ano.
  function animar(de, ate) {
    cancelAnimationFrame(quadro);
    const notas = PASSOS[passoAtual]?.notas ?? [];
    if (reduzMovimento()) { estado.t = ate; estado.notas = notas; mostrar(); return; }
    estado.t = de;
    estado.notas = [];
    let antes = null;
    const passo = agora => {
      if (antes != null) estado.t = Math.min(ate, estado.t + (agora - antes) / 1000 * 3);
      antes = agora;
      if (estado.t >= ate) estado.notas = notas;
      mostrar();
      if (estado.t < ate) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  }

  function irParaPasso(i) {
    if (i === passoAtual) return;
    passoAtual = i;
    const p = PASSOS[i];
    cancelAnimationFrame(quadro);
    clearTimeout(esperaAnimar);
    const mudaEixo = p.x !== estado.x || p.y !== estado.y;
    Object.assign(estado, { x: p.x, y: p.y, selecionados: new Set(p.sel), foco: p.foco ?? null,
                            curva: !!p.curva, mostrarR: !!p.r, cor: p.cor ?? "regiao",
                            layout: p.layout ?? "dispersao", rastro: p.rastro ?? true, notas: p.notas ?? [] });
    repetir.hidden = p.de == null && p.layout !== "fila";
    if (p.de != null && (mudaEixo || estado.t < p.t)) estado.notas = [];
    // Com os mesmos eixos, o tempo segue de onde está, sem voltar ao começo. Assim, passar de
    // uma parte para a seguinte não reinicia a animação que já estava em andamento.
    if (!mudaEixo) {
      if (p.de != null && estado.t < p.t) animar(estado.t, p.t);
      else { estado.t = p.de != null ? Math.max(estado.t, p.t) : p.t; mostrar(reduzMovimento() ? 0 : 600); }
    } else {
      estado.t = p.de ?? p.t;
      mostrar(reduzMovimento() || p.rastro === false ? 0 : 1400);
      if (p.de != null) esperaAnimar = setTimeout(() => passoAtual === i && animar(p.de, p.t), reduzMovimento() ? 0 : 1500);
    }
  }
  // Arrastar a barra de progresso para a animação e leva o gráfico ao ano escolhido. As notas do
  // passo só aparecem quando o ano é o do passo, porque falam daquele ano.
  barra.addEventListener("input", () => {
    // Para a animação em curso e a que estava agendada para começar depois da troca de passo.
    cancelAnimationFrame(quadro);
    clearTimeout(esperaAnimar);
    clearTimeout(redesenho);
    estado.t = +barra.value;
    const p = PASSOS[passoAtual];
    estado.notas = p && Math.floor(estado.t) === p.t ? (p.notas ?? []) : [];
    mostrar();
  });
  // No passo da fila, a animação é a troca do gráfico de dispersão pela fila. Repetir mostra a
  // dispersão de novo e depois leva as bolhas para a fila.
  function repetirFila(p) {
    cancelAnimationFrame(quadro);
    clearTimeout(esperaAnimar);
    if (reduzMovimento()) return;
    const i = passoAtual;
    Object.assign(estado, { layout: "dispersao", notas: [] });
    mostrar(600);
    esperaAnimar = setTimeout(() => {
      if (passoAtual !== i) return;
      Object.assign(estado, { layout: "fila", notas: p.notas ?? [] });
      mostrar(1400);
    }, 1200);
  }
  repetir.addEventListener("click", () => {
    const p = PASSOS[passoAtual];
    if (p?.de != null) animar(p.de, p.t);
    else if (p?.layout === "fila") repetirFila(p);
  });

  // Nomes de países e regiões no texto ganham a cor que têm no gráfico. Passar o mouse ou o foco
  // do teclado sobre o nome destaca o país, ou deixa só a região em evidência.
  const refs = [...document.querySelectorAll("#historia .ref")];
  function pintarRefs() {
    for (const r of refs) {
      const c = r.dataset.iso3 ? grafico.corDe(r.dataset.iso3)
        : modoCor(estado) === "regiao" ? REGIOES4[r.dataset.regiao]?.cor : null;
      r.style.setProperty("--c", c ?? "transparent");
    }
  }
  for (const r of refs) {
    const entrar = () => {
      if (r.dataset.iso3) grafico.destacar(r.dataset.iso3);
      else { estado.foco = r.dataset.regiao; mostrar(); }
    };
    const sair = () => {
      if (r.dataset.iso3) grafico.destacar(null);
      else { estado.foco = PASSOS[passoAtual]?.foco ?? null; mostrar(); }
    };
    r.addEventListener("mouseenter", entrar);
    r.addEventListener("focus", () => {
      ativarPasso(r.closest(".passo"));
      entrar();
    });
    r.addEventListener("mouseleave", sair);
    r.addEventListener("blur", sair);
  }

  // O passo ativo é o que cruza a faixa do meio da tela.
  const passos = [...document.querySelectorAll("#historia .passo")];
  function ativarPasso(passo) {
    const n = +passo.dataset.passo;
    passos.forEach(p => {
      p.classList.toggle("ativo", p === passo);
      p.classList.toggle("passado", +p.dataset.passo < n);
    });
    irParaPasso(n);
  }
  let observadorPassos;
  function observarPassos() {
    observadorPassos?.disconnect();
    const celular = matchMedia("(max-width: 820px)").matches;
    const topo = Math.round(innerHeight * (celular ? 0.75 : 0.45));
    const base = Math.round(innerHeight * (celular ? 0.15 : 0.45));
    observadorPassos = new IntersectionObserver(entradas => {
      for (const e of entradas) {
        if (e.isIntersecting) ativarPasso(e.target);
      }
    }, { rootMargin: `-${topo}px 0px -${base}px 0px` });
    passos.forEach(p => observadorPassos.observe(p));
  }
  observarPassos();
  addEventListener("resize", observarPassos);

  // A parte colorida da linha do tempo vai até a altura do meio da tela.
  const trilho = document.querySelector(".trilho-historia");
  const cheio = document.getElementById("trilhoCheio");
  let agendado = false;
  function encherTrilho() {
    agendado = false;
    const r = trilho.getBoundingClientRect();
    const fracao = Math.max(0, Math.min(1, (innerHeight / 2 - r.top) / r.height));
    cheio.style.height = `${fracao * 100}%`;
  }
  addEventListener("scroll", () => { if (!agendado) { agendado = true; requestAnimationFrame(encherTrilho); } }, { passive: true });
  encherTrilho();
  mostrar();
  const observarAltura = new ResizeObserver(() => requestAnimationFrame(() => grafico.redimensionar()));
  observarAltura.observe(fixo);
  [...cartao.children].filter(no => no !== svgNo).forEach(no => observarAltura.observe(no));
  document.fonts.ready.then(() => grafico.redimensionar());
  addEventListener("resize", () => grafico.redimensionar());
  meuPais.aoMudar(() => mostrar());

  covid(D);
  brasil(D);
}

// ---------- COVID-19, com a expectativa de vida de todos os países de 2010 a 2024 ----------
// Cada país é uma linha fina e apagada na cor da sua região. O Brasil e o mundo começam
// destacados. O leitor pode deixar só uma região em evidência e destacar outros países.
function covid(D) {
  const svg = d3.select("#svgCovid");
  const c = "expectativa_vida", A0 = 2010;
  let destacados = ["BRA"];
  let foco = null;
  let meuOculto = false;
  const serieDe = iso3 => {
    const fonte = D.linhaDe.has(iso3) ? [...D.linhaDe.get(iso3).values()] : D.agregadoDe.get(iso3);
    return fonte.filter(d => d.ano >= A0 && d[c] != null).sort((a, b) => a.ano - b.ano);
  };
  const todas = [...D.linhaDe.keys()].map(iso3 => ({ iso3, pts: serieDe(iso3) }));
  const min = d3.min(todas, s => d3.min(s.pts, d => d[c]));
  const max = d3.max(todas, s => d3.max(s.pts, d => d[c]));
  const dominioY = [Math.ceil(min / 5) * 5 - 5, Math.floor(max / 5) * 5 + 5];
  const marcasY = d3.range(dominioY[0], dominioY[1] + 1, 10);
  const escolha = criarEscolhaPaises(document.getElementById("escolhaCovid"), D, {
    obter: () => destacados,
    mudar: lista => {
      if (destacados.includes(meuPais.obter()) && !lista.includes(meuPais.obter())) meuOculto = true;
      destacados = lista;
      desenhar();
    },
    cor: iso3 => iso3 === meuPais.obter() ? COR_MEU_PAIS : null,
  });
  const corDe = iso3 => iso3 === meuPais.obter() ? COR_MEU_PAIS : escolha.cor(iso3);
  meuPais.aoMudar(() => { meuOculto = false; desenhar(); });

  function controles() {
    const itens = [[null, "Todas as regiões", null], ...Object.entries(REGIOES4).map(([k, v]) => [k, v.nome, v.cor])];
    d3.select("#legendaCovid").selectAll("button").data(itens).join("button").attr("type", "button")
      .attr("class", d => d[0] ? null : "sem-bola")
      .style("--c", d => d[2]).text(d => d[1])
      .attr("aria-pressed", d => d[0] === foco)
      // Clicar de novo na região escolhida volta a mostrar todas.
      .on("click", (e, d) => { foco = foco === d[0] ? null : d[0]; desenhar(); });
    escolha.atualizar();
  }

  function desenhar() {
    controles();
    const meu = meuPais.obter();
    const comMeu = meu && !meuOculto && !destacados.includes(meu) ? [...destacados, meu] : destacados;
    const visivel = iso3 => !foco || D.info.get(iso3).regiao4 === foco;
    const series = comMeu.filter(visivel).map(iso3 => ({
      iso3, nome: D.info.get(iso3).pais, cor: corDe(iso3), largura: iso3 === meu ? 3 : 2.6,
    }));
    series.push({ iso3: "WLD", nome: "Mundo", cor: TINTA, largura: 2, traco: "6 4" });
    const W = svg.node().clientWidth;
    const m = { t: 16, r: W < 560 ? Math.min(124, W * 0.34) : 216, b: 30, l: 40 };
    const espacoRotulo = 18;
    const H = Math.max(340, Math.min(520, W * 0.6), m.t + m.b + series.length * espacoRotulo);
    const fimX = W - m.r;
    svg.attr("height", H).selectAll("*").remove();
    const x = d3.scaleLinear().domain([A0, ANO_MAX]).range([m.l, fimX]);
    const y = d3.scaleLinear().domain(dominioY).range([H - m.b, m.t]);
    svg.append("defs").append("clipPath").attr("id", "corteCovid").append("rect")
      .attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b);
    svg.append("rect").attr("class", "faixa-covid").attr("x", x(2019.5)).attr("width", x(2021.5) - x(2019.5))
      .attr("y", m.t).attr("height", H - m.t - m.b);
    svg.append("text").attr("class", "nota-grafico").attr("x", x(2020.5)).attr("y", m.t + 14)
      .attr("text-anchor", "middle").text("2020 e 2021");
    svg.append("g").attr("class", "grade").attr("transform", `translate(${W - m.r},0)`)
      .call(d3.axisLeft(y).tickValues(marcasY).tickSize(W - m.l - m.r).tickFormat(""));
    svg.append("g").attr("class", "eixo").attr("transform", `translate(0,${H - m.b})`)
      .call(d3.axisBottom(x).ticks(W < 560 ? 4 : 8).tickFormat(d3.format("d")).tickSize(0).tickPadding(8))
      .select(".domain").remove();
    svg.append("g").attr("class", "eixo").attr("transform", `translate(${m.l},0)`)
      .call(d3.axisLeft(y).tickValues(marcasY).tickSize(0).tickPadding(8)).select(".domain").remove();
    const linha = d3.line().x(d => x(d.ano)).y(d => y(d[c]));
    // As linhas da região em foco ficam por cima e mais fortes. As outras quase somem.
    svg.append("g").attr("clip-path", "url(#corteCovid)").selectAll("path")
      .data(todas.slice().sort((a, b) => d3.ascending(visivel(a.iso3), visivel(b.iso3)))).join("path")
      .attr("class", "linha-pais").attr("d", d => linha(d.pts))
      .attr("stroke", d => REGIOES4[D.info.get(d.iso3).regiao4]?.cor ?? TINTA_2)
      .attr("stroke-opacity", d => !visivel(d.iso3) ? 0.05 : foco ? 0.6 : 0.2)
      .attr("stroke-width", d => foco && visivel(d.iso3) ? 1.4 : 1);

    // Tudo o que é linha fica dentro do recorte da área do gráfico, inclusive o destaque do mouse.
    const frente = svg.append("g").attr("clip-path", "url(#corteCovid)");
    const rotulos = svg.append("g");
    for (const sr of series) {
      // Um contorno branco por baixo separa a linha destacada das linhas finas.
      frente.append("path").attr("d", linha(serieDe(sr.iso3))).attr("fill", "none").attr("stroke", HALO)
        .attr("stroke-width", sr.largura + 3).attr("stroke-linejoin", "round");
      frente.append("path").attr("d", linha(serieDe(sr.iso3))).attr("fill", "none").attr("stroke", sr.cor)
        .attr("stroke-width", sr.largura).attr("stroke-dasharray", sr.traco ?? null).attr("stroke-linejoin", "round");
    }
    // Separa os rótulos e mantém todos dentro da altura disponível.
    const pontas = series.map(s => ({ s, ponto: serieDe(s.iso3).at(-1) })).filter(p => p.ponto)
      .map(({ s, ponto }) => ({ s, x: x(ponto.ano), y: y(ponto[c]), rotuloY: y(ponto[c]) }))
      .sort((a, b) => a.y - b.y);
    let limite = m.t;
    for (const p of pontas) {
      p.rotuloY = Math.max(p.rotuloY, limite);
      limite = p.rotuloY + espacoRotulo;
    }
    limite = H - m.b;
    for (const p of pontas.slice().reverse()) {
      p.rotuloY = Math.min(p.rotuloY, limite);
      limite = p.rotuloY - espacoRotulo;
    }
    for (const p of pontas) {
      if (p.y !== p.rotuloY || p.x !== fimX) {
        rotulos.append("line").attr("x1", p.x).attr("x2", fimX + 8)
          .attr("y1", p.y).attr("y2", p.rotuloY).attr("stroke", p.s.cor).attr("stroke-width", 1);
      }
      rotulos.append("line").attr("x1", fimX + 8).attr("x2", fimX + 18).attr("y1", p.rotuloY).attr("y2", p.rotuloY)
        .attr("stroke", p.s.cor).attr("stroke-width", 2.4).attr("stroke-dasharray", p.s.traco ?? null);
      const texto = rotulos.append("text").attr("class", "rotulo-serie")
        .attr("x", fimX + 22).attr("y", p.rotuloY).attr("dy", "0.35em").text(p.s.nome);
      let curto = p.s.nome;
      while (curto.length > 1 && texto.node().getComputedTextLength() > m.r - 26) {
        curto = curto.slice(0, -1);
        texto.text(curto + "…");
      }
      texto.append("title").text(p.s.nome);
    }
    const sobre = svg.append("path").attr("fill", "none").attr("stroke", TINTA).attr("stroke-width", 2)
      .attr("clip-path", "url(#corteCovid)");
    const rotSobre = svg.append("text").attr("class", "rotulo-pais");
    const guia = svg.append("line").attr("y1", m.t).attr("y2", H - m.b).attr("stroke", TINTA_2).attr("opacity", 0);
    // Busca a linha mais próxima do ponteiro e o valor no ano mais próximo.
    function linhaMaisProxima(ev) {
      const [px, py] = d3.pointer(ev);
      const tempo = x.invert(px);
      const ano = Math.round(tempo);
      let melhor = null, dist = Infinity;
      for (const sr of todas) {
        if (!visivel(sr.iso3)) continue;
        const direita = d3.bisector(p => p.ano).left(sr.pts, tempo);
        const antes = sr.pts[direita - 1], depois = sr.pts[direita];
        const d = sr.pts.find(p => p.ano === ano);
        if (!d) continue;
        const valor = antes && depois ? antes[c] + (depois[c] - antes[c]) * (tempo - antes.ano) / (depois.ano - antes.ano) : d[c];
        const distancia = Math.abs(y(valor) - py);
        if (distancia < dist || (distancia === dist && comMeu.includes(sr.iso3))) {
          dist = distancia;
          melhor = { s: sr, d };
        }
      }
      return { ano, melhor };
    }
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", fimX - m.l).attr("height", H - m.t - m.b)
      .attr("fill", "transparent").style("cursor", "pointer")
      .on("mousemove", ev => {
        const { ano, melhor } = linhaMaisProxima(ev);
        guia.attr("x1", x(ano)).attr("x2", x(ano)).attr("opacity", 0.5);
        if (!melhor) return;
        sobre.attr("d", linha(melhor.s.pts));
        const nome = D.info.get(melhor.s.iso3).pais;
        const yRot = Math.max(m.t + 12, Math.min(H - m.b - 6, y(melhor.d[c]) - 8));
        rotSobre.attr("x", Math.max(m.l, Math.min(x(ano) + 6, fimX - 150))).attr("y", yRot).text(nome);
        const v = iso3 => serieDe(iso3).find(p => p.ano === ano)?.[c];
        tip.mostrar(ev, `<b>${ano}</b><dl><dt>${nome}</dt><dd>${fmt(melhor.d[c])} anos</dd>` +
          series.map(sr => `<dt>${sr.nome}</dt><dd>${fmt(v(sr.iso3))} anos</dd>`).join("") +
          `</dl><i>Clique para ${comMeu.includes(melhor.s.iso3) ? "tirar o destaque" : "destacar este país"}</i>`);
      })
      // Clicar numa linha destacada tira o destaque, para o clique poder ser desfeito.
      .on("click", ev => {
        const { melhor } = linhaMaisProxima(ev);
        if (!melhor) return;
        const iso3 = melhor.s.iso3;
        const tirar = comMeu.includes(iso3);
        if (iso3 === meu) meuOculto = tirar;
        destacados = tirar ? destacados.filter(i => i !== iso3) : [...destacados, iso3];
        tip.esconder();
        desenhar();
      })
      .on("mouseleave", () => { sobre.attr("d", null); rotSobre.text(""); guia.attr("opacity", 0); tip.esconder(); });
  }
  desenhar();
  addEventListener("resize", desenhar);
}

// ---------- Brasil, com a posição em cada indicador entre todos os países e os parecidos ----------
// O Brasil começa destacado, e o leitor pode juntar outros países para comparar.
function brasil(D) {
  const svg = d3.select("#svgBrasil");
  const ANO = 2023;
  const corBrasil = PALETA_DESTAQUE[0];
  const GRUPOS = {
    renda: { nome: RENDA.UMC.nome.toLowerCase(), filtro: d => d.renda === "UMC" },
    regiao: { nome: REGIOES.LCN.nome, filtro: d => d.regiao === "LCN" },
  };
  let grupo = "renda";
  let destacados = ["BRA"];
  document.querySelectorAll("[name=paresBrasil]").forEach(r => r.addEventListener("change", e => {
    grupo = e.target.value; desenhar();
  }));
  const escolha = criarEscolhaPaises(document.getElementById("escolhaBrasil"), D, {
    obter: () => destacados, mudar: lista => { destacados = lista; desenhar(); }, maximo: 5,
    rotulo: "Comparar outros países", paleta: PALETA_DESTAQUE.slice(1),
    cor: iso3 => iso3 === "BRA" ? corBrasil : iso3 === meuPais.obter() ? COR_MEU_PAIS : null,
  });
  meuPais.aoMudar(() => desenhar());
  const dica = (ev, d, c) => tip.mostrar(ev, `<b>${d.pais}</b><span class="tip-sub">${CURTO[c]}, ${ANO}</span>` +
    `<dl><dt>Valor</dt><dd>${fmt(d[c])} ${D.META[c].unidade}</dd></dl>`);

  function desenhar() {
    escolha.atualizar();
    // O país do leitor entra como mais uma coluna de comparação, se ainda não estiver na lista.
    const meu = meuPais.obter();
    const lista = meu && !destacados.includes(meu) ? [...destacados, meu] : destacados;
    const corDe = escolha.cor;
    const W = svg.node().clientWidth;
    const estreito = W < 620;
    // A coluna da direita tem um valor por país destacado, então cresce com a lista.
    const larguraValor = lista.length > 1 ? 104 : 150;
    const comCabecalho = lista.length > 1 && !estreito;
    const linhaH = 46, m = { t: comCabecalho ? 30 : 8, r: estreito ? 12 : 14 + lista.length * larguraValor, b: 8, l: estreito ? 12 : 190 };
    const cols = D.eixos;
    const extra = estreito ? 16 : 0;
    const H = m.t + m.b + cols.length * (linhaH + extra);
    svg.attr("height", H).selectAll("*").remove();
    const doAno = [...D.linhaDe.values()].map(mp => mp.get(ANO)).filter(Boolean);
    const filtro = GRUPOS[grupo].filtro;
    const escolhidos = new Set(lista);
    // Com mais de um país, cada coluna de valores ganha o nome do país no alto.
    if (comCabecalho) {
      lista.forEach((iso3, k) => {
        const nome = D.info.get(iso3).pais;
        svg.append("text").attr("class", "cabecalho-destaque").attr("x", W - m.r + 14 + k * larguraValor).attr("y", 14)
          .text(nome.length > 13 ? nome.slice(0, 12) + "." : nome)
          .append("title").text(nome);
      });
    }

    cols.forEach((c, i) => {
      const y0 = m.t + i * (linhaH + extra) + extra;
      const vals = doAno.filter(d => D.valido(d, c));
      const x = (D.ehLog(c) ? d3.scaleLog() : d3.scaleLinear()).domain(d3.extent(vals, d => d[c])).range([m.l, W - m.r]);
      const g = svg.append("g");
      const meio = y0 + linhaH / 2;
      g.append("line").attr("class", "trilho").attr("x1", m.l).attr("x2", W - m.r).attr("y1", meio).attr("y2", meio);
      g.append("text").attr("class", "rotulo-indicador")
        .attr("x", estreito ? m.l : m.l - 14).attr("y", estreito ? y0 - 4 : meio).attr("dy", estreito ? 0 : "0.35em")
        .attr("text-anchor", estreito ? "start" : "end").text(CURTO[c]);
      // Pequeno deslocamento vertical fixo por país, para os pontos não se esconderem uns atrás dos outros.
      const desloc = d => ((d.iso3.charCodeAt(0) * 7 + d.iso3.charCodeAt(1) * 3 + d.iso3.charCodeAt(2)) % 17 - 8) * 1.1;
      const ordem = vals.filter(d => !escolhidos.has(d.iso3)).sort((a, b) => d3.ascending(filtro(a), filtro(b)));
      g.selectAll("circle.ponto").data(ordem).join("circle")
        .attr("class", d => "ponto" + (filtro(d) ? " par" : ""))
        .attr("cx", d => x(d[c])).attr("cy", d => meio + desloc(d)).attr("r", d => filtro(d) ? 3.6 : 3)
        .on("mousemove", (ev, d) => dica(ev, d, c))
        .on("mouseleave", () => tip.esconder());
      const mediana = d3.median(vals.filter(filtro), d => d[c]);
      if (mediana != null) {
        g.append("line").attr("class", "mediana").attr("x1", x(mediana)).attr("x2", x(mediana))
          .attr("y1", meio - 14).attr("y2", meio + 14);
      }
      lista.forEach((iso3, k) => {
        const d = D.linhaDe.get(iso3).get(ANO);
        const cor = corDe(iso3);
        const xv = estreito ? W - m.r - (lista.length - 1 - k) * 74 : W - m.r + 14 + k * larguraValor;
        if (!D.valido(d, c)) {
          g.append("text").attr("class", "valor-destaque sem-dado").attr("x", xv).attr("y", estreito ? y0 - 4 : meio)
            .attr("dy", estreito ? 0 : "0.35em").attr("text-anchor", estreito ? "end" : "start").text("sem dado");
          return;
        }
        g.append("circle").attr("class", "destacado").attr("fill", cor).attr("cx", x(d[c])).attr("cy", meio).attr("r", 7)
          .on("mousemove", ev => dica(ev, d, c)).on("mouseleave", () => tip.esconder());
        const posicao = vals.filter(v => v[c] > d[c]).length + 1;
        const texto = lista.length > 1 || estreito ? `${fmt(d[c])} (${posicao}º)` : `${fmt(d[c])}  (${posicao}º de ${vals.length})`;
        const gv = g.append("g").attr("transform", `translate(${xv},${estreito ? y0 - 4 : meio})`);
        if (lista.length > 1 && !estreito) gv.append("circle").attr("r", 4).attr("cx", 4).attr("fill", cor);
        gv.append("text").attr("class", "valor-destaque").attr("x", lista.length > 1 && !estreito ? 12 : 0)
          .attr("dy", estreito ? 0 : "0.35em").attr("text-anchor", estreito ? "end" : "start").text(texto);
      });
    });
    d3.select("#legendaBrasil").html(
      `<span class="item"><i class="bola par"></i>Países de ${GRUPOS[grupo].nome}</span>` +
      `<span class="item"><i class="traco-mediana"></i>Mediana desse grupo</span>` +
      `<span class="item"><i class="bola outro"></i>Demais países</span>`);
  }
  desenhar();
  addEventListener("resize", desenhar);
}
