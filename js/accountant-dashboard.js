// ============================================
// GABRIELYN D.T. FINANCIAL SYSTEM
// ACCOUNTANT DASHBOARD JAVASCRIPT
// ============================================


// ============================================
// LOAD AND VERIFY ACCOUNTANT ACCOUNT
// ============================================

async function loadDashboard() {

    const message = document.getElementById("message");

    try {

        message.textContent = "Checking your account...";

        const response = await fetch("/api/auth/me", {
            method: "GET",
            credentials: "same-origin",
            headers: {
                "Accept": "application/json"
            }
        });

        const result = await response.json();

        if (!response.ok || !result.success || !result.user) {

            message.textContent =
                result.message || "Please log in again.";

            setTimeout(() => {
                window.location.replace("/");
            }, 2000);

            return;
        }

        if (result.user.role !== "ACCOUNTANT") {

            message.textContent =
                "Access denied. Accountant account required.";

            setTimeout(() => {
                window.location.replace("/");
            }, 2000);

            return;
        }

        document.getElementById("accountantName").textContent =
            result.user.full_name;

        await loadFinancialSummary();

        await loadTransactionHistory();

        message.textContent =
            "Your Accountant account is authenticated successfully.";

    } catch (error) {

        console.error("Accountant Dashboard Error:", error);

        message.textContent =
            "Unable to load dashboard information. Please check your server.";

    }

}


// ============================================
// LOAD FINANCIAL SUMMARY
// ============================================

async function loadFinancialSummary() {

    try {

        const response = await fetch("/api/accountant/summary", {
            method: "GET",
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load summary.");
        }

        document.getElementById("usdBalance").textContent =
            "$" + Number(result.summary.usd_balance).toLocaleString(
                "en-US",
                { minimumFractionDigits: 2, maximumFractionDigits: 2 }
            );

        document.getElementById("lrdBalance").textContent =
            "L$" + Number(result.summary.lrd_balance).toLocaleString(
                "en-US",
                { minimumFractionDigits: 2, maximumFractionDigits: 2 }
            );

    } catch (error) {

        console.error("Financial Summary Error:", error);

        document.getElementById("usdBalance").textContent = "Unavailable";

        document.getElementById("lrdBalance").textContent = "Unavailable";

    }

}


// ============================================
// SAFE HTML DISPLAY
// ============================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];

    });

}


// ============================================
// PREPARE TRANSACTION HISTORY DISPLAY
// ============================================

function prepareTransactionHistoryDisplay() {

    let container = document.getElementById(
        "transactionHistoryContainer"
    );

    if (container) {
        return container;
    }

    const message = document.getElementById(
        "transactionHistoryMessage"
    );

    if (!message) {
        console.error("Transaction history display element was not found.");
        return null;
    }

    container = document.createElement("div");

    container.id = "transactionHistoryContainer";

    container.style.width = "100%";
    container.style.overflowX = "auto";
    container.style.marginTop = "15px";

    message.insertAdjacentElement("afterend", container);

    return container;

}


// ============================================
// LOAD ACCOUNTANT TRANSACTION HISTORY
// ============================================

