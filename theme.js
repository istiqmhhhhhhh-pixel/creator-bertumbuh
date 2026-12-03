(function () {
  const storageKey = "creator-bertumbuh-theme";
  const root = document.documentElement;
  const storedTheme = localStorage.getItem(storageKey);
  let currentTheme = storedTheme === "dark" ? "dark" : "light";
  let themeCard;
  let themeButtons = [];

  function applyTheme(theme) {
    currentTheme = theme;
    root.dataset.theme = theme;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = theme === "dark" ? "#101820" : "#eaf5fb";
  }

  function updateToggle() {
    themeButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.themeOption === currentTheme));
    });
  }

  applyTheme(currentTheme);

  document.addEventListener("DOMContentLoaded", function () {
    themeCard = document.createElement("div");
    themeCard.className = "theme-setting-card";
    themeCard.innerHTML = `
      <span class="theme-setting-title">Mode tampilan</span>
      <div class="theme-toggle" role="group" aria-label="Pilih mode tampilan">
        <button class="theme-option" type="button" data-theme-option="light" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg>
          <span>Terang</span>
        </button>
        <button class="theme-option" type="button" data-theme-option="dark" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"></path></svg>
          <span>Gelap</span>
        </button>
      </div>`;
    themeButtons = Array.from(themeCard.querySelectorAll(".theme-option"));
    themeButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        const nextTheme = button.dataset.themeOption;
        if (nextTheme !== "light" && nextTheme !== "dark") return;
        localStorage.setItem(storageKey, nextTheme);
        applyTheme(nextTheme);
        updateToggle();
      });
    });
    updateToggle();

    const placeToggle = function () {
      const workspaceCard = Array.from(document.querySelectorAll(".account-page .account-menu-card"))
        .find(card => card.querySelector(".account-section-heading h2")?.textContent.trim() === "Workspace");
      if (workspaceCard) {
        if (workspaceCard.nextElementSibling !== themeCard) {
          workspaceCard.insertAdjacentElement("afterend", themeCard);
        }
      } else {
        themeCard.remove();
      }
    };

    placeToggle();
    new MutationObserver(placeToggle).observe(document.body, { childList: true, subtree: true });
  });

  window.addEventListener("storage", function (event) {
    if (event.key === storageKey && (event.newValue === "light" || event.newValue === "dark")) {
      applyTheme(event.newValue);
      if (themeCard) updateToggle();
    }
  });
})();
