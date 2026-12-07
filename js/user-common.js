const AUTH_KEY = "adib_rent_auth";
const ROLE_KEY = "adib_rent_role";
const USER_KEY = "adib_rent_user";

function requireUserSession() {
  if (sessionStorage.getItem(AUTH_KEY) !== "1") {
    window.location.href = "index.html";
    return null;
  }

  if (sessionStorage.getItem(ROLE_KEY) === "admin") {
    window.location.href = "dashboard.html";
    return null;
  }

  return sessionStorage.getItem(USER_KEY) || "User";
}

function setupUserChrome(currentUser) {
  const badge = document.getElementById("userBadge");
  if (badge) badge.textContent = currentUser;

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      sessionStorage.removeItem(AUTH_KEY);
      sessionStorage.removeItem(ROLE_KEY);
      sessionStorage.removeItem(USER_KEY);
      window.location.href = "index.html";
    });
  }
}
