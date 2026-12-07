const AUTH_KEY = "adib_rent_auth";
const ROLE_KEY = "adib_rent_role";
const USER_KEY = "adib_rent_user";

const ACCOUNTS = [
  { username: "admin", password: "admin123", role: "admin", name: "Admin" },
  { username: "user", password: "user123", role: "user", name: "User" },
];

const form = document.getElementById("loginForm");
const errorEl = document.getElementById("loginError");

function redirectByRole(role) {
  window.location.href = role === "admin" ? "dashboard.html" : "user.html";
}

const existingAuth = sessionStorage.getItem(AUTH_KEY);
const existingRole = sessionStorage.getItem(ROLE_KEY);
if (existingAuth === "1" && existingRole) {
  redirectByRole(existingRole);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const username = document.getElementById("username").value.trim().toLowerCase();
  const password = document.getElementById("password").value;

  const account = ACCOUNTS.find(
    (item) => item.username === username && item.password === password
  );

  if (!account) {
    errorEl.hidden = false;
    errorEl.textContent = "Username atau password salah.";
    return;
  }

  sessionStorage.setItem(AUTH_KEY, "1");
  sessionStorage.setItem(ROLE_KEY, account.role);
  sessionStorage.setItem(USER_KEY, account.name);
  redirectByRole(account.role);
});
