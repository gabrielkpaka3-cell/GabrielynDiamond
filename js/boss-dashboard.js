// ============================================
// GABRIELYN D.T. FINANCIAL SYSTEM
// BOSS DASHBOARD JAVASCRIPT
// ============================================


// ============================================
// LOAD AND VERIFY BOSS ACCOUNT
// ============================================

async function loadDashboard() {

    const message = document.getElementById("message");

    try {

        message.textContent = "Checking your account...";

        const response = await fetch("/api/auth/me", {
            method: "GET",
            credentials: "same-origin",
            headers: { "Accept": "application/json" }
        });

        const result = await response.json();

        if (!response.ok || !result.success || !result.user) {

            message.textContent = result.message || "Please log in again.";

            setTimeout(() => window.location.replace("/"), 2000);

            return;
        }

        if (result.user.role !== "BOSS") {

            message.textContent = "Access denied. Boss account required.";

            setTimeout(() => window.location.replace("/"), 2000);

            return;
        }

        document.getElementById("bossName").textContent =
            result.user.full_name;

        await loadFinancialSummary();

        await loadTransactionRecords();

        message.textContent =
            "Your Boss account is authenticated successfully.";

    } catch (error) {

        console.error("Dashboard Error:", error);

        message.textContent =
            "Unable to load dashboard information. Please check your server.";

    }

}


// ============================================
// LOAD FINANCIAL SUMMARY
// ============================================

