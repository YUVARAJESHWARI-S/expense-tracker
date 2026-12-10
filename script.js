let transactions = [];

try {
    transactions = JSON.parse(localStorage.getItem("transactions")) || [];
} catch {
    transactions = [];
}

let editingId = null;
let expenseChart = null;

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const addBtn = document.getElementById("addBtn");
const cancelBtn = document.getElementById("cancelBtn");

const transactionList = document.getElementById("transactionList");
const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");
const monthFilter = document.getElementById("monthFilter");

// Fix old saved transactions
transactions = transactions.map(function(t) {
    return {
        id: t.id || Date.now() + Math.random(),
        description: t.description || "Old Transaction",
        amount: Number(t.amount) || 0,
        type: t.type || "expense",
        category: t.category || "Other",
        date: t.date || new Date().toISOString().slice(0, 10)
    };
});

dateInput.value = new Date().toISOString().slice(0, 10);
monthFilter.value = new Date().toISOString().slice(0, 7);

function saveData() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}

function updateDashboard() {
    let income = 0;
    let expenses = 0;

    transactions.forEach(function(t) {
        if (t.type === "income") {
            income += t.amount;
        } else {
            expenses += t.amount;
        }
    });

    document.getElementById("incomeDisplay").textContent = income.toFixed(2);
    document.getElementById("expenseDisplay").textContent = expenses.toFixed(2);
    document.getElementById("balanceDisplay").textContent = (income - expenses).toFixed(2);

    updateMonthlySummary();
    updateChart();
}

function updateMonthlySummary() {
    const selectedMonth = monthFilter.value;

    const total = transactions
        .filter(function(t) {
            return t.type === "expense" && t.date.startsWith(selectedMonth);
        })
        .reduce(function(sum, t) {
            return sum + t.amount;
        }, 0);

    document.getElementById("monthlyExpense").textContent = total.toFixed(2);
}

function updateChart() {
    const categoryTotals = {};

    transactions.forEach(function(t) {
        if (t.type === "expense") {
            categoryTotals[t.category] =
                (categoryTotals[t.category] || 0) + t.amount;
        }
    });

    const canvas = document.getElementById("expenseChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    if (expenseChart) {
        expenseChart.destroy();
    }

    expenseChart = new Chart(canvas, {
        type: "doughnut",
        data: {
            labels: Object.keys(categoryTotals),
            datasets: [{
                data: Object.values(categoryTotals)
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}

function displayTransactions() {
    transactionList.innerHTML = "";

    const search = searchInput.value.toLowerCase();
    const filter = filterType.value;

    const filtered = transactions.filter(function(t) {
        const matchesSearch =
            t.description.toLowerCase().includes(search) ||
            t.category.toLowerCase().includes(search);

        const matchesType = filter === "all" || t.type === filter;

        return matchesSearch && matchesType;
    });

    filtered.forEach(function(t) {
        const item = document.createElement("li");

        const text = document.createElement("span");
        text.textContent =
            t.description + " - ₹" + t.amount.toFixed(2) +
            " | " + t.category + " | " + t.date + " | " + t.type;

        const editBtn = document.createElement("button");
        editBtn.textContent = "Edit";

        editBtn.onclick = function() {
            descriptionInput.value = t.description;
            amountInput.value = t.amount;
            typeInput.value = t.type;
            categoryInput.value = t.category;
            dateInput.value = t.date;

            editingId = t.id;
            addBtn.textContent = "Update Transaction";
            cancelBtn.hidden = false;

            document.getElementById("formTitle").textContent = "Edit Transaction";
        };

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";

        deleteBtn.onclick = function() {
            transactions = transactions.filter(function(x) {
                return x.id !== t.id;
            });

            saveData();
            updateDashboard();
            displayTransactions();
        };

        item.appendChild(text);
        item.appendChild(editBtn);
        item.appendChild(deleteBtn);

        transactionList.appendChild(item);
    });

    if (filtered.length === 0) {
        const empty = document.createElement("li");
        empty.textContent = "No transactions found.";
        transactionList.appendChild(empty);
    }
}

function resetForm() {
    descriptionInput.value = "";
    amountInput.value = "";
    typeInput.value = "income";
    categoryInput.value = "Salary";
    dateInput.value = new Date().toISOString().slice(0, 10);

    editingId = null;
    addBtn.textContent = "Add Transaction";
    cancelBtn.hidden = true;

    document.getElementById("formTitle").textContent = "Add Transaction";
}

addBtn.addEventListener("click", function() {
    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    if (!description || !Number.isFinite(amount) || amount <= 0 || !date) {
        alert("Please enter valid transaction details!");
        return;
    }

    if (editingId !== null) {
        const transaction = transactions.find(function(t) {
            return t.id === editingId;
        });

        if (transaction) {
            transaction.description = description;
            transaction.amount = amount;
            transaction.type = type;
            transaction.category = category;
            transaction.date = date;
        }
    } else {
        transactions.push({
            id: Date.now() + Math.random(),
            description: description,
            amount: amount,
            type: type,
            category: category,
            date: date
        });
    }

    saveData();
    resetForm();
    updateDashboard();
    displayTransactions();
});

cancelBtn.addEventListener("click", resetForm);
searchInput.addEventListener("input", displayTransactions);
filterType.addEventListener("change", displayTransactions);
monthFilter.addEventListener("change", updateMonthlySummary);

saveData();
updateDashboard();
displayTransactions();