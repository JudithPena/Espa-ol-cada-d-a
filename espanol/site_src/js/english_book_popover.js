(() => {
  const popover = document.getElementById("word-popover");
  const term = popover.querySelector(".book-popover-term");
  const definition = popover.querySelector(".book-popover-body");
  const number = popover.querySelector(".book-popover-num");
  const dismiss = popover.querySelector(".book-popover-close");
  const tabs = document.querySelector(".tabs");
  let trigger = null;

  function close(returnFocus = false) {
    if (!trigger) return;
    trigger.setAttribute("aria-expanded", "false");
    popover.hidden = true;
    if (returnFocus) trigger.focus({preventScroll: true});
    trigger = null;
  }

  function place() {
    if (!trigger) return;
    const margin = 12;
    const gap = 10;
    const bottom = tabs.getBoundingClientRect().top - margin;
    const anchor = Array.from(trigger.getClientRects()).find(rect => rect.bottom >= margin && rect.top <= bottom);
    if (!anchor) return close();

    const aboveSpace = anchor.top - gap - margin;
    const belowSpace = bottom - anchor.bottom - gap;
    definition.style.maxHeight = "";
    const popHeight = popover.offsetHeight;
    const above = aboveSpace >= popHeight || aboveSpace >= belowSpace;
    const chrome = popHeight - definition.offsetHeight;
    definition.style.maxHeight = `${Math.max(22, (above ? aboveSpace : belowSpace) - chrome)}px`;
    const {offsetWidth: width, offsetHeight: height} = popover;
    const center = anchor.left + anchor.width / 2;
    const left = Math.max(margin, Math.min(innerWidth - width - margin, center - width / 2));
    const top = above ? anchor.top - gap - height : anchor.bottom + gap;
    popover.style.left = `${left}px`;
    popover.style.top = `${Math.max(margin, top)}px`;
    popover.style.setProperty("--arrow-x", `${Math.max(18, Math.min(width - 18, center - left))}px`);
    popover.dataset.placement = above ? "top" : "bottom";
  }

  document.addEventListener("click", event => {
    const openedFrom = event.target.closest("[data-reader-lookup]");
    if (!openedFrom) {
      if (!popover.contains(event.target)) close();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const note = openedFrom.closest("[data-reader-note]") ?? document.getElementById(openedFrom.hash?.slice(1));
    if (!note) return;
    event.preventDefault();
    if (trigger === openedFrom) return close(true);

    close();
    trigger = openedFrom;
    trigger.setAttribute("aria-expanded", "true");
    term.textContent = note.querySelector("[data-note-term]").textContent;
    definition.textContent = note.querySelector("[data-note-definition]").textContent;
    number.textContent = note.querySelector(".note-back")?.textContent ?? "";
    number.hidden = !number.textContent;
    popover.hidden = false;
    place();
    if (trigger) dismiss.focus({preventScroll: true});
  });

  dismiss.addEventListener("click", () => close(true));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && trigger) close(true);
    if (event.key === " " && event.target.matches(".book-term[data-reader-lookup]")) {
      event.preventDefault();
      event.target.click();
    }
  });
  window.addEventListener("scroll", place, {passive: true});
  window.addEventListener("resize", place);
})();
