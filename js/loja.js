/* ============================================================
   Comportamento da página. Os produtos NÃO ficam aqui: preço,
   quantidade e vendido se alteram só no itens.json (veja README.md).
   ============================================================ */
var WHATSAPP = "5547997948412";
// Endereço do botão flutuante do Facebook (perfil ou página da loja).
// Vazio = o botão não aparece. Cole o link entre as aspas para mostrar.
var FACEBOOK = "https://www.facebook.com/marketplace/profile/100001755823436";

var ITENS = [];   // preenchida com o itens.json, no fim deste arquivo

var ICON_WHATS = '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16 3C9.4 3 4 8.3 4 14.9c0 2.3.7 4.6 1.9 6.6L4 29l7.7-2c1.3.7 2.8 1 4.3 1 6.6 0 12-5.3 12-11.9S22.6 3 16 3Zm0 21.7c-1.4 0-2.8-.4-4-1.1l-.3-.2-3 .8.8-2.9-.2-.3a9.7 9.7 0 0 1-1.5-5.2C7.8 10.4 11.5 6.7 16 6.7s8.2 3.7 8.2 8.2-3.7 9.8-8.2 9.8Zm4.5-6.6c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a7.4 7.4 0 0 1-3.7-3.2c-.3-.5.3-.5.8-1.6a.5.5 0 0 0 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.9.9-1.1 2.2-.2 3.9a13.6 13.6 0 0 0 5.3 4.7c2 1 2.7 1.1 3.6.9.6-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.4-.3Z"/></svg>';
var ICON_FACE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5Z"/></svg>';

function fmtPreco(v) {
  return "R$ " + v.toLocaleString("pt-BR", v % 1 ? { minimumFractionDigits: 2 } : {});
}
function normalizar(s) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function itemPorId(id) {
  return ITENS.filter(function (i) { return i.id === id; })[0];
}
// Junta a quantidade ao estado ("11 un. · Novas lacradas") e troca
// {quantidade} e {preco} nas descrições pelos valores do item.
function prepararItem(dados) {
  var item = Object.assign({}, dados);
  var temQtd = typeof item.quantidade === "number";
  if (item.quantidade === 0) item.vendido = true;
  if (temQtd && item.quantidade > 0) {
    var unidade = item.unidade || "un.";
    if (unidade === "kit" && item.quantidade > 1) unidade = "kits";
    item.estado = item.quantidade + " " + unidade + " · " + item.estado;
  }
  item.specs = item.specs
    .replace(/\{quantidade\}/g, temQtd ? item.quantidade : "")
    .replace(/\{preco\}/g, fmtPreco(item.preco));
  return item;
}
function linkWhats(item) {
  var linkItem = location.href.split("#")[0] + "#item-" + item.id;
  var msg = "Olá! Vi na página de vendas o item " + item.titulo +
    " por " + fmtPreco(item.preco) + ". Ainda está disponível?\n" +
    "Link do item: " + linkItem;
  return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);
}

var grid = document.getElementById("grid");
var empty = document.getElementById("empty");
var resultLine = document.getElementById("result-line");
var searchInput = document.getElementById("search");
var searchBox = document.getElementById("search-box");
var sortSelect = document.getElementById("sort");
var chipsBox = document.getElementById("chips");

var categoriaAtiva = "Todos";

var categorias = ["Todos"];

function renderChips() {
  chipsBox.innerHTML = categorias.map(function (cat) {
    var n = cat === "Todos" ? ITENS.length
      : ITENS.filter(function (i) { return i.categoria === cat; }).length;
    return '<button type="button" class="chip" data-cat="' + esc(cat) + '"' +
      ' aria-pressed="' + (cat === categoriaAtiva) + '">' +
      esc(cat) + '<span class="count">' + n + "</span></button>";
  }).join("");
}

var INSTAGRAM = "https://www.instagram.com/p/DhMVQR4Dkon/";
var ICON_INSTA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.15" fill="currentColor" stroke="none"/></svg>';

