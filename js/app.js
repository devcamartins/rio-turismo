/* ============================================================
   RIO TURISMO — Simulador, checkout e interações
   ============================================================ */
(function () {
  "use strict";

  const CFG = window.RIO_CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const fmtBRL = (v) => brl.format(v);

  const HUB = CFG.locais.find((l) => l.hub);

  /* ---------- Estado da viagem ---------- */
  const state = {
    origem: HUB.id,
    destino: null,
    data: "",
    passageiros: 1
  };

  const getLocal = (id) => CFG.locais.find((l) => l.id === id);

  /** Uma rota é válida quando as pontas são diferentes e uma delas é o aeroporto. */
  function rotaValida(a, b) {
    const la = getLocal(a), lb = getLocal(b);
    return !!la && !!lb && la.id !== lb.id && (la.hub || lb.hub);
  }

  /** Preço por pessoa da rota: o preço da cidade (ida ou volta). */
  function precoRota() {
    if (!rotaValida(state.origem, state.destino)) return null;
    const cidade = getLocal(state.origem).hub ? getLocal(state.destino) : getLocal(state.origem);
    return cidade.preco;
  }

  /** Valor total = preço por pessoa × número de passageiros */
  function calcularTotal() {
    const p = precoRota();
    return p ? p * state.passageiros : 0;
  }

  function formatarData(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  }

  function hojeISO() {
    const t = new Date();
    t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
    return t.toISOString().slice(0, 10);
  }

  /* ---------- Links de WhatsApp ---------- */
  function linkWhats(msg) {
    return `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(msg)}`;
  }

  function montarMensagemReserva(cliente) {
    const linhas = [
      "*Solicitação de reserva | RIO TURISMO*",
      "",
      `*Origem:* ${getLocal(state.origem).nome}`,
      `*Destino:* ${getLocal(state.destino).nome}`,
      `*Data:* ${formatarData(state.data)}`,
      `*Passageiros:* ${state.passageiros}`,
      `*Preço por pessoa:* ${fmtBRL(precoRota())}`,
      `*Valor total estimado:* ${fmtBRL(calcularTotal())}`,
      "",
      `*Nome:* ${cliente.nome}`,
      `*WhatsApp:* ${cliente.whatsapp}`
    ];
    if (cliente.email) linhas.push(`*E-mail:* ${cliente.email}`);
    if (cliente.obs) linhas.push(`*Observações:* ${cliente.obs}`);
    linhas.push("", "Aguardo a confirmação de disponibilidade.");
    return linhas.join("\n");
  }

  /* ---------- Montagem inicial ---------- */
  function montarOrigens() {
    const sel = $("#origem");
    sel.innerHTML = CFG.locais.map((l) => `<option value="${l.id}">${l.nome}</option>`).join("");
    sel.value = state.origem;
  }

  function montarDestinos() {
    $("#destPills").innerHTML = CFG.locais.map((l) => {
      let selo;
      if (l.hub) {
        selo = `<span class="dest-pill__price dest-pill__price--hub">✈ GIG</span><span class="dest-pill__per">retorno ao aeroporto</span>`;
      } else {
        const [int, dec] = l.preco.toFixed(2).split(".");
        selo = `<span class="dest-pill__price"><small>R$ </small>${int}<small>,${dec}</small></span><span class="dest-pill__per">por pessoa</span>`;
      }
      return `
        <label class="dest-pill" data-dest="${l.id}">
          <input type="radio" name="destino" value="${l.id}">
          <span class="dest-pill__name">${l.curto}</span>
          ${selo}
        </label>`;
    }).join("");
  }

  /* ---------- Sincronização da interface ---------- */
  function sincronizarRota() {
    $("#origem").value = state.origem;
    $$("#destPills input").forEach((inp) => {
      const ok = rotaValida(state.origem, inp.value);
      inp.disabled = !ok;
      inp.checked = inp.value === state.destino;
      const pill = inp.closest(".dest-pill");
      pill.classList.toggle("is-disabled", !ok);
      pill.classList.toggle("is-checked", inp.value === state.destino);
    });
  }

  function definirOrigem(id) {
    state.origem = id;
    if (state.destino && !rotaValida(state.origem, state.destino)) state.destino = null;
    // Saindo de uma cidade, o único destino possível é o aeroporto.
    if (!getLocal(id).hub) state.destino = HUB.id;
    if (state.destino) setErro("destino", false);
    sincronizarRota();
    atualizarResumo();
  }

  function atualizarResumo() {
    const o = getLocal(state.origem);
    const d = getLocal(state.destino);
    const preco = precoRota();
    const valores = {
      origem: o.nome,
      destino: d ? d.nome : "—",
      data: state.data ? formatarData(state.data) : "—",
      passageiros: String(state.passageiros),
      preco: preco ? fmtBRL(preco) : "—",
      total: fmtBRL(calcularTotal()),
      formula: preco
        ? `${fmtBRL(preco)} × ${state.passageiros} passageiro${state.passageiros > 1 ? "s" : ""}`
        : "Escolha um destino para calcular"
    };
    $$("[data-sum]").forEach((el) => {
      const k = el.dataset.sum;
      if (!(k in valores)) return;
      if (el.textContent !== valores[k]) {
        el.textContent = valores[k];
        if (k === "total") {
          el.classList.remove("bump");
          void el.offsetWidth;
          el.classList.add("bump");
        }
      }
    });
    $$("[data-pax]").forEach((b) => {
      const delta = Number(b.dataset.pax);
      b.disabled = (delta < 0 && state.passageiros <= 1) || (delta > 0 && state.passageiros >= CFG.maxPassageiros);
    });
  }

  /* ---------- Validação ---------- */
  function setErro(nome, temErro) {
    const span = $(`[data-error-for="${nome}"]`);
    if (span) span.closest(".field").classList.toggle("has-error", temErro);
    return !temErro;
  }

  function validarSimulacao() {
    let ok = true;
    ok = setErro("destino", !rotaValida(state.origem, state.destino)) && ok;
    ok = setErro("data", !state.data || state.data < hojeISO()) && ok;
    if (!ok) {
      const primeiro = $(".has-error", $("#simForm"));
      primeiro && primeiro.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    return ok;
  }

  function validarCheckout(c) {
    let ok = true;
    ok = setErro("nome", c.nome.trim().split(/\s+/).length < 2 || c.nome.trim().length < 5) && ok;
    const digitos = c.whatsapp.replace(/\D/g, "");
    ok = setErro("whatsapp", digitos.length < 10 || digitos.length > 13) && ok;
    ok = setErro("email", !!c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email)) && ok;
    return ok;
  }

  /* ---------- Etapas ---------- */
  function irParaEtapa(n) {
    $$(".sim__step").forEach((s) => s.classList.toggle("is-active", s.dataset.step === String(n)));
    $$(".steps__item").forEach((li) => {
      const i = Number(li.dataset.stepInd);
      li.classList.toggle("is-active", i === n);
      li.classList.toggle("is-done", i < n);
    });
    $(".sim").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- Eventos do simulador ---------- */
  function ligarSimulador() {
    const form = $("#simForm");
    const inputData = $("#data");
    inputData.min = hojeISO();

    $("#origem").addEventListener("change", (e) => definirOrigem(e.target.value));

    $("#destPills").addEventListener("change", (e) => {
      if (e.target.name === "destino") {
        state.destino = e.target.value;
        setErro("destino", false);
        sincronizarRota();
        atualizarResumo();
      }
    });

    inputData.addEventListener("input", (e) => {
      state.data = e.target.value;
      if (state.data) setErro("data", state.data < hojeISO());
      atualizarResumo();
    });

    const paxInput = $("#passageiros");
    paxInput.max = CFG.maxPassageiros;
    const setPax = (n) => {
      state.passageiros = Math.min(CFG.maxPassageiros, Math.max(1, Number.isFinite(n) ? Math.round(n) : 1));
      paxInput.value = state.passageiros;
      atualizarResumo();
    };
    $$("[data-pax]").forEach((b) => b.addEventListener("click", () => setPax(state.passageiros + Number(b.dataset.pax))));
    paxInput.addEventListener("change", () => setPax(parseInt(paxInput.value, 10)));
    paxInput.addEventListener("input", () => {
      const v = parseInt(paxInput.value, 10);
      if (v >= 1 && v <= CFG.maxPassageiros) { state.passageiros = v; atualizarResumo(); }
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (validarSimulacao()) irParaEtapa(2);
    });

    /* Checkout */
    const checkout = $("#checkoutForm");
    const tel = $("#whatsapp");
    tel.addEventListener("input", () => {
      let d = tel.value.replace(/\D/g, "").slice(0, 11);
      if (d.length > 6) d = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
      else if (d.length > 2) d = `(${d.slice(0, 2)}) ${d.slice(2)}`;
      else if (d.length) d = `(${d}`;
      tel.value = d;
    });

    $("#backToSim").addEventListener("click", () => irParaEtapa(1));

    checkout.addEventListener("submit", (e) => {
      e.preventDefault();
      const cliente = {
        nome: $("#nome").value.trim(),
        whatsapp: tel.value.trim(),
        email: $("#email").value.trim(),
        obs: $("#obs").value.trim()
      };
      if (!validarCheckout(cliente)) return;

      const reserva = {
        ...state,
        origemNome: getLocal(state.origem).nome,
        destinoNome: getLocal(state.destino).nome,
        precoPorPessoa: precoRota(),
        total: calcularTotal(),
        cliente,
        criadoEm: new Date().toISOString()
      };
      enviarSolicitacao(reserva);

      const url = linkWhats(montarMensagemReserva(cliente));
      $("#reopenWhats").href = url;
      window.open(url, "_blank", "noopener");
      irParaEtapa(3);
    });

    $("#newSim").addEventListener("click", () => {
      checkout.reset();
      irParaEtapa(1);
    });
  }

  /**
   * Ponto de integração futura (API de reservas, CRM, planilha, e-mail).
   * Hoje a solicitação segue pelo WhatsApp. Para integrar, faça um POST aqui:
   *   fetch("https://sua-api/reservas", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(reserva) })
   */
  function enviarSolicitacao(reserva) {
    document.dispatchEvent(new CustomEvent("rio:solicitacao", { detail: reserva }));
  }

  /* ---------- Botões "Reservar transfer" dos cards ---------- */
  function ligarCards() {
    $$("[data-book]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.origem = HUB.id;
        state.destino = btn.dataset.book;
        setErro("destino", false);
        sincronizarRota();
        atualizarResumo();
        irParaEtapa(1);
        setTimeout(() => $("#data").focus({ preventScroll: true }), 600);
      });
    });
  }

  /* ---------- Links gerais (WhatsApp, redes, contato) ---------- */
  function ligarLinksGerais() {
    const msg = "Olá, RIO TURISMO! Gostaria de informações sobre transfer entre o Galeão e a Região dos Lagos.";
    $$("[data-whats-generic]").forEach((a) => (a.href = linkWhats(msg)));
    const num = CFG.whatsapp.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
    $$("[data-whats-label]").forEach((a) => (a.textContent = `WhatsApp ${num}`));
    $$("[data-email-link]").forEach((a) => { a.href = `mailto:${CFG.empresa.email}`; a.textContent = CFG.empresa.email; });
    $$("[data-cidade]").forEach((s) => (s.textContent = CFG.empresa.cidade));
    $$("[data-social]").forEach((a) => (a.href = CFG.empresa[a.dataset.social] || "#"));
    $("#year").textContent = new Date().getFullYear();
  }

  /* ---------- Header, menu e animações ---------- */
  function ligarUI() {
    const header = $("#header");
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const toggle = $("#navToggle");
    const nav = $("#nav");
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open);
    });
    $$("a", nav).forEach((a) => a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }));

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
      $$(".reveal").forEach((el) => io.observe(el));
    } else {
      $$(".reveal").forEach((el) => el.classList.add("is-visible"));
    }
  }

  /* ---------- Início ---------- */
  montarOrigens();
  montarDestinos();
  ligarSimulador();
  ligarCards();
  ligarLinksGerais();
  ligarUI();
  sincronizarRota();
  atualizarResumo();
})();
