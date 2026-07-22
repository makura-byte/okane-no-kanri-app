(function () {
  "use strict";

  const STORAGE_KEY = "fixedCostItems";

  const CATEGORY_LABELS = {
    video: "動画配信",
    music: "音楽",
    software: "ソフトウェア",
    telecom: "通信",
    insurance: "保険",
    other: "その他",
  };

  const CYCLE_LABELS = {
    monthly: "月",
    yearly: "年",
  };

  const form = document.getElementById("itemForm");
  const nameInput = document.getElementById("serviceName");
  const priceInput = document.getElementById("price");
  const cycleInput = document.getElementById("cycle");
  const categoryInput = document.getElementById("category");
  const formError = document.getElementById("formError");

  const totalMonthlyEl = document.getElementById("totalMonthly");
  const totalYearlyEl = document.getElementById("totalYearly");
  const itemCountEl = document.getElementById("itemCount");

  const itemListEl = document.getElementById("itemList");
  const emptyStateEl = document.getElementById("emptyState");
  const clearAllBtn = document.getElementById("clearAllBtn");

  const breakdownCard = document.getElementById("breakdownCard");
  const breakdownListEl = document.getElementById("breakdownList");

  let items = loadItems();

  function loadItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.name === "string" &&
          typeof item.price === "number" &&
          (item.cycle === "monthly" || item.cycle === "yearly") &&
          typeof item.category === "string"
      );
    } catch (e) {
      return [];
    }
  }

  function saveItems() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function formatYen(amount) {
    return Math.round(amount).toLocaleString("ja-JP") + "円";
  }

  function monthlyAmountOf(item) {
    if (item.cycle === "monthly") return item.price;
    return item.price / 12;
  }

  function yearlyAmountOf(item) {
    if (item.cycle === "yearly") return item.price;
    return item.price * 12;
  }

  function createId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function render() {
    renderSummary();
    renderList();
    renderBreakdown();
  }

  function renderSummary() {
    const totalMonthly = items.reduce((sum, item) => sum + monthlyAmountOf(item), 0);
    const totalYearly = items.reduce((sum, item) => sum + yearlyAmountOf(item), 0);
    totalMonthlyEl.textContent = formatYen(totalMonthly);
    totalYearlyEl.textContent = formatYen(totalYearly);
    itemCountEl.textContent = `登録件数: ${items.length}件`;
  }

  function renderList() {
    itemListEl.innerHTML = "";

    if (items.length === 0) {
      emptyStateEl.hidden = false;
      return;
    }
    emptyStateEl.hidden = true;

    const sorted = [...items].sort((a, b) => monthlyAmountOf(b) - monthlyAmountOf(a));

    for (const item of sorted) {
      const li = document.createElement("li");
      li.className = "item-row";

      const main = document.createElement("div");
      main.className = "item-main";

      const nameEl = document.createElement("p");
      nameEl.className = "item-name";
      nameEl.textContent = item.name;

      const metaEl = document.createElement("p");
      metaEl.className = "item-meta";
      metaEl.textContent = `${CATEGORY_LABELS[item.category] || "その他"} ・ ${formatYen(
        item.price
      )}/${CYCLE_LABELS[item.cycle]}`;

      const monthlyEl = document.createElement("p");
      monthlyEl.className = "item-monthly";
      monthlyEl.textContent = `月換算: ${formatYen(monthlyAmountOf(item))}`;

      main.appendChild(nameEl);
      main.appendChild(metaEl);
      main.appendChild(monthlyEl);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn btn-danger btn-small item-delete";
      deleteBtn.textContent = "削除";
      deleteBtn.addEventListener("click", () => deleteItem(item.id));

      li.appendChild(main);
      li.appendChild(deleteBtn);
      itemListEl.appendChild(li);
    }
  }

  function renderBreakdown() {
    breakdownListEl.innerHTML = "";

    if (items.length === 0) {
      breakdownCard.hidden = true;
      return;
    }

    const totalsByCategory = {};
    for (const item of items) {
      const key = item.category;
      totalsByCategory[key] = (totalsByCategory[key] || 0) + monthlyAmountOf(item);
    }

    const grandTotal = Object.values(totalsByCategory).reduce((sum, v) => sum + v, 0);

    const entries = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);

    if (entries.length === 0 || grandTotal <= 0) {
      breakdownCard.hidden = true;
      return;
    }

    breakdownCard.hidden = false;

    for (const [category, amount] of entries) {
      const li = document.createElement("li");

      const nameEl = document.createElement("span");
      nameEl.className = "breakdown-name";
      nameEl.textContent = CATEGORY_LABELS[category] || "その他";

      const figuresEl = document.createElement("span");
      figuresEl.className = "breakdown-figures";
      const percent = (amount / grandTotal) * 100;
      figuresEl.innerHTML = `<strong>${formatYen(amount)}</strong> / 月 (${percent.toFixed(1)}%)`;

      li.appendChild(nameEl);
      li.appendChild(figuresEl);
      breakdownListEl.appendChild(li);
    }
  }

  function deleteItem(id) {
    items = items.filter((item) => item.id !== id);
    saveItems();
    render();
  }

  function showError(message) {
    formError.textContent = message;
    formError.hidden = false;
  }

  function clearError() {
    formError.hidden = true;
    formError.textContent = "";
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearError();

    const name = nameInput.value.trim();
    const price = parseFloat(priceInput.value);
    const cycle = cycleInput.value;
    const category = categoryInput.value;

    if (!name) {
      showError("サービス名を入力してください。");
      nameInput.focus();
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      showError("金額は0より大きい数値を入力してください。");
      priceInput.focus();
      return;
    }

    items.push({
      id: createId(),
      name,
      price,
      cycle,
      category,
    });

    saveItems();
    render();

    form.reset();
    cycleInput.value = "monthly";
    categoryInput.value = "video";
    nameInput.focus();
  });

  clearAllBtn.addEventListener("click", () => {
    if (items.length === 0) return;
    const confirmed = window.confirm("登録したすべての項目を削除します。よろしいですか?");
    if (!confirmed) return;
    items = [];
    saveItems();
    render();
  });

  render();
})();