// Linha de botões de ícone: WhatsApp, Marketplace (quando o item
// tem anúncio lá) e Instagram.
function iconActionsHTML(item) {
  var face = item.marketplace
    ? '<a class="icon-btn is-face" href="' + esc(item.marketplace) + '" target="_blank" rel="noopener"' +
      ' aria-label="Ver ' + esc(item.titulo) + ' no Facebook Marketplace">' +
      '<span class="icon-circle">' + ICON_FACE + "</span>Marketplace</a>"
    : "";
  return '<a class="icon-btn is-whats" href="' + linkWhats(item) + '" target="_blank" rel="noopener"' +
      ' aria-label="Chamar no WhatsApp sobre ' + esc(item.titulo) + '">' +
      '<span class="icon-circle">' + ICON_WHATS + "</span>Chamar no WhatsApp</a>" +
    face +
    '<a class="icon-btn is-insta" href="' + INSTAGRAM + '" target="_blank" rel="noopener"' +
      ' aria-label="Ver o post da DNunesTech no Instagram">' +
      '<span class="icon-circle">' + ICON_INSTA + "</span>Instagram</a>";
}


// Conservação em poucas palavras para o card: pula a quantidade
// ("1 un.", "Par", "Kit com 8 fans") e pega o trecho seguinte.
function estadoCurto(item) {
  var partes = item.estado.split(" · ");
  return partes.length > 1 && /^(\d|par$|kit)/i.test(partes[0]) ? partes[1] : partes[0];
}

function cardHTML(item) {
  var idx = item.id;
  // Selos pretos no canto da foto: "Novo!" nos itens marcados
  // com novo: true e a quantidade quando há várias unidades.
  var selos = [];
  if (item.novo && !item.vendido) selos.push("Novo!");
  var qtd = item.estado.match(/^(\d+)\s+(un\.|kits)/);
  if (qtd && parseInt(qtd[1], 10) > 1) selos.push(qtd[1] + " " + qtd[2]);
  var selosHTML = selos.length
    ? '<span class="badge-stack">' + selos.map(function (s) {
        return '<span class="badge-tag' + (s === "Novo!" ? " is-novo" : "") + '">' + esc(s) + "</span>";
      }).join("") + "</span>"
    : "";
  var vendido = item.vendido
    ? '<span class="badge-sold">Vendido</span>' : "";
  var nota = item.precoNota
    ? '<span class="price-note">' + esc(item.precoNota) + "</span>" : "";
  return '<article class="card' + (item.vendido ? " is-sold" : "") + '">' +
    '<div class="card-photo">' +
      '<button type="button" class="card-photo-btn" data-open="' + idx + '"' +
        ' aria-label="Ver fotos e detalhes de ' + esc(item.titulo) + '">' +
        '<img src="' + esc(item.fotos[0]) + '" alt="Foto de ' + esc(item.titulo) + '" loading="lazy" />' +
      "</button>" +
      (item.vendido ? vendido : selosHTML) +
    "</div>" +
    '<button type="button" class="card-title-btn" data-open="' + idx + '">' +
      "<h2>" + esc(item.titulo) + "</h2></button>" +
    '<p class="card-estado' + (item.estadoUsado ? " used" : "") + '">' + esc(estadoCurto(item)) + "</p>" +
    '<div class="price-row" data-open="' + idx + '">' +
      '<span class="price">' + fmtPreco(item.preco) + "</span>" + nota +
    "</div>" +
  "</article>";
}

function render() {
  var termo = normalizar(searchInput.value.trim());
  var lista = ITENS.filter(function (item) {
    if (categoriaAtiva !== "Todos" && item.categoria !== categoriaAtiva) return false;
    if (!termo) return true;
    var texto = normalizar(item.titulo + " " + item.categoria + " " + item.specs + " " + item.estado);
    return termo.split(/\s+/).every(function (palavra) {
      return texto.indexOf(palavra) !== -1;
    });
  });

  if (sortSelect.value === "menor") {
    lista = lista.slice().sort(function (a, b) { return a.preco - b.preco; });
  } else if (sortSelect.value === "maior") {
    lista = lista.slice().sort(function (a, b) { return b.preco - a.preco; });
  }

  grid.innerHTML = lista.map(cardHTML).join("");
  empty.hidden = lista.length > 0;
  grid.hidden = lista.length === 0;

  if (lista.length === ITENS.length) {
    resultLine.textContent = ITENS.length + " itens anunciados";
  } else if (lista.length === 1) {
    resultLine.textContent = "1 item encontrado";
  } else {
    resultLine.textContent = lista.length + " itens encontrados";
  }
}

chipsBox.addEventListener("click", function (e) {
  var btn = e.target.closest(".chip");
  if (!btn) return;
  categoriaAtiva = btn.getAttribute("data-cat");
  renderChips();
  render();
});

searchInput.addEventListener("input", function () {
  searchBox.classList.toggle("has-text", searchInput.value.length > 0);
  render();
});
document.getElementById("search-clear").addEventListener("click", function () {
  searchInput.value = "";
  searchBox.classList.remove("has-text");
  render();
  searchInput.focus();
});
sortSelect.addEventListener("change", render);
document.getElementById("empty-clear").addEventListener("click", function () {
  searchInput.value = "";
  searchBox.classList.remove("has-text");
  categoriaAtiva = "Todos";
  renderChips();
  render();
});

/* ---------- Página do produto ---------- */
var detail = document.getElementById("detail");
var galleryImg = document.getElementById("gallery-img");
var galleryCount = document.getElementById("gallery-count");
var galleryThumbs = document.getElementById("gallery-thumbs");
var galleryPrev = document.getElementById("gallery-prev");
var galleryNext = document.getElementById("gallery-next");
var detailAtual = null;   // item aberto
var fotoAtual = 0;
var ultimoFoco = null;

function mostrarFoto(i) {
  var fotos = detailAtual.fotos;
  fotoAtual = (i + fotos.length) % fotos.length;
  galleryImg.src = fotos[fotoAtual];
  galleryImg.alt = "Foto " + (fotoAtual + 1) + " de " + fotos.length +
    " de " + detailAtual.titulo;
  galleryCount.textContent = (fotoAtual + 1) + " / " + fotos.length;
  var varias = fotos.length > 1;
  galleryPrev.hidden = !varias;
  galleryNext.hidden = !varias;
  galleryCount.hidden = !varias;
  Array.prototype.forEach.call(galleryThumbs.children, function (thumb, t) {
    thumb.setAttribute("aria-current", t === fotoAtual ? "true" : "false");
  });
}

function abrirDetalhe(idx, empurrarHistorico) {
  var item = itemPorId(idx);
  if (!item) return;
  detailAtual = item;
  ultimoFoco = document.activeElement;
  document.getElementById("detail-cat").textContent = item.categoria;
  document.getElementById("detail-title").textContent = item.titulo;
  var estado = document.getElementById("detail-state");
  estado.textContent = item.estado;
  estado.className = "detail-state" + (item.estadoUsado ? " used" : "");
  document.getElementById("detail-price").textContent = fmtPreco(item.preco);
  document.getElementById("detail-price-note").textContent = item.precoNota || "";
  document.getElementById("detail-specs").textContent = item.specs;
  document.getElementById("detail-sold").hidden = !item.vendido;
  var actions = document.getElementById("detail-actions");
  // Item vendido não mostra botões de contato/compra.
  actions.innerHTML = item.vendido ? "" : iconActionsHTML(item);
  actions.style.display = item.vendido ? "none" : "";
  actions.className = "detail-actions icon-actions" + (item.marketplace ? "" : " two");
  galleryThumbs.innerHTML = item.fotos.length > 1
    ? item.fotos.map(function (foto, i) {
        return '<button type="button" class="gallery-thumb" data-foto="' + i + '"' +
          ' aria-label="Ver foto ' + (i + 1) + ' de ' + item.fotos.length + '">' +
          '<img src="' + esc(foto) + '" alt="" loading="lazy" /></button>';
      }).join("")
    : "";
  mostrarFoto(0);
  detail.hidden = false;
  detail.scrollTop = 0;
  document.body.classList.add("detail-open");
  document.getElementById("detail-back").focus();
  if (empurrarHistorico !== false) {
    try { history.pushState({ item: idx }, "", "#item-" + idx); } catch (e) {}
  }
}

function fecharDetalhe() {
  detail.hidden = true;
  detailAtual = null;
  document.body.classList.remove("detail-open");
  if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
}

grid.addEventListener("click", function (e) {
  var alvo = e.target.closest("[data-open]");
  if (alvo) abrirDetalhe(parseInt(alvo.getAttribute("data-open"), 10));
});
document.getElementById("detail-back").addEventListener("click", function () {
  if (history.state && typeof history.state.item === "number") history.back();
  else fecharDetalhe();
});
window.addEventListener("popstate", function (e) {
  if (e.state && typeof e.state.item === "number") abrirDetalhe(e.state.item, false);
  else if (detailAtual) fecharDetalhe();
});
galleryPrev.addEventListener("click", function () { mostrarFoto(fotoAtual - 1); });
galleryNext.addEventListener("click", function () { mostrarFoto(fotoAtual + 1); });
galleryThumbs.addEventListener("click", function (e) {
  var thumb = e.target.closest("[data-foto]");
  if (thumb) mostrarFoto(parseInt(thumb.getAttribute("data-foto"), 10));
});
document.addEventListener("keydown", function (e) {
  if (!detailAtual) return;
  if (e.key === "Escape") document.getElementById("detail-back").click();
  else if (e.key === "ArrowLeft") mostrarFoto(fotoAtual - 1);
  else if (e.key === "ArrowRight") mostrarFoto(fotoAtual + 1);
});
// Arrastar para o lado troca a foto no celular.
var toqueX = null;
var galleryMain = document.getElementById("gallery-main");
galleryMain.addEventListener("touchstart", function (e) {
  toqueX = e.changedTouches[0].clientX;
}, { passive: true });
galleryMain.addEventListener("touchend", function (e) {
  if (toqueX === null || !detailAtual || detailAtual.fotos.length < 2) return;
  var dx = e.changedTouches[0].clientX - toqueX;
  toqueX = null;
  if (Math.abs(dx) > 45) mostrarFoto(fotoAtual + (dx < 0 ? 1 : -1));
}, { passive: true });

// Botões gerais de WhatsApp com mensagem pronta.
var msgGeral = "https://wa.me/" + WHATSAPP + "?text=" +
  encodeURIComponent("Olá! Vi a página da DNunesTech e quero saber mais sobre um item.");
document.getElementById("menu-whats").href = msgGeral;
document.getElementById("float-whats").href = msgGeral;
if (FACEBOOK) {
  document.getElementById("float-face").href = FACEBOOK;
  document.getElementById("float-face").hidden = false;
}

// Menu da faixa preta: Início volta ao topo, Loja vai para a grade.
document.getElementById("nav-inicio").addEventListener("click", function () {
  window.scrollTo({ top: 0, behavior: "smooth" });
});
document.getElementById("nav-loja").addEventListener("click", function () {
  document.querySelector("main").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("hero-cta").addEventListener("click", function () {
  document.querySelector("main").scrollIntoView({ behavior: "smooth" });
});

// Monta a página depois que a lista de produtos chega.
function iniciar() {
  // Categorias na ordem em que aparecem na lista, com contagem.
  ITENS.forEach(function (item) {
    if (categorias.indexOf(item.categoria) === -1) categorias.push(item.categoria);
  });

  // Destaque da abertura: primeiro item "novo: true" ainda à venda.
  var destaque = document.getElementById("destaque");
  var itemDestaque = ITENS.filter(function (i) { return i.novo && !i.vendido; })[0];
  if (itemDestaque) {
    destaque.innerHTML = '<img src="' + esc(itemDestaque.fotos[0]) + '" alt="" />' +
      '<span class="destaque-txt"><span class="destaque-tag">Novo na loja</span>' +
      '<span class="destaque-nome">' + esc(itemDestaque.titulo) + "</span>" +
      '<span class="destaque-preco">' + fmtPreco(itemDestaque.preco) + "</span></span>";
    destaque.hidden = false;
    destaque.addEventListener("click", function () { abrirDetalhe(itemDestaque.id); });
  }

  renderChips();
  render();

  // Link direto para um produto: #item-<numero>
  var hashItem = location.hash.match(/^#item-(\d+)$/);
  if (hashItem) abrirDetalhe(parseInt(hashItem[1], 10), false);
}

// "no-cache" confere a cada visita se o itens.json mudou.
resultLine.textContent = "Carregando itens…";
fetch("itens.json", { cache: "no-cache" })
  .then(function (r) {
    if (!r.ok) throw new Error("itens.json: " + r.status);
    return r.json();
  })
  .then(function (dados) {
    ITENS = dados.itens.map(prepararItem);
    iniciar();
  })
  .catch(function (erro) {
    console.error(erro);
    resultLine.textContent = "Não foi possível carregar os itens. Atualize a página ou chame no WhatsApp.";
  });
