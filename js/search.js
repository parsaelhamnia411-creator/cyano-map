// Location search over the app's own lake dataset. It reuses the existing
// markers (flyTo + openPopup) so there is a single source of truth per lake —
// no parallel index to keep in sync. To support arbitrary places later, swap
// the matching step for a geocoder call; `choose()` stays the same.

const MAX_RESULTS = 6;
const FLY_ZOOM = 11;

export function setupSearch(map, entries) {
  const input = document.getElementById("search-input");
  const list = document.getElementById("search-results");
  let matches = [];
  let activeIndex = -1;

  const close = () => {
    list.hidden = true;
    list.innerHTML = "";
    matches = [];
    activeIndex = -1;
    input.setAttribute("aria-expanded", "false");
  };

  const choose = (entry) => {
    input.value = entry.lake.name;
    close();
    map.flyTo([entry.lake.lat, entry.lake.lng], FLY_ZOOM, { duration: 0.8 });
    entry.marker.openPopup();
  };

  const setActive = (i) => {
    activeIndex = i;
    [...list.children].forEach((li, idx) =>
      li.classList.toggle("is-active", idx === activeIndex),
    );
  };

  const render = () => {
    list.innerHTML = "";
    if (matches.length === 0) {
      close();
      return;
    }
    matches.forEach((entry, idx) => {
      const li = document.createElement("li");
      li.className = "search-result";
      li.setAttribute("role", "option");
      li.textContent = `${entry.lake.name} · ${entry.lake.province}`;
      li.addEventListener("mousedown", (e) => {
        e.preventDefault(); // keep focus; fire before input blur
        choose(entry);
      });
      list.appendChild(li);
    });
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    setActive(-1);
  };

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    if (!q) return close();
    matches = entries
      .filter(
        ({ lake }) =>
          lake.name.toLowerCase().includes(q) ||
          lake.province.toLowerCase().includes(q),
      )
      .slice(0, MAX_RESULTS);
    render();
  });

  input.addEventListener("keydown", (e) => {
    if (list.hidden) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((activeIndex + 1) % matches.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((activeIndex - 1 + matches.length) % matches.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const pick = activeIndex >= 0 ? matches[activeIndex] : matches[0];
      if (pick) choose(pick);
    } else if (e.key === "Escape") {
      close();
    }
  });

  // Close when clicking outside the search widget.
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search")) close();
  });
}
