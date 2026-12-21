// ================= TOOL DETAIL TABS =================
function initToolDetailTabs(){

  const tabs =
    document.querySelectorAll("[data-tool-tab]");

  const panels =
    document.querySelectorAll("[data-tool-panel]");

  if(!tabs.length || !panels.length){
    return;
  }

  tabs.forEach((tab) => {

    tab.addEventListener("click", () => {

      const target =
        tab.dataset.toolTab;

      tabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle("is-active", active);
        item.setAttribute(
          "aria-selected",
          String(active)
        );
      });

      panels.forEach((panel) => {
        const active =
          panel.dataset.toolPanel === target;

        panel.classList.toggle("is-active", active);
        panel.hidden = !active;
      });

      if(
        target === "scenarios" &&
        window.cashflowProjectionChart
      ){
        requestAnimationFrame(() => {
          window.cashflowProjectionChart?.resize();
        });
      }

    });

  });
}

initToolDetailTabs();
