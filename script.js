  const I18N = {
    en: {
      appTitle: "LeadPredictor", language: "Language", currency: "Currency",
      startDate: "Campaign start", endDate: "Campaign end",
      totalRevenue: "Total revenue", avgOrder: "Avg. order value",
      chartTitle: "Campaign funnel", chartPlaceholder: "Chart placeholder",
      prospects: "Prospects", leads: "Leads", customers: "Customers",
      leadRate: "Lead Response Rate", prospectRate: "Prospect Response Rate",
      perDay: "per day", month: "Month", errDates: "End date must be on or after the start date.",
      errInputs: "Enter a total revenue and an avg. order value greater than 0.",
      errRates: "Response rates must be above 0% to calculate leads and prospects."
    },
    es: {
      appTitle: "LeadPredictor", language: "Idioma", currency: "Moneda",
      startDate: "Inicio de campaña", endDate: "Fin de campaña",
      totalRevenue: "Ingresos totales", avgOrder: "Valor medio de pedido",
      chartTitle: "Embudo de campaña", chartPlaceholder: "Marcador del gráfico",
      prospects: "Prospectos", leads: "Leads", customers: "Clientes",
      leadRate: "Tasa de respuesta de leads", prospectRate: "Tasa de respuesta de prospectos",
      perDay: "por día", month: "Mes", errDates: "La fecha de fin debe ser igual o posterior a la de inicio.",
      errInputs: "Introduce unos ingresos totales y un valor medio de pedido mayores que 0.",
      errRates: "Las tasas de respuesta deben ser superiores al 0% para calcular leads y prospectos."
    },
    de: {
      appTitle: "LeadPredictor", language: "Sprache", currency: "Währung",
      startDate: "Kampagnenstart", endDate: "Kampagnenende",
      totalRevenue: "Gesamtumsatz", avgOrder: "Ø Bestellwert",
      chartTitle: "Kampagnen-Trichter", chartPlaceholder: "Diagramm-Platzhalter",
      prospects: "Interessenten", leads: "Leads", customers: "Kunden",
      leadRate: "Lead-Antwortrate", prospectRate: "Interessenten-Antwortrate",
      perDay: "pro Tag", month: "Monat", errDates: "Das Enddatum muss am oder nach dem Startdatum liegen.",
      errInputs: "Bitte einen Gesamtumsatz und einen Ø Bestellwert größer als 0 eingeben.",
      errRates: "Antwortraten müssen über 0 % liegen, um Leads und Interessenten zu berechnen."
    },
    bg: {
      appTitle: "LeadPredictor", language: "Език", currency: "Валута",
      startDate: "Начало на кампанията", endDate: "Край на кампанията",
      totalRevenue: "Общ приход", avgOrder: "Средна стойност на поръчка",
      chartTitle: "Фуния на кампанията", chartPlaceholder: "Място за графика",
      prospects: "Потенциални клиенти", leads: "Лийдове", customers: "Клиенти",
      leadRate: "Процент отговори на лийдове", prospectRate: "Процент отговори на потенциални клиенти",
      perDay: "на ден", month: "Месец", errDates: "Крайната дата трябва да е същата или след началната.",
      errInputs: "Въведете общ приход и средна стойност на поръчка, по-големи от 0.",
      errRates: "Процентите на отговор трябва да са над 0%, за да се изчислят лийдове и потенциални клиенти."
    }
  };

  const LOCALES = { en: "en-US", es: "es-ES", de: "de-DE", bg: "bg-BG" };

  const el = id => document.getElementById(id);
  const langSel = el("language"), curSel = el("currency");
  const startEl = el("startDate"), endEl = el("endDate");
  const revEl = el("revenue"), aovEl = el("aov");
  const leadEl = el("leadRate"), prospectEl = el("prospectRate");

  function t(key) {
    const lang = langSel.value;
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key];
  }

  function fmtNumber(n) {
    return new Intl.NumberFormat(LOCALES[langSel.value], { maximumFractionDigits: 0 }).format(n);
  }

  // Currency symbol for the money prefixes, e.g. "$", "€", "лв"
  function currencySymbol() {
    const parts = new Intl.NumberFormat(LOCALES[langSel.value], {
      style: "currency",
      currency: curSel.value
    }).formatToParts(0);
    return parts.find(p => p.type === "currency").value;
  }

  // Give the input enough left padding for its currency prefix, whatever its width
  // (a symbol like "€" or a code like "EUR" / "BGN" in some languages)
  function fitInputPadding(prefixId, inputEl) {
    const prefix = el(prefixId);
    inputEl.style.paddingLeft = (prefix.offsetWidth + 22) + "px";
  }

  function applyTranslations() {
    document.documentElement.lang = langSel.value;
    document.querySelectorAll("[data-i18n]").forEach(node => {
      node.textContent = t(node.dataset.i18n);
    });
  }

  // ---------- Horizontal bar chart: one row per campaign month ----------

  const chartWrap = el("chartWrap"), chartRows = el("chartRows"), tipEl = el("tooltip");
  let rowsData = [];

  function renderChart(values, startStr, endStr, ok) {
    chartRows.innerHTML = "";
    rowsData = [];
    if (!ok || values.prospects === null) {
      chartRows.innerHTML = '<div class="chart-empty">—</div>';
      return;
    }

    // Month numbers come from the date strings, so time zones cannot shift them
    const [sy, sm] = startStr.split("-").map(Number);
    const [ey, em] = endStr.split("-").map(Number);
    const n = (ey - sy) * 12 + (em - sm) + 1;

    const fmtMonth = new Intl.DateTimeFormat(LOCALES[langSel.value], { month: "short", year: "numeric" });
    const max = values.prospects;
    const width = v => (max > 0 ? (v / max) * 100 : 0) + "%";

    for (let i = 1; i <= n; i++) {
      const label = fmtMonth.format(new Date(sy, sm - 1 + i - 1, 1));
      // Cumulative totals: linear ramp, so the final month equals the full totals
      const cum = {
        prospects: Math.ceil(values.prospects * i / n),
        leads: Math.ceil(values.leads * i / n),
        customers: Math.ceil(values.customers * i / n)
      };
      rowsData.push({ i, label, cum });

      const row = document.createElement("div");
      row.className = "chart-row";
      row.dataset.idx = rowsData.length - 1;
      row.innerHTML = `
        <div class="row-label">${label}</div>
        <div class="row-track">
          <span class="bar-prospects" style="width:${width(cum.prospects)}"></span>
          <span class="bar-leads" style="width:${width(cum.leads)}"></span>
          <span class="bar-customers" style="width:${width(cum.customers)}"></span>
        </div>`;
      chartRows.appendChild(row);
    }
  }

  function tooltipHtml(d) {
    return `<strong>${t("month")} #${d.i}</strong> · ${d.label}<br>` +
      `${t("prospects")}: ${fmtNumber(d.cum.prospects)}<br>` +
      `${t("leads")}: ${fmtNumber(d.cum.leads)}<br>` +
      `${t("customers")}: ${fmtNumber(d.cum.customers)}`;
  }

  chartRows.addEventListener("mousemove", e => {
    const row = e.target.closest(".chart-row");
    if (!row) { tipEl.classList.remove("show"); return; }

    tipEl.innerHTML = tooltipHtml(rowsData[row.dataset.idx]);
    const r = chartWrap.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const w = tipEl.offsetWidth;
    // Flip to the left of the cursor when the tooltip would overflow on the right
    const left = x + 16 + w > r.width ? x - w - 16 : x + 16;
    tipEl.style.left = Math.max(0, left) + "px";
    tipEl.style.top = y + "px";
    tipEl.classList.add("show");
  });
  chartWrap.addEventListener("mouseleave", () => tipEl.classList.remove("show"));

  function render() {
    applyTranslations();

    const sym = currencySymbol();
    el("revPrefix").textContent = sym;
    el("aovPrefix").textContent = sym;
    fitInputPadding("revPrefix", revEl);
    fitInputPadding("aovPrefix", aovEl);

    for (const range of [leadEl, prospectEl]) {
      range.style.setProperty("--fill", range.value + "%");
      el(range.id + "Out").textContent = Number(range.value).toFixed(2) + "%";
    }

    const revenue = parseFloat(revEl.value);
    const aov = parseFloat(aovEl.value);
    const revOk = revenue > 0, aovOk = aov > 0;

    const start = new Date(startEl.value), end = new Date(endEl.value);
    const datesOk = startEl.value && endEl.value && end >= start;
    const days = datesOk ? Math.round((end - start) / 86400000) + 1 : 0;

    const leadPct = Number(leadEl.value);
    const prospectPct = Number(prospectEl.value);

    let error = "";
    if (!datesOk) error = t("errDates");
    else if (!revOk || !aovOk) error = t("errInputs");
    else if (leadPct <= 0 || prospectPct <= 0) error = t("errRates");
    el("error").textContent = error;

    const values = { prospects: null, leads: null, customers: null };
    if (!error) {
      // Work backwards from revenue; each stage is rounded up
      values.customers = Math.ceil(revenue / aov);
      values.leads = Math.ceil(values.customers * 100 / leadPct);
      values.prospects = Math.ceil(values.leads * 100 / prospectPct);
    }

    // Each card shows its share of prospects (the top of the funnel)
    const base = values.prospects;
    renderChart(values, startEl.value, endEl.value, !error);
    for (const key of ["prospects", "leads", "customers"]) {
      const v = values[key];
      const share = v === null ? null : v / base;
      el(key + "Value").textContent = v === null ? "—" : fmtNumber(v);
      el(key + "Pct").textContent = share === null ? "—" : Math.round(share * 100) + "%";
      el(key + "Bar").style.width = share === null ? "0%" : Math.min(share * 100, 100) + "%";
      el(key + "PerDay").textContent =
        v === null ? "" : `≈ ${fmtNumber(Math.ceil(v / days))} ${t("perDay")}`;
    }
  }

  [langSel, curSel, startEl, endEl, revEl, aovEl, leadEl, prospectEl]
    .forEach(input => input.addEventListener("input", render));
  langSel.addEventListener("change", render);
  curSel.addEventListener("change", render);

  render();
