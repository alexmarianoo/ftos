export const THEME_STORAGE_KEY = "ftos-theme";

export const THEME_INIT_SCRIPT = `(function(){try{var stored=localStorage.getItem("${THEME_STORAGE_KEY}");var dark=stored!=="light";var root=document.documentElement;root.classList.toggle("dark",dark);root.style.colorScheme=dark?"dark":"light";}catch(e){document.documentElement.classList.add("dark");}})();`;

export function isDarkTheme() {
  return document.documentElement.classList.contains("dark");
}

export function applyTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
  window.dispatchEvent(new Event("ftos-theme"));
}
