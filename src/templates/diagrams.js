(function () {
  if (typeof mermaid === 'undefined') { return; }
  var style = getComputedStyle(document.documentElement);
  mermaid.initialize({
    startOnLoad: true,
    securityLevel: 'loose',
    theme: 'base',
    themeVariables: {
      fontFamily: getComputedStyle(document.body).fontFamily,
      fontSize: '13px',
      primaryColor: style.getPropertyValue('--bg2').trim(),
      primaryTextColor: style.getPropertyValue('--ink').trim(),
      primaryBorderColor: style.getPropertyValue('--accent2').trim(),
      lineColor: style.getPropertyValue('--muted').trim(),
      secondaryColor: '#ffffff',
      tertiaryColor: style.getPropertyValue('--bg2').trim()
    }
  });
})();
