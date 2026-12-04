
export default function ThemeScript() {
  const themeScript = `
    (function () {
      var root = document.documentElement;

      try {
        var savedTheme = localStorage.getItem("core_theme");
        var theme = savedTheme === "light" ? "light" : "dark";

        root.classList.remove("dark", "light");
        root.classList.add(theme);
      } catch (error) {
        root.classList.remove("light");
        root.classList.add("dark");
      }
    })();
  `;

  return (
    <script
      dangerouslySetInnerHTML={{
        __html: themeScript,
      }}
    />
  );
}
