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

  /* ---------- Estado da viagem ---------- */
  const state = {
    origem: CFG.origens[0].id,
    destino: null,
    data: "",
    horario: "",
    passageiros: 1
  };

  const getDestino = (id) => CFG.destinos.find((d) => d.id === id);
  const getOrigem = (id) => CFG.origens.find((o) => o.id === id);

  /** Valor total = preço por pessoa × número de passageiros */
  function calcularTotal() {
    const d = getDestino(state.destino);
    return d ? d.preco * state.passageiros : 0;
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
    const d = getDestino(state.destino);
    const linhas = [
      "*Solicitação de reserva | RIO TURISMO*",
      "",
      `*Origem:* ${getOrigem(state.origem).nome}`,
      `*Destino:* ${d.nome}`,
      `*Data:* ${formatarData(state.data)}`,
      `*Horário:* ${state.horario}`,
      `*Passageiros:* ${state.passageiros}`,
      `*Preço por pessoa:* ${fmtBRL(d.preco)}`,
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
    sel.innerHTML = CFG.origens.map((o) => `<option value="${o.id}">${o.nome}</option>`).join("");
    sel.value = state.origem;
  }

  function montarDestinos() {
    const box = $("#destPills");
    box.innerHTML = CFG.destinos.map((d) => {
      const [int, dec] = d.preco.toFixed(2).split(".");
      return `
        <label class="dest-pill" data-dest="${d.id}">
          <input type="radio" name="destino" value="${d.id}">
          <span class="dest-pill__name">${d.nome}</span>
          <span class="dest-pill__price"><small>R$ </small>${int}<small>,${dec}</small></span>
          <span class="dest-pill__per">por pessoa</span>
        </label>`;
    }).join("");
  }

  /* ---------- Atualização do resumo ---------- */
  function atualizarResumo() {
    const d = getDestino(state.destino);
    const total = calcularTotal();
    const valores = {
      origem: getOrigem(state.origem).nome,
      destino: d ? d.nome : "—",
      data: state.data ? formatarData(state.data) : "—",
      horario: state.horario || "—",
      passageiros: String(state.passageiros),
      preco: d ? fmtBRL(d.preco) : "—",
      total: fmtBRL(total),
      formula: d
        ? `${fmtBRL(d.preco)} × ${state.passageiros} passageiro${state.passageiros > 1 ? "s" : ""}`
        : "Escolha um destino para calcular"
    };
    $$("[data-sum]").forEach((el) => {
      const k = el.dataset.sum;
      if (el.textContent !== valores[k]) {
        el.textContent = valores[k];
        if (k === "total") {
          el.classList.remove("bump");
          void el.offsetWidth;
          el.classList.add("bump");
        }
      }
    });
    $$(".dest-pill").forEach((p) => p.classList.toggle("is-checked", p.dataset.dest === state.destino));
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
    ok = setErro("destino", !state.destino) && ok;
    ok = setErro("data", !state.data || state.data < hojeISO()) && ok;
    ok = setErro("horario", !state.horario) && ok;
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

    $("#origem").addEventListener("change", (e) => { state.origem = e.target.value; atualizarResumo(); });

    $("#destPills").addEventListener("change", (e) => {
      if (e.target.name === "destino") {
        state.destino = e.target.value;
        setErro("destino", false);
        atualizarResumo();
      }
    });

    inputData.addEventListener("input", (e) => {
      state.data = e.target.value;
      if (state.data) setErro("data", state.data < hojeISO());
      atualizarResumo();
    });

    $("#horario").addEventListener("input", (e) => {
      state.horario = e.target.value;
      if (state.horario) setErro("horario", false);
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
        destinoNome: getDestino(state.destino).nome,
        precoPorPessoa: getDestino(state.destino).preco,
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
        const id = btn.dataset.book;
        const radio = $(`#destPills input[value="${id}"]`);
        if (radio) { radio.checked = true; state.destino = id; setErro("destino", false); }
        atualizarResumo();
        irParaEtapa(1);
        setTimeout(() => $("#data").focus({ preventScroll: true }), 600);
      });
    });
  }

  /* ---------- Links gerais (WhatsApp, redes, contato) ---------- */
  function ligarLinksGerais() {
    const msg = "Olá, RIO TURISMO! Gostaria de informações sobre transfer do Galeão para a Região dos Lagos.";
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
  atualizarResumo();
})();
