(() => {
  const apply = (theme) => {
    if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
    else delete document.documentElement.dataset.theme;
  };
  chrome.storage.local.get({ theme: "auto" }).then(({ theme }) => apply(theme));
  chrome.storage.onChanged.addListener((c, area) => {
    if (area === "local" && c.theme) apply(c.theme.newValue);
  });
})();
