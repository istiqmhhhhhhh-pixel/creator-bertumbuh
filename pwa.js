(function () {
  const manifest = document.createElement("link");
  manifest.rel = "manifest";
  manifest.href = location.pathname.includes("/fitur/") ? "../manifest.webmanifest" : "manifest.webmanifest";
  document.head.appendChild(manifest);

  const iconPath = location.pathname.includes("/fitur/") ? "../asset/icon-180.png" : "asset/icon-180.png";
  const appleIcon = document.createElement("link");
  appleIcon.rel = "apple-touch-icon";
  appleIcon.href = iconPath;
  document.head.appendChild(appleIcon);

  const favicon = document.createElement("link");
  favicon.rel = "icon";
  favicon.type = "image/png";
  favicon.href = location.pathname.includes("/fitur/") ? "../asset/icon-192.png" : "asset/icon-192.png";
  document.head.appendChild(favicon);

  const appleMeta = document.createElement("meta");
  appleMeta.name = "apple-mobile-web-app-capable";
  appleMeta.content = "yes";
  document.head.appendChild(appleMeta);

  const statusBar = document.createElement("meta");
  statusBar.name = "apple-mobile-web-app-status-bar-style";
  statusBar.setAttribute("content", "default");
  document.head.appendChild(statusBar);

  const appTitle = document.createElement("meta");
  appTitle.name = "apple-mobile-web-app-title";
  appTitle.content = "Creator Bertumbuh";
  document.head.appendChild(appTitle);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(location.pathname.includes("/fitur/") ? "../sw.js" : "./sw.js").catch(error => console.error("Service worker gagal didaftarkan.", error));
    });
  }

  const refreshNotificationButton = () => {
    if (!("Notification" in window)) return;
    document.querySelectorAll("[data-enable-notifications]").forEach(button => {
      if (Notification.permission === "granted") {
        button.textContent = "Aktif";
        button.disabled = true;
      } else if (Notification.permission === "denied") {
        button.textContent = "Izin ditolak";
      }
    });
  };
  refreshNotificationButton();
  new MutationObserver(refreshNotificationButton).observe(document.body, { childList: true, subtree: true });

  document.addEventListener("click", async event => {
    const button = event.target.closest("[data-enable-notifications]");
    if (!button || !("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification("Creator Bertumbuh", {
        body: "Pengingat Creator sudah aktif.",
        icon: iconPath,
        badge: iconPath,
        tag: "creator-notifications-enabled"
      });
      button.textContent = "Aktif";
      button.disabled = true;
    } else {
      button.textContent = permission === "denied" ? "Izin ditolak" : "Coba lagi";
    }
  });
})();
