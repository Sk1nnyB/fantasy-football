const HTML2CANVAS_URL = "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js";

/** Load html2canvas from the CDN the first time it's needed. */
async function loadHtml2Canvas() {
  if (window.__html2canvas) return window.__html2canvas;
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = HTML2CANVAS_URL;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
  window.__html2canvas = window.html2canvas;
  return window.__html2canvas;
}

/** Save an element as a PNG download. */
export async function exportElementAsImage(element, filename = "my-team.png") {
  const html2canvas = await loadHtml2Canvas();
  const canvas = await html2canvas(element, {
    backgroundColor: "#1a1a2e",
    scale: 2,
    useCORS: true,
  });
  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