async function loadTransactionHistory() {

    const container = prepareTransactionHistoryDisplay();

    if (!container) {
        return;
    }

    container.innerHTML = `
        <p style="padding:15px;">
            Loading transaction history...
        </p>
    `;

    try {

        const response = await fetch(
            "/api/accountant/transactions",
            {
                method: "GET",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json"
                }
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Unable to load transaction history."
            );

        }

        const transactions = result.transactions || [];

        if (transactions.length === 0) {

            container.innerHTML = `
                <p style="padding:15px; color:#687386;">
                    No transactions have been recorded yet.
                </p>
            `;

            return;
        }

        const rows = transactions.map(transaction => {

            const isReceived =
                transaction.transaction_type === "INCOME" ||
                transaction.transaction_type === "DEPOSIT";

            const isReversed =
                Number(transaction.is_reversed) === 1;

            const typeLabel = isReceived
                ? (
                    transaction.transaction_type === "DEPOSIT"
                        ? "Customer Deposit"
                        : "Business Income"
                )
                : "Money Used";

            const amountPrefix =
                transaction.currency === "USD" ? "$" : "L$";

            const amount = amountPrefix +
                Number(transaction.amount).toLocaleString(
                    "en-US",
                    {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }
                );

            const date = transaction.transaction_date
                ? new Date(
                    String(transaction.transaction_date).replace(" ", "T")
                ).toLocaleString()
                : "Not available";

            const status = isReversed
                ? `
                    <span style="color:#c0392b; font-weight:bold;">
                        REVERSED
                    </span>
                    <br>
                    <small>
                        ${escapeHTML(transaction.reversal_reason || "")}
                    </small>
                    ${transaction.reversed_by_name
                        ? `<br><small>By: ${escapeHTML(transaction.reversed_by_name)}</small>`
                        : ""}
                `
                : `
                    <span style="color:#15803d; font-weight:bold;">
                        ACTIVE
                    </span>
                `;

            return `
                <tr>
                    <td>${escapeHTML(transaction.transaction_id)}</td>

                    <td>${typeLabel}</td>

                    <td style="font-weight:bold;">
                        ${escapeHTML(amount)}
                    </td>

                    <td>
                        ${escapeHTML(transaction.customer_name || "Not specified")}
                    </td>

                    <td>
                        ${escapeHTML(transaction.description || "")}
                    </td>

                    <td>
                        ${escapeHTML(transaction.payment_method || "Not specified")}
                    </td>

                    <td>
                        ${escapeHTML(transaction.reference_number || "N/A")}
                    </td>

                    <td>
                        ${escapeHTML(date)}
                    </td>

                    <td>
                        ${status}
                    </td>
                </tr>
            `;

        }).join("");

        container.innerHTML = `

            <p style="margin-bottom:12px; color:#687386;">
                ${transactions.length} transaction(s) found.
                Showing your latest 500 records at most.
            </p>

            <table style="
                width:100%;
                min-width:1100px;
                border-collapse:collapse;
                background:#ffffff;
            ">

                <thead>

                    <tr style="background:#eef2f7; text-align:left;">

                        <th style="padding:12px;">ID</th>

                        <th style="padding:12px;">Type</th>

                        <th style="padding:12px;">Amount</th>

                        <th style="padding:12px;">Customer / Recipient</th>

                        <th style="padding:12px;">Description / Purpose</th>

                        <th style="padding:12px;">Payment Method</th>

                        <th style="padding:12px;">Reference</th>

                        <th style="padding:12px;">Date & Time</th>

                        <th style="padding:12px;">Status</th>

                    </tr>

                </thead>

                <tbody>

                    ${rows}

                </tbody>

            </table>

        `;

        container.querySelectorAll("th, td").forEach(cell => {

            cell.style.padding = "12px";
            cell.style.borderBottom = "1px solid #e5e7eb";
            cell.style.fontSize = "13px";
            cell.style.verticalAlign = "top";

        });

    } catch (error) {

        console.error("Transaction History Error:", error);

        container.innerHTML = `
            <p style="padding:15px; color:#c0392b;">
                Unable to load transaction history.
                ${escapeHTML(error.message)}
            </p>
        `;

    }

}


// ============================================
// RECORD MONEY RECEIVED
// ============================================

async function recordIncome(event) {

    event.preventDefault();

    const form = document.getElementById("incomeForm");

    const message = document.getElementById("incomeMessage");

    const submitButton =
        form.querySelector('button[type="submit"]');

    const transactionData = {

        amount: document.getElementById("incomeAmount").value.trim(),

        currency: document.getElementById("incomeCurrency").value,

        customer_name:
            document.getElementById("incomeCustomer").value.trim(),

        payment_method:
            document.getElementById("incomePayment").value,

        reference_number:
            document.getElementById("incomeReference").value.trim(),

        description:
            document.getElementById("incomeDescription").value.trim()

    };

    try {

        submitButton.disabled = true;

        message.textContent = "Recording money received...";

        const response = await fetch("/api/accountant/income", {

            method: "POST",

            credentials: "same-origin",

            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },

            body: JSON.stringify(transactionData)

        });

        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Unable to record money received."
            );

        }

        message.textContent = result.message;

        message.style.color = "#15803d";

        form.reset();

        await loadFinancialSummary();

        await loadTransactionHistory();

    } catch (error) {

        console.error("Record Income Error:", error);

        message.textContent = error.message;

        message.style.color = "#c0392b";

    } finally {

        submitButton.disabled = false;

    }

}


// ============================================
// RECORD CUSTOMER DEPOSIT
// ============================================

async function recordDeposit(event) {

    event.preventDefault();

    const form = document.getElementById("depositForm");

    const message = document.getElementById("depositMessage");

    const submitButton =
        form.querySelector('button[type="submit"]');

    const transactionData = {

        amount: document.getElementById("depositAmount").value.trim(),

        currency: document.getElementById("depositCurrency").value,

        customer_name:
            document.getElementById("depositCustomer").value.trim(),

        payment_method:
            document.getElementById("depositPayment").value,

        reference_number:
            document.getElementById("depositReference").value.trim(),

        description:
            document.getElementById("depositDescription").value.trim()

    };

    try {

        submitButton.disabled = true;

        message.textContent = "Recording customer deposit...";

        const response = await fetch("/api/accountant/deposit", {

            method: "POST",

            credentials: "same-origin",

            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },

            body: JSON.stringify(transactionData)

        });

        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Unable to record customer deposit."
            );

        }

        message.textContent = result.message;

        message.style.color = "#15803d";

        form.reset();

        await loadFinancialSummary();

        await loadTransactionHistory();

    } catch (error) {

        console.error("Record Deposit Error:", error);

        message.textContent = error.message;

        message.style.color = "#c0392b";

    } finally {

        submitButton.disabled = false;

    }

}


// ============================================
// RECORD MONEY USED / BUSINESS EXPENSE
// ============================================

async function recordExpense(event) {

    event.preventDefault();

    const form = document.getElementById("expenseForm");

    const message = document.getElementById("expenseMessage");

    const submitButton =
        form.querySelector('button[type="submit"]');

    const expenseData = {

        amount:
            document.getElementById("expenseAmount").value.trim(),

        currency:
            document.getElementById("expenseCurrency").value,

        recipient_name:
            document.getElementById("expenseRecipient").value.trim(),

        payment_method:
            document.getElementById("expensePayment").value,

        reference_number:
            document.getElementById("expenseReference").value.trim(),

        purpose:
            document.getElementById("expensePurpose").value.trim()

    };

    try {

        submitButton.disabled = true;

        message.textContent = "Recording business expense...";

        message.style.color = "#687386";

        const response = await fetch("/api/accountant/expense", {

            method: "POST",

            credentials: "same-origin",

            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },

            body: JSON.stringify(expenseData)

        });

        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Unable to record business expense."
            );

        }

        message.textContent =
            result.message +
            " Remaining balance: " +
            (expenseData.currency === "USD" ? "$" : "L$") +
            Number(result.expense.remaining_balance).toLocaleString(
                "en-US",
                {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                }
            );

        message.style.color = "#15803d";

        form.reset();

        await loadFinancialSummary();

        await loadTransactionHistory();

    } catch (error) {

        console.error("Record Money Used Error:", error);

        message.textContent = error.message;

        message.style.color = "#c0392b";

    } finally {

        submitButton.disabled = false;

    }

}


// ============================================
// ACCOUNTANT LOGOUT
// ============================================

async function logout() {

    const logoutButtons = document.querySelectorAll(
        ".logout-button, #logoutButton"
    );

    logoutButtons.forEach(button => {
        button.disabled = true;
    });

    try {

        const response = await fetch("/api/auth/logout", {

            method: "POST",

            credentials: "same-origin",

            headers: {
                "Accept": "application/json"
            }

        });

        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Logout failed."
            );

        }

        window.location.replace("/");

    } catch (error) {

        console.error("Logout Error:", error);

        alert(error.message || "Unable to log out.");

        logoutButtons.forEach(button => {
            button.disabled = false;
        });

    }

}


// ============================================
// CONNECT FORMS AND BUTTONS
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    const incomeForm =
        document.getElementById("incomeForm");

    const depositForm =
        document.getElementById("depositForm");

    const expenseForm =
        document.getElementById("expenseForm");


    if (incomeForm) {
        incomeForm.addEventListener("submit", recordIncome);
    }

    if (depositForm) {
        depositForm.addEventListener("submit", recordDeposit);
    }

    if (expenseForm) {
        expenseForm.addEventListener("submit", recordExpense);
    }


    const logoutButtons = document.querySelectorAll(
        ".logout-button, #logoutButton"
    );

    logoutButtons.forEach(button => {

        button.addEventListener("click", function (event) {

            event.preventDefault();

            logout();

        });

    });

});


// ============================================
// START ACCOUNTANT DASHBOARD
// ============================================

loadDashboard();