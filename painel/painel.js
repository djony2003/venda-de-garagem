/* Painel da loja: lê e grava o itens.json no GitHub com a chave do dono.
   A chave nunca vai para o repositório: fica no navegador deste aparelho. */
(function () {
  "use strict";
  var API = "https://api.github.com/repos/djony2003/venda-de-garagem/contents/itens.json";
  var RAMO = "main";
  var BASE = document.documentElement.dataset.base || "";
  var DEMO = document.documentElement.dataset.demo === "sim";
  var CAMPOS = ["preco", "quantidade", "vendido", "precoNota"];
  var $ = function (id) { return document.getElementById(id); };

  var chave = "", original = [], itens = [], editando = false, invalidos = {}, relogio;

  function guardado(area, nome, valor) {
    try {
      if (valor === undefined) return area().getItem(nome);
      if (valor === null) area().removeItem(nome); else area().setItem(nome, valor);
    } catch (e) { return null; }
  }
  var local = function () { return window.localStorage; };
  var sessao = function () { return window.sessionStorage; };

  function el(tag, props, filhos) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k in n && k !== "list") n[k] = props[k]; else n.setAttribute(k, props[k]);
    });
    (filhos || []).forEach(function (f) { if (f !== null && f !== undefined) n.append(f); });
    return n;
  }
  function avisar(texto) {
    $("aviso").textContent = texto; clearTimeout(relogio);
    relogio = setTimeout(function () { $("aviso").textContent = ""; }, 6000);
  }
  function reais(v) { return "R$ " + v.toLocaleString("pt-BR", v % 1 ? { minimumFractionDigits: 2 } : {}); }
  function simples(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function copia(x) { return JSON.parse(JSON.stringify(x)); }
  function achar(lista, id) { return lista.filter(function (i) { return i.id === id; })[0]; }
  function qtdTexto(i) {
    if (typeof i.quantidade !== "number") return "sem contagem";
    var u = i.unidade === "kit" ? (i.quantidade === 1 ? "kit" : "kits") : "un.";
    return i.quantidade + " " + u;
  }
  // "1.299" e "1299" viram 1299; "99,90" vira 99.9
  function lerPreco(s) {
    s = s.replace(/R\$|\s/g, "");
    if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(s)) return null;
    var v = parseFloat(s.replace(/\./g, "").replace(",", "."));
    return v > 0 ? v : null;
  }

  /* ---------- GitHub ---------- */
  function erroGitHub(status) {
    var m = {
      401: "A chave não é válida ou já venceu. Crie outra no GitHub e entre de novo.",
      403: "Esta chave não tem permissão para alterar o site. Confira se Contents está como Read and write.",
      404: "A chave não dá acesso ao repositório venda-de-garagem.",
      409: "O site foi alterado neste instante. Tente salvar de novo."
    };
    var e = new Error(m[status] || "O GitHub não respondeu como esperado (" + status + "). Tente de novo.");
    e.status = status; return e;
  }
  function pedir(url, opcoes) {
    opcoes = opcoes || {};
    opcoes.cache = "no-store";
    opcoes.headers = { Authorization: "Bearer " + chave, Accept: "application/vnd.github+json" };
    return fetch(url, opcoes).catch(function () {
      throw new Error("Sem conexão com o GitHub. Confira a internet e tente de novo.");
    }).then(function (r) {
      if (!r.ok) throw erroGitHub(r.status);
      return r.json();
    });
  }
  function baixar() {
    if (DEMO) return fetch(BASE + "itens.json").then(function (r) { return r.json(); })
      .then(function (d) { return { sha: "demo", dados: original.length ? { itens: copia(original) } : d }; });
    return pedir(API + "?ref=" + RAMO).then(function (r) {
      var bytes = Uint8Array.from(atob(r.content.replace(/\s/g, "")), function (c) { return c.charCodeAt(0); });
      return { sha: r.sha, dados: JSON.parse(new TextDecoder().decode(bytes)) };
    });
  }
  function enviar(dados, sha, mensagem) {
    if (DEMO) return Promise.resolve();
    var bytes = new TextEncoder().encode(JSON.stringify(dados, null, 2) + "\n"), bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return pedir(API, { method: "PUT", body: JSON.stringify({ message: mensagem, content: btoa(bin), sha: sha, branch: RAMO }) });
  }
  function agora() {
    var d = new Date(), f = -d.getTimezoneOffset(), p = function (n) { return String(Math.floor(Math.abs(n))).padStart(2, "0"); };
    return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19) + (f < 0 ? "-" : "+") + p(f / 60) + ":" + p(f % 60);
  }

  /* ---------- Alterações ---------- */
  function mudancas() {
    return itens.map(function (i) {
      var o = achar(original, i.id);
      return { item: i, antes: o, campos: CAMPOS.filter(function (c) { return i[c] !== o[c]; }) };
    }).filter(function (m) { return m.campos.length; });
  }
  function descrever(m) {
    return m.campos.map(function (c) {
      var a = m.antes, d = m.item;
      if (c === "preco") return ["Preço: ", reais(a.preco), reais(d.preco)];
      if (c === "quantidade") return ["Quantidade: ", qtdTexto(a), qtdTexto(d)];
      if (c === "vendido") return ["Situação: ", a.vendido ? "vendido" : "à venda", d.vendido ? "vendido" : "à venda"];
      return ["Observação: ", a.precoNota || "vazia", d.precoNota || "vazia"];
    });
  }
  function atualizarBarra() {
    var n = mudancas().length, ruins = Object.keys(invalidos).length;
    $("barra").hidden = !n && !ruins;
    $("contagem").textContent = ruins ? "Corrija o campo em vermelho" : n === 1 ? "1 produto alterado" : n + " produtos alterados";
    $("revisar").disabled = ruins > 0 || !n;
  }

  /* ---------- Lista ---------- */
  function linhaDados(i) {
    return [el("b", { textContent: reais(i.preco) }), " · " + qtdTexto(i) + (i.vendido ? " · vendido" : "")];
  }
  function cartao(i) {
    var dados = el("p", { className: "dados" }), marca = el("span", { className: "mudou", textContent: "Alterado, ainda não salvo" });
    var foto = i.fotos[0];
    var li = el("li", { className: "produto" }, [
      el("img", { src: /^data:/.test(foto) ? foto : BASE + foto, alt: "", loading: "lazy" }),
      el("div", {}, [el("h3", { textContent: i.titulo }), dados, marca])
    ]);
    function pintar() {
      dados.replaceChildren.apply(dados, linhaDados(i));
      li.classList.toggle("esgotado", i.vendido);
      var o = achar(original, i.id);
      marca.hidden = !CAMPOS.some(function (c) { return i[c] !== o[c]; });
      atualizarBarra();
    }
    if (editando) li.append(campos(i, pintar));
    pintar();
    return li;
  }
  function campos(i, pintar) {
    var n = "p" + i.id, caixa = el("div", { className: "campos" });
    var vend = el("input", { type: "checkbox", checked: i.vendido });
    vend.addEventListener("change", function () { i.vendido = vend.checked; pintar(); });

    var preco = el("input", { id: n + "-preco", type: "text", inputMode: "decimal", autocomplete: "off", value: reais(i.preco).slice(3) });
    preco.addEventListener("input", function () {
      var v = lerPreco(preco.value), k = i.id + "-preco";
      preco.setAttribute("aria-invalid", v === null);
      if (v === null) invalidos[k] = 1; else { delete invalidos[k]; i.preco = v; }
      pintar();
    });
    caixa.append(el("div", {}, [el("label", { className: "rotulo", htmlFor: n + "-preco", textContent: "Preço (R$)" }), preco]));

    if (typeof i.quantidade === "number") {
      var q = el("input", { id: n + "-qtd", type: "text", inputMode: "numeric", autocomplete: "off", value: i.quantidade });
      var mudar = function (v, escrever) {
        var k = i.id + "-qtd", ok = Number.isInteger(v) && v >= 0 && v < 10000;
        q.setAttribute("aria-invalid", !ok);
        if (!ok) { invalidos[k] = 1; pintar(); return; }
        delete invalidos[k];
        if (v === 0) i.vendido = true; else if (i.quantidade === 0) i.vendido = false;
        i.quantidade = v; vend.checked = i.vendido;
        if (escrever) q.value = v;
        pintar();
      };
      q.addEventListener("input", function () { mudar(/^\d+$/.test(q.value.trim()) ? parseInt(q.value, 10) : NaN); });
      caixa.append(el("div", {}, [
        el("label", { className: "rotulo", htmlFor: n + "-qtd", textContent: "Quantidade" }),
        el("div", { className: "passo" }, [
          el("button", { type: "button", textContent: "−", "aria-label": "Tirar 1 de " + i.titulo, onclick: function () { mudar(Math.max(0, i.quantidade - 1), true); } }),
          q,
          el("button", { type: "button", textContent: "+", "aria-label": "Somar 1 em " + i.titulo, onclick: function () { mudar(i.quantidade + 1, true); } })
        ])
      ]));
    }
    if (/R\$/.test(i.precoNota || "")) {
      var nota = el("input", { id: n + "-nota", type: "text", value: i.precoNota });
      nota.addEventListener("input", function () { i.precoNota = nota.value.trim(); pintar(); });
      caixa.append(el("div", { className: "inteiro" }, [el("label", { className: "rotulo", htmlFor: n + "-nota", textContent: "Observação do preço" }), nota]));
    }
    if (/R\$/.test(i.specs)) caixa.append(el("p", { className: "dica", textContent: "A descrição deste produto cita um valor em reais. Se ele mudar, peça para ajustar o texto." }));
    caixa.append(el("label", { className: "vendido" }, [vend, "Vendido"]));
    return caixa;
  }
  function listar() {
    var termo = simples($("busca").value.trim());
    var lista = itens.filter(function (i) {
      return termo.split(/\s+/).every(function (p) { return simples(i.titulo + " " + i.categoria).indexOf(p) !== -1; });
    });
    $("produtos").replaceChildren.apply($("produtos"), lista.map(cartao));
    var venda = itens.filter(function (i) { return !i.vendido; }).length;
    $("resumo").textContent = termo ? lista.length + " encontrados" : venda + " à venda, " + (itens.length - venda) + " vendidos";
    atualizarBarra();
  }
  function modoEdicao(liga) {
    editando = liga;
    $("editar").setAttribute("aria-pressed", liga);
    $("editar").textContent = liga ? "Concluir" : "Editar";
    listar();
  }

  /* ---------- Facebook: o que falta atualizar à mão ---------- */
  var PEND = DEMO ? "painel-demo-pendentes" : "painel-pendentes";
  function lerPendentes() { try { return JSON.parse(guardado(local, PEND)) || []; } catch (e) { return []; } }
  function mostrarPendentes(lista) {
    guardado(local, PEND, JSON.stringify(lista));
    $("pendentes").hidden = !lista.length;
    $("lista-pendentes").replaceChildren.apply($("lista-pendentes"), lista.map(function (p) {
      var ok = /^https:\/\/www\.facebook\.com\//.test(p.link);
      return el("li", {}, [el("b", { textContent: p.titulo }), el("span", { textContent: p.texto }), el("div", {}, [
        ok ? el("a", { href: p.link, target: "_blank", rel: "noopener noreferrer", textContent: "Abrir anúncio" }) : null,
        el("button", { type: "button", textContent: "Já atualizei", onclick: function () {
          mostrarPendentes(lista.filter(function (x) { return x.id !== p.id; }));
        } })
      ])]);
    }));
  }

  /* ---------- Salvar ---------- */
  function revisar() {
    $("erro").textContent = "";
    $("mudancas").replaceChildren.apply($("mudancas"), mudancas().map(function (m) {
      return el("li", {}, [el("b", { textContent: m.item.titulo })].concat(descrever(m).map(function (d) {
        return el("p", {}, [d[0] + d[1] + " → ", el("b", { textContent: d[2] })]);
      })));
    }));
    $("revisao").showModal();
  }
  function salvar() {
    var feitas = mudancas(), b = $("salvar");
    b.disabled = true; b.textContent = "Salvando…"; $("erro").textContent = "";
    // Baixa a versão mais nova e aplica só os campos mexidos aqui, para
    // não apagar o que outra pessoa alterou nesse meio-tempo.
    baixar().then(function (r) {
      feitas.forEach(function (m) {
        var atual = achar(r.dados.itens, m.item.id);
        if (!atual) throw new Error("O produto \"" + m.item.titulo + "\" não está mais na lista. Atualize a página.");
        m.campos.forEach(function (c) {
          if (atual[c] !== m.antes[c] && atual[c] !== m.item[c]) {
            throw new Error("\"" + m.item.titulo + "\" foi alterado em outro lugar enquanto você editava. Nada foi salvo. Atualize a página e refaça essa mudança.");
          }
          atual[c] = m.item[c];
        });
      });
      r.dados.atualizadoEm = agora();
      var msg = feitas.length === 1 ? "Painel: " + feitas[0].item.titulo : "Painel: " + feitas.length + " produtos atualizados";
      return enviar(r.dados, r.sha, msg).then(function () { return r.dados; });
    }).then(function (dados) {
      var pend = lerPendentes();
      feitas.forEach(function (m) {
        if (!m.item.marketplace) return;
        pend = pend.filter(function (p) { return p.id !== m.item.id; });
        pend.push({ id: m.item.id, titulo: m.item.titulo, link: m.item.marketplace,
          texto: m.item.vendido ? "Marcar como vendido" : reais(m.item.preco) + " · " + qtdTexto(m.item) });
      });
      original = copia(dados.itens); itens = copia(dados.itens); invalidos = {};
      mostrarPendentes(pend); $("revisao").close(); modoEdicao(false); window.scrollTo(0, 0);
      avisar(DEMO ? "Salvo só nesta demonstração. O site não mudou." : "Salvo! O site atualiza em alguns minutos.");
    }).catch(function (e) { $("erro").textContent = e.message; })
      .then(function () { b.disabled = false; b.textContent = "Salvar no site"; });
  }

  /* ---------- Lista para o Instagram ---------- */
  function copiarLista() {
    var cats = [], linhas = [];
    itens.forEach(function (i) { if (!i.vendido && cats.indexOf(i.categoria) < 0) cats.push(i.categoria); });
    cats.forEach(function (c) {
      linhas.push(c.toUpperCase());
      itens.filter(function (i) { return !i.vendido && i.categoria === c; }).forEach(function (i) {
        linhas.push("• " + i.titulo + " · " + reais(i.preco) + (i.quantidade > 1 ? " (" + qtdTexto(i) + ")" : ""));
      });
      linhas.push("");
    });
    var texto = linhas.join("\n").trim();
    Promise.resolve().then(function () { return navigator.clipboard.writeText(texto); })
      .then(function () { avisar("Lista copiada. É só colar no Instagram."); })
      .catch(function () { avisar("Este navegador não deixou copiar a lista."); });
  }

  /* ---------- Entrar e sair ---------- */
  function abrir() {
    return baixar().then(function (r) {
      original = copia(r.dados.itens); itens = copia(r.dados.itens);
      $("aviso").textContent = ""; $("entrada").hidden = true; $("loja").hidden = false; $("sair").hidden = DEMO;
      mostrarPendentes(lerPendentes()); modoEdicao(false);
    });
  }
  function sair() {
    guardado(local, "painel-chave", null); guardado(sessao, "painel-chave", null);
    chave = ""; original = []; itens = []; invalidos = {};
    $("loja").hidden = true; $("barra").hidden = true; $("sair").hidden = true; $("entrada").hidden = false;
    $("produtos").replaceChildren();
  }
  $("entrada").addEventListener("submit", function (e) {
    e.preventDefault();
    chave = $("chave").value.trim();
    if (!/^(github_pat_|ghp_)\w+$/.test(chave)) { avisar("Cole a chave inteira. Ela começa com github_pat_"); return; }
    abrir().then(function () {
      guardado($("lembrar").checked ? local : sessao, "painel-chave", chave);
      $("chave").value = "";
    }).catch(function (x) { chave = ""; avisar(x.message); });
  });
  $("sair").addEventListener("click", function () {
    if (mudancas().length) { avisar("Há alterações não salvas. Salve ou descarte antes de sair."); return; }
    sair();
  });
  $("editar").addEventListener("click", function () {
    if (editando && Object.keys(invalidos).length) { avisar("Corrija o campo em vermelho primeiro."); return; }
    modoEdicao(!editando);
  });
  $("busca").addEventListener("input", function () {
    if (Object.keys(invalidos).length) { invalidos = {}; }
    listar();
  });
  $("descartar").addEventListener("click", function () { itens = copia(original); invalidos = {}; listar(); avisar("Alterações descartadas."); });
  $("revisar").addEventListener("click", revisar);
  $("voltar").addEventListener("click", function () { $("revisao").close(); });
  $("salvar").addEventListener("click", salvar);
  $("copiar").addEventListener("click", copiarLista);
  window.addEventListener("beforeunload", function (e) { if (mudancas().length) e.preventDefault(); });

  if (DEMO) abrir();
  else if (location.protocol !== "https:" && location.hostname !== "127.0.0.1") {
    avisar("Abra o painel com https:// para proteger a sua chave."); clearTimeout(relogio);
  } else {
    chave = guardado(local, "painel-chave") || guardado(sessao, "painel-chave") || "";
    if (chave) abrir().catch(function (x) { if (x.status === 401) sair(); else $("entrada").hidden = false; avisar(x.message); });
    else $("entrada").hidden = false;
  }
})();
