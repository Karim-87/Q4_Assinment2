document.addEventListener("DOMContentLoaded", function() {
    const loginForm = document.getElementById("login-form");
    const accountView = document.getElementById("account-view");
    const transferForm = document.getElementById("transfer-form");
    const createAccountForm = document.getElementById("create-account-form");
    const usersList = document.getElementById("users-list");
    const loginBtn = document.getElementById("login-btn");
    const logoutBtn = document.getElementById("logout-btn");
    const createAccountBtn = document.getElementById("create-account-btn");
    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    const newUsernameInput = document.getElementById("new-username");
    const newPasswordInput = document.getElementById("new-password");
    const loginError = document.getElementById("login-error");
    const createAccountMessage = document.getElementById("create-account-message");
    const welcomeUsername = document.getElementById("welcome-username");
    const balanceSpan = document.getElementById("balance");
    const toAccountInput = document.getElementById("to-account");
    const amountInput = document.getElementById("amount");
    const transferBtn = document.getElementById("transfer-btn");
    const transferMessage = document.getElementById("transfer-message");
    const usersUl = document.getElementById("users-ul");

    let token = null;

    async function fetchUsers() {
        const response = await fetch("/users");
        const users = await response.json();
        usersUl.innerHTML = "";
        users.forEach(user => {
            const li = document.createElement("li");
            li.classList.add("user-item");

            const usernameSpan = document.createElement("span");
            usernameSpan.textContent = user;
            usernameSpan.addEventListener("click", () => {
                usernameInput.value = user;
            });

            const removeBtn = document.createElement("button");
            removeBtn.textContent = "Remove";
            removeBtn.classList.add("remove-btn");
            removeBtn.addEventListener("click", async () => {
                const response = await fetch(`/users/${user}`, {
                    method: "DELETE",
                });
                if (response.ok) {
                    fetchUsers();
                } else {
                    console.error("Failed to delete user");
                }
            });

            li.appendChild(usernameSpan);
            li.appendChild(removeBtn);
            usersUl.appendChild(li);
        });
    }

    loginBtn.addEventListener("click", async () => {
        const username = usernameInput.value;
        const password = passwordInput.value;

        const response = await fetch("/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ username, password }),
        });

        if (response.ok) {
            const data = await response.json();
            token = data.access_token;
            loginForm.classList.add("hidden");
            createAccountForm.classList.add("hidden");
            usersList.classList.add("hidden");
            accountView.classList.remove("hidden");
            transferForm.classList.remove("hidden");
            loginError.textContent = "";
            welcomeUsername.textContent = username;
            await getBalance();
        } else {
            loginError.textContent = "Invalid username or password";
        }
    });

    logoutBtn.addEventListener("click", () => {
        token = null;
        loginForm.classList.remove("hidden");
        createAccountForm.classList.remove("hidden");
        usersList.classList.remove("hidden");
        accountView.classList.add("hidden");
        transferForm.classList.add("hidden");
        usernameInput.value = "";
        passwordInput.value = "";
        fetchUsers();
    });

    createAccountBtn.addEventListener("click", async () => {
        const username = newUsernameInput.value;
        const password = newPasswordInput.value;

        const response = await fetch("/users", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ username, password }),
        });

        if (response.ok) {
            createAccountMessage.textContent = "Account created successfully!";
            createAccountMessage.style.color = "green";
            newUsernameInput.value = "";
            newPasswordInput.value = "";
            fetchUsers();
        } else {
            const error = await response.json();
            createAccountMessage.textContent = error.detail;
            createAccountMessage.style.color = "red";
        }
    });

    async function getBalance() {
        const response = await fetch("/accounts/me", {
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (response.ok) {
            const data = await response.json();
            balanceSpan.textContent = data.balance;
        } else {
            console.error("Failed to get balance");
        }
    }

    transferBtn.addEventListener("click", async () => {
        const to_account = toAccountInput.value;
        const amount = parseFloat(amountInput.value);

        if (!to_account || !amount || amount <= 0) {
            transferMessage.textContent = "Please enter a valid recipient and amount.";
            transferMessage.style.color = "red";
            return;
        }

        const response = await fetch("/transfer", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify({ to_account, amount }),
        });

        if (response.ok) {
            transferMessage.textContent = "Transfer successful!";
            transferMessage.style.color = "green";
            toAccountInput.value = "";
            amountInput.value = "";
            await getBalance();
        } else {
            const error = await response.json();
            transferMessage.textContent = error.detail;
            transferMessage.style.color = "red";
        }
    });

    fetchUsers();
});