async function loadFinancialSummary() {

    try {

        const response = await fetch("/api/dashboard/summary", {
            method: "GET",
            credentials: "same-origin",
            headers: { "Accept": "application/json" }
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to retrieve financial summary.");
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

        document.getElementById("pendingRequests").textContent =
            Number(result.summary.pending_requests).toLocaleString("en-US");

    } catch (error) {

        console.error("Financial Summary Error:", error);

        document.getElementById("usdBalance").textContent = "Unavailable";

        document.getElementById("lrdBalance").textContent = "Unavailable";

        document.getElementById("pendingRequests").textContent = "Unavailable";

    }

}


// ============================================
// LOAD TRANSACTION RECORDS
// ============================================

async function loadTransactionRecords() {

    const tableBody = document.getElementById("transactionTableBody");

    const totalRecords = document.getElementById("totalTransactions");

    const message = document.getElementById("transactionMessage");

    try {

        message.textContent = "Loading transaction records...";

        tableBody.innerHTML = `
            <tr>
                <td colspan="9">Loading transaction records...</td>
            </tr>
        `;

        const response = await fetch("/api/dashboard/transactions", {
            method: "GET",
            credentials: "same-origin",
            headers: { "Accept": "application/json" }
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load transaction records.");
        }

        const transactions = result.transactions || [];

        totalRecords.textContent =
            Number(result.total_records || transactions.length).toLocaleString("en-US");

        if (transactions.length === 0) {

            tableBody.innerHTML = `
                <tr>
                    <td colspan="9">No transaction records found.</td>
                </tr>
            `;

            message.textContent = "There are currently no transactions.";

            return;
        }

        tableBody.innerHTML = "";

        transactions.forEach(transaction => {

            const row = document.createElement("tr");

            const transactionDate = transaction.transaction_date
                ? new Date(transaction.transaction_date).toLocaleString(
                    "en-US",
                    { dateStyle: "medium", timeStyle: "short" }
                )
                : "Not available";

            const amount = Number(transaction.amount).toLocaleString(
                "en-US",
                { minimumFractionDigits: 2, maximumFractionDigits: 2 }
            );

            const currencySymbol =
                transaction.currency === "USD" ? "$" : "L$";

            const typeClass =
                transaction.transaction_type === "INCOME"
                    ? "income"
                    : "deposit";

            const values = [
                transaction.transaction_id,
                transactionDate,
                transaction.transaction_type,
                transaction.customer_name || "N/A",
                currencySymbol + amount + " " + transaction.currency,
                transaction.payment_method || "N/A",
                transaction.reference_number || "N/A",
                transaction.recorded_by_name || "Unknown"
            ];

            values.forEach((value, index) => {

                const cell = document.createElement("td");

                cell.textContent = value;

                if (index === 2) {
                    cell.className = typeClass;
                }

                row.appendChild(cell);

            });


            // ========================================
            // TRANSACTION ACTIONS
            // ========================================

            const actionCell = document.createElement("td");

            const isReversed =
                transaction.is_reversed === true ||
                Number(transaction.is_reversed) === 1;

            if (isReversed) {

                const status = document.createElement("span");

                status.textContent = "REVERSED";

                status.style.color = "#b42318";
                status.style.fontWeight = "bold";

                actionCell.appendChild(status);

            } else {

                const reverseButton = document.createElement("button");

                reverseButton.type = "button";
                reverseButton.className = "reverse-button";
                reverseButton.textContent = "Reverse";

                reverseButton.style.marginRight = "6px";
                reverseButton.style.marginBottom = "5px";

                reverseButton.addEventListener("click", function () {

                    reverseTransaction(
                        transaction.transaction_id,
                        reverseButton
                    );

                });

                actionCell.appendChild(reverseButton);

            }


            // DELETE BUTTON FOR ACTIVE AND REVERSED RECORDS

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.className = "reverse-button";
            deleteButton.textContent = "Delete";

            deleteButton.style.background = "#555";
            deleteButton.style.marginBottom = "5px";

            deleteButton.addEventListener("click", function () {

                deleteTransaction(
                    transaction.transaction_id,
                    deleteButton
                );

            });

            actionCell.appendChild(deleteButton);

            row.appendChild(actionCell);

            tableBody.appendChild(row);

        });

        message.textContent =
            "Transaction records successfully loaded from the database.";

    } catch (error) {

        console.error("Transaction Records Error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="9">Unable to load transaction records.</td>
            </tr>
        `;

        message.textContent = error.message;

    }

}


// ============================================
// REVERSE TRANSACTION
// ============================================

async function reverseTransaction(transactionId, button) {

    const message = document.getElementById("transactionMessage");

    const confirmed = window.confirm(
        "Are you sure you want to reverse transaction #" +
        transactionId +
        "?\n\nThe account balance will be adjusted, but the original record will remain in the system."
    );

    if (!confirmed) return;

    const reason = window.prompt(
        "Enter the reason for reversing transaction #" +
        transactionId +
        ":\n\nMinimum 5 characters."
    );

    if (reason === null) return;

    const cleanReason = reason.trim();

    if (cleanReason.length < 5 || cleanReason.length > 1000) {

        alert("The reason must contain between 5 and 1000 characters.");

        return;
    }

    try {

        button.disabled = true;
        button.textContent = "Reversing...";

        message.textContent = "Processing transaction reversal...";

        const response = await fetch(
            "/api/dashboard/transactions/" +
            encodeURIComponent(transactionId) +
            "/reverse",
            {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({ reason: cleanReason })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to reverse this transaction.");
        }

        alert(result.message || "Transaction successfully reversed.");

        await loadTransactionRecords();

        await loadFinancialSummary();

    } catch (error) {

        console.error("Transaction Reversal Error:", error);

        message.textContent = error.message;

        alert(error.message);

        button.disabled = false;
        button.textContent = "Reverse";

    }

}


// ============================================
// PERMANENTLY DELETE TRANSACTION
// BOSS AUTHORIZATION REQUIRED
// ============================================

async function deleteTransaction(transactionId, button) {

    const message = document.getElementById("transactionMessage");

    const confirmed = window.confirm(
        "WARNING: PERMANENT TRANSACTION DELETION\n\n" +
        "Are you sure you want to permanently delete transaction #" +
        transactionId +
        "?\n\n" +
        "The transaction will disappear from transaction history.\n" +
        "Its balance impact will also be corrected.\n\n" +
        "This action cannot be undone."
    );

    if (!confirmed) return;

    const reason = window.prompt(
        "Enter the reason for permanently deleting transaction #" +
        transactionId +
        ":\n\nMinimum 5 characters."
    );

    if (reason === null) return;

    const cleanReason = reason.trim();

    if (cleanReason.length < 5 || cleanReason.length > 1000) {

        alert("The deletion reason must contain between 5 and 1000 characters.");

        return;
    }

    try {

        button.disabled = true;
        button.textContent = "Deleting...";

        message.textContent = "Permanently deleting transaction...";

        const response = await fetch(
            "/api/dashboard/transactions/" +
            encodeURIComponent(transactionId),
            {
                method: "DELETE",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({
                    reason: cleanReason
                })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Unable to delete this transaction."
            );

        }

        message.textContent =
            result.message || "Transaction permanently deleted.";

        alert(
            result.message || "Transaction permanently deleted."
        );

        await loadTransactionRecords();

        await loadFinancialSummary();

    } catch (error) {

        console.error("Transaction Deletion Error:", error);

        message.textContent = error.message;

        alert(error.message);

        button.disabled = false;
        button.textContent = "Delete";

    }

}


// ============================================
// REFRESH TRANSACTION RECORDS
// ============================================

document.addEventListener("DOMContentLoaded", function () {

    const refreshButton = document.getElementById("refreshTransactions");

    if (refreshButton) {

        refreshButton.addEventListener("click", async function () {

            const button = this;

            try {

                button.disabled = true;
                button.textContent = "Refreshing...";

                await loadTransactionRecords();

                await loadFinancialSummary();

            } finally {

                button.disabled = false;
                button.textContent = "Refresh Records";

            }

        });

    }


    // LOGOUT BUTTON

    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", logout);
    }

});


// ============================================
// BOSS LOGOUT
// ============================================

let logoutInProgress = false;

async function logout() {

    if (logoutInProgress) return;

    logoutInProgress = true;

    const button = document.getElementById("logoutButton");

    if (button) {
        button.disabled = true;
        button.textContent = "Logging out...";
    }

    try {

        const response = await fetch("/api/auth/logout", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Accept": "application/json" }
        });

        let result = {};

        try {
            result = await response.json();
        } catch (error) {
            result = {};
        }

        if (!response.ok || result.success === false) {
            throw new Error(result.message || "Logout failed. Please try again.");
        }

        window.location.replace("/");

    } catch (error) {

        console.error("Logout Error:", error);

        alert(error.message || "Unable to connect to the server.");

        logoutInProgress = false;

        if (button) {
            button.disabled = false;
            button.textContent = "Logout";
        }

    }

}


// ============================================
// START BOSS DASHBOARD
// ============================================

loadDashboard();