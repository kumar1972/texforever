/**
 * TEXFOREVER - Universal Printer Utility
 * Windows (Electron) / Android APK (Capacitor) / Browser
 */

// பிரிண்ட் CSS
const TEX_PRINT_CSS = `
@import url("https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap");
*{box-sizing:border-box; margin:0; padding:0; font-family:"Poppins",sans-serif;}
body{background:#ffffff !important; color:#1E2B23 !important; padding:10px;}
.main-card{width:100% !important; border:none !important; box-shadow:none !important; padding:0 !important; margin:0 !important;}
.hide-on-print, .no-print, .top-nav, .header-bar .print-btn, .header-bar .close-btn, .top-form-row-single{display:none !important;}
#warpDesignTitle, #weftDesignTitle{display:block !important; font-size:12px !important; font-weight:700 !important; color:#000000 !important; margin-bottom:4px !important;}
.company-header{text-align:center; border-bottom:2px solid #4A7C59; padding-bottom:5px; margin-bottom:7px;}
.company-header h1{font-size:16px; color:#DAA520; font-weight:700; text-transform:uppercase;}
.company-header p{font-size:9px; color:#DAA520; white-space:pre-line;}
.design-info-box, .weft-info-box{background:#FFF8E1 !important; border:2px solid #4A7C59; border-radius:6px; padding:9px 10px; display:grid; grid-template-columns:repeat(4,1fr); gap:6px; font-size:12px; font-weight:700; color:#1F2937 !important; margin-bottom:6px;}
.section-title{font-size:10px; color:#ffffff !important; background:#4A7C59 !important; padding:5px 8px; border-radius:6px; display:inline-block; margin:6px 0 4px; font-weight:700;}
table{width:100% !important; border-collapse:collapse !important; font-size:11px !important; text-align:center !important;}
th, td{padding:6px 4px !important; color:#1E2B23 !important; border:none !important;}
th{background:#EAF0EA !important; color:#2F4F38 !important; font-weight:700; font-size:10px; border-top:2px solid #4A7C59 !important; border-bottom:2px solid #4A7C59 !important;}
.col-set{border-left:1px dashed #CBD5CB !important;}
.summary-box{background:#F4F7F4 !important; border:1px dashed #CBD5CB; border-radius:6px; padding:6px 8px; text-align:center; font-size:10px; font-weight:600; color:#2F4F38 !important; margin:6px 0;}
.page-break{page-break-after:always; break-after:page;}
`;

function getPageStyles() {
  let css = '';
  document.querySelectorAll('style').forEach(function (s) {
    css += s.textContent + '\n';
  });
  return css;
}

function buildPrintHtml(jobName, content) {

  const printFix = `
    html,body{
      background:#ffffff !important;
      height:auto !important;
      min-height:0 !important;
    }
    body *{
      visibility:visible !important;
    }
    #previewModal,
    .overlay-modal,
    .modal-content,
    .modal-body{
      position:static !important;
      display:block !important;
      inset:auto !important;
      width:100% !important;
      height:auto !important;
      max-width:none !important;
      background:#ffffff !important;
      overflow:visible !important;
      flex:none !important;
      padding:0 !important;
      margin:0 !important;
    }
    .modal-header,
    .no-print{
      display:none !important;
    }
    .page-break{
    display:block !important;
    height:0 !important;
    margin:0 !important;
    padding:0 !important;
    border:0 !important;
    page-break-before:auto !important;
    break-before:auto !important;
}
  `;

  return '<!DOCTYPE html><html><head><meta charset="UTF-8">' +
         '<title>' + jobName + '</title>' +
         '<style>' + TEX_PRINT_CSS + '</style>' +
         '<style>' + getPageStyles() + '</style>' +
         '<style>' + printFix + '</style>' +
         '</head><body>' +
         '<div id="previewModal" class="overlay-modal show">' +
         '<div class="modal-content"><div class="modal-body">' +
         content +
         '</div></div></div>' +
         '</body></html>';
}
// Print/PDF filename: current HTML page filename-ஐ முதலில் பயன்படுத்தும்.
function getPrintJobName(customContent, fallbackArea) {

  // DESIGN SHEET PRINT: use the currently selected design number first.
  // Do not use the company name (TEXFOREVER) or generic page title here.
  const designSelect = document.getElementById('designNumber');
  const designInput = document.getElementById('designSearchInput');
  const designHeader = document.getElementById('hdrDesign');
  const weftDesignHeader = document.getElementById('weftHdrDesign');

  // Only apply this override on the Design Sheet Print page.
  if (designSelect || designInput || designHeader || weftDesignHeader) {
    let selectedDesign =
      (designSelect && designSelect.value ? designSelect.value : '') ||
      (designInput && designInput.value ? designInput.value : '') ||
      (designHeader && designHeader.textContent ? designHeader.textContent : '') ||
      (weftDesignHeader && weftDesignHeader.textContent ? weftDesignHeader.textContent : '') ||
      (localStorage.getItem('selected_design_number') || '');

    selectedDesign = String(selectedDesign).trim().replace(/^#\s*/, '');

    if (selectedDesign && selectedDesign !== '-') {
      return selectedDesign
        .replace(/[\\\/:*?"<>|]+/g, '-')
        .replace(/\s+/g, '_');
    }
  }

  // Dashboard-ல் இருந்து page open ஆனாலும், current page filename மாறாது.
  const file = (window.location.pathname.split('/').pop() || '')
    .replace(/\.html?$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();

  if (file && !/^index$/i.test(file)) {
    return file.replace(/\b\w/g, ch => ch.toUpperCase());
  }

  // index.html போன்ற generic filename இருந்தால் page title பயன்படுத்தும்.
  const pageTitle = (document.title || '').trim();
  if (pageTitle && !/^dashboard(?:\s|$)/i.test(pageTitle)) {
    return pageTitle;
  }

  // கடைசி fallback: print content heading.
  const selectors = [
    '.preview-title',
    '.card-header',
    '.page-title',
    '.header-title',
    'h1',
    'h2'
  ];

  function readHeading(root) {
    if (!root) return '';

    for (const selector of selectors) {
      const nodes = root.querySelectorAll(selector);

      for (const node of nodes) {
        if (node.closest('.company-header')) continue;
        if (node.closest('.no-print, .hide-on-print')) continue;

        const value = (node.innerText || node.textContent || '')
          .replace(/\s+/g, ' ')
          .trim();

        if (value) return value;
      }
    }
    return '';
  }

  if (typeof customContent === 'string' && customContent.trim()) {
    const parsed = new DOMParser().parseFromString(customContent, 'text/html');
    const heading = readHeading(parsed);
    if (heading) return heading;
  }

  const heading = readHeading(fallbackArea || document);
  return heading || pageTitle || 'TEXFOREVER Print';
}

window.PRINT_DEBUG = true; // print work aanadhum false aakkunga

window.appPrint = async function (customContent, explicitJobName) {

  if (window.PRINT_DEBUG) alert('DEBUG B: appPrint start aachu');

  const area = document.querySelector(
    '.main-card, .invoice-container, .print-area, #printable-section'
  ) || document.body;

  const content = customContent || area.innerHTML;

  // Prefer the explicit filename supplied by Design Sheet Print.
  // printPreview() already passes the selected design number as argument 2.
  // The previous version ignored that argument and Chrome used TEXFOREVER.
  const explicitName = String(explicitJobName || '').trim();
  const jobName = explicitName
    ? explicitName
        .replace(/^#\s*/, '')
        .replace(/[\\/:*?"<>|]+/g, '-')
        .replace(/\s+/g, '_')
    : getPrintJobName(customContent, area);

  // Keep the parent page title and the isolated print document title identical.
  // Chrome/Android PDF save dialogs use the print document title as the suggested filename.
  document.title = jobName;

  const html = buildPrintHtml(jobName, content);

  // 1. Windows desktop (Electron)
  if (window.desktopPrint) {

    try {
      await window.desktopPrint.printHtml(
        html,
        { silent: false }
      );

    } catch (e) {
      alert('Print error: ' + e.message);
    }

    return;
  }
    // 2. Android APK (Capacitor)
  // Capacitor bridge iframe-la irundhu varra call-ai ignore pannum,
  // adhanaala top (main) window-oda Capacitor-a use pannuvom
  let cap = window.Capacitor;
  try {
    if (window.top && window.top !== window && window.top.Capacitor) {
      cap = window.top.Capacitor;
    }
  } catch (e) {}
  if (!cap) { try { cap = window.parent && window.parent.Capacitor; } catch (e) {} }

  const printPlugin = cap && (
    (cap.Plugins && cap.Plugins.PrintPlugin) ||
    (cap.registerPlugin && cap.registerPlugin('PrintPlugin'))
  );

  if (
    cap &&
    cap.isNativePlatform &&
    cap.isNativePlatform() &&
    printPlugin
  ) {

    try {

      if (window.PRINT_DEBUG) alert('DEBUG C: plugin call pogudhu');

      await printPlugin.printHtml({
        html: html,
        jobName: jobName
      });

      if (window.PRINT_DEBUG) alert('DEBUG D: native print call mudinjadhu (dialog varanum)');

    } catch (e) {

      alert('Print error: ' + (e.message || e));

    }

    return;
  }

  // APK-kulla irundhum native print path-ku varalana, karanam kaattum
  if (window.androidBridge || (cap && cap.getPlatform && cap.getPlatform() === 'android')) {
    alert('Print debug -> Capacitor: ' + !!cap +
          ', native: ' + !!(cap && cap.isNativePlatform && cap.isNativePlatform()) +
          ', PrintPlugin: ' + !!printPlugin +
          ', iframe: ' + (window !== window.top));
    return;
  }

  // 3. Browser (Chrome)
  const iframe = document.createElement('iframe');

  iframe.style.cssText =
    'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';

  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {

    iframe.contentWindow.focus();
    iframe.contentWindow.print();

    setTimeout(() => iframe.remove(), 1000);

  }, 500);
};


// Print பட்டன்களை தானாக இணைப்பது
document.addEventListener("DOMContentLoaded", () => {

  const bindPrintButtons = () => {

    const buttons = document.querySelectorAll(
      'button, a, input[type="button"], .print-btn, [id*="print"]'
    );

    buttons.forEach(btn => {

      if (btn.getAttribute('data-print-bound')) return;

      const text = (btn.innerText || btn.value || "").toLowerCase();

      const id = (btn.id || "").toLowerCase();

      const className = (
        typeof btn.className === 'string'
          ? btn.className
          : ""
      ).toLowerCase();

      if (
        text.includes('print') ||
        id.includes('print') ||
        className.includes('print')
      ) {

        btn.setAttribute('data-print-bound', 'true');

        btn.addEventListener('click', (e) => {

          if (window.PRINT_DEBUG) alert('DEBUG A: Print button click kidaichadhu');

          e.preventDefault();
          e.stopPropagation();

          if (window._isPrintingInProgress) return;

          window._isPrintingInProgress = true;

          setTimeout(() => {
            window._isPrintingInProgress = false;
          }, 2000);

        });
      }
    });
  };

  bindPrintButtons();

  const observer = new MutationObserver(() => bindPrintButtons());

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

});