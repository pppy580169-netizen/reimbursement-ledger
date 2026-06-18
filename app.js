const BUDGET = 1500;
const DB_NAME = "lab-reimbursement-ledger";
const STORE_NAME = "expenses";

const form = document.querySelector("#expenseForm");
const nameInput = document.querySelector("#expenseName");
const amountInput = document.querySelector("#expenseAmount");
const invoiceInput = document.querySelector("#invoiceFile");
const invoiceLabel = document.querySelector("#invoiceLabel");
const spentAmount = document.querySelector("#spentAmount");
const remainingAmount = document.querySelector("#remainingAmount");
const progressBar = document.querySelector("#progressBar");
const entryCount = document.querySelector("#entryCount");
const expenseList = document.querySelector("#expenseList");
const emptyState = document.querySelector("#emptyState");
const resetButton = document.querySelector("#resetButton");
const template = document.querySelector("#expenseTemplate");

let db;
let expenses = [];

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.info("Service worker registration skipped.", error);
    });
  });
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      const database = request.result;
      const store = database.createObjectStore(STORE_NAME, { keyPath: "id" });
      store.createIndex("createdAt", "createdAt");
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transaction(mode = "readonly") {
  return db.transaction(STORE_NAME, mode).objectStore(STORE_NAME);
}

function getAllExpenses() {
  return new Promise((resolve, reject) => {
    const request = transaction().getAll();
    request.onsuccess = () => {
      const rows = request.result.sort((a, b) => b.createdAt - a.createdAt);
      resolve(rows);
    };
    request.onerror = () => reject(request.error);
  });
}

function saveExpense(expense) {
  return new Promise((resolve, reject) => {
    const request = transaction("readwrite").put(expense);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function deleteExpense(id) {
  return new Promise((resolve, reject) => {
    const request = transaction("readwrite").delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function clearExpenses() {
  return new Promise((resolve, reject) => {
    const request = transaction("readwrite").clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function formatCurrency(value) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
  }).format(value);
}

function formatDate(timestamp) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function render() {
  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  const remaining = BUDGET - total;
  const progress = Math.min(Math.max((total / BUDGET) * 100, 0), 100);

  spentAmount.textContent = formatCurrency(total);
  remainingAmount.textContent = formatCurrency(remaining);
  remainingAmount.style.color = remaining < 0 ? "var(--danger)" : "var(--text)";
  progressBar.style.width = `${progress}%`;
  progressBar.style.background = remaining < 0 ? "var(--danger)" : "var(--accent)";
  entryCount.textContent = `${expenses.length} 笔`;
  emptyState.hidden = expenses.length > 0;
  expenseList.replaceChildren();

  for (const expense of expenses) {
    const node = template.content.firstElementChild.cloneNode(true);
    const invoiceText = expense.invoice ? ` · 已上传 ${expense.invoice.name}` : " · 未上传发票";

    node.querySelector(".expense-name").textContent = expense.name;
    node.querySelector(".expense-meta").textContent = `${formatDate(expense.createdAt)}${invoiceText}`;
    node.querySelector(".expense-amount").textContent = formatCurrency(expense.amount);

    const invoiceButton = node.querySelector(".invoice-button");
    invoiceButton.disabled = !expense.invoice;
    invoiceButton.textContent = expense.invoice ? "查看发票" : "无发票";
    invoiceButton.addEventListener("click", () => openInvoice(expense));

    node.querySelector(".delete-button").addEventListener("click", async () => {
      await deleteExpense(expense.id);
      await refresh();
    });

    expenseList.append(node);
  }
}

function openInvoice(expense) {
  if (!expense.invoice) return;

  const url = URL.createObjectURL(expense.invoice.blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.target = "_blank";
  anchor.rel = "noopener";
  anchor.download = expense.invoice.name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function refresh() {
  expenses = await getAllExpenses();
  render();
}

invoiceInput.addEventListener("change", () => {
  const file = invoiceInput.files?.[0];
  invoiceLabel.textContent = file ? file.name : "点按上传 PDF 发票";
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = nameInput.value.trim();
  const amount = Number(amountInput.value);
  const invoiceFile = invoiceInput.files?.[0] ?? null;

  if (!name || !Number.isFinite(amount) || amount <= 0) return;

  if (invoiceFile && invoiceFile.type !== "application/pdf" && !invoiceFile.name.toLowerCase().endsWith(".pdf")) {
    window.alert("请上传 PDF 格式的发票。");
    return;
  }

  await saveExpense({
    id: crypto.randomUUID(),
    name,
    amount: Math.round(amount * 100) / 100,
    createdAt: Date.now(),
    invoice: invoiceFile
      ? {
          name: invoiceFile.name,
          type: invoiceFile.type || "application/pdf",
          size: invoiceFile.size,
          blob: invoiceFile,
        }
      : null,
  });

  form.reset();
  invoiceLabel.textContent = "点按上传 PDF 发票";
  nameInput.focus();
  await refresh();
});

resetButton.addEventListener("click", async () => {
  if (!expenses.length) return;

  const confirmed = window.confirm("确定清空所有花费和已上传发票吗？此操作不能撤销。");
  if (!confirmed) return;

  await clearExpenses();
  await refresh();
});

openDatabase()
  .then((database) => {
    db = database;
    return refresh();
  })
  .catch((error) => {
    console.error(error);
    window.alert("本地数据库打开失败，请换用 Safari、Chrome 或 Edge 再试。");
  });
