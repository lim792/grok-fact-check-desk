(function () {
  "use strict";

  var VERDICTS = {
    True: { mark: "✓", className: "badge-true" },
    False: { mark: "✕", className: "badge-false" },
    Misleading: { mark: "!", className: "badge-misleading" },
    Unproven: { mark: "?", className: "badge-unproven" },
  };

  var TOPICS = {
    Science: "topic-science",
    Health: "topic-health",
    Tech: "topic-tech",
    World: "topic-world",
    Economy: "topic-economy",
    Other: "topic-other",
  };

  var state = {
    items: [],
    usingDemo: false,
    verdict: "all",
    topic: "all",
    query: "",
    loaded: false,
  };

  var els = {
    header: document.getElementById("site-header"),
    lastChecked: document.getElementById("last-checked"),
    footerLastChecked: document.getElementById("footer-last-checked"),
    statusDot: document.getElementById("status-dot"),
    itemCount: document.getElementById("item-count"),
    banner: document.getElementById("example-banner"),
    search: document.getElementById("search"),
    searchClear: document.getElementById("search-clear"),
    list: document.getElementById("card-list"),
    empty: document.getElementById("empty-state"),
    error: document.getElementById("error-state"),
    loading: document.getElementById("loading-state"),
    meta: document.getElementById("results-meta"),
    reset: document.getElementById("reset-filters"),
    emptyReset: document.getElementById("empty-reset"),
    retry: document.getElementById("retry-load"),
    projectsToggle: document.getElementById("projects-toggle"),
    projectsMenu: document.getElementById("projects-menu"),
    filtersToggle: document.getElementById("filters-toggle"),
    topicPanel: document.getElementById("topic-panel"),
    sheetClose: document.getElementById("sheet-close"),
    counts: {
      True: document.getElementById("count-true"),
      False: document.getElementById("count-false"),
      Misleading: document.getElementById("count-misleading"),
      Unproven: document.getElementById("count-unproven"),
    },
  };

  function isHttpUrl(value) {
    try {
      var url = new URL(value, window.location.href);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch (err) {
      return false;
    }
  }

  function domainOf(value) {
    try {
      return new URL(value).hostname.replace(/^www\./, "");
    } catch (err) {
      return "";
    }
  }

  function formatDate(isoDate) {
    var parts = String(isoDate || "").split("-");
    if (parts.length !== 3) {
      return isoDate || "Unknown date";
    }
    var date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    if (Number.isNaN(date.getTime())) {
      return isoDate;
    }
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  }

  function formatLastChecked(value) {
    if (!value) {
      return "not yet";
    }
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }
    return (
      new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      }).format(date) + " IST"
    );
  }

  function compareItems(a, b) {
    if (a.date !== b.date) {
      return a.date < b.date ? 1 : -1;
    }
    return String(b.id).localeCompare(String(a.id), "en", { numeric: true });
  }

  function matchesQuery(item, query) {
    if (!query) {
      return true;
    }
    var haystack = [item.claim, item.explanation, item.topic, item.verdict, item.date]
      .join(" ")
      .toLowerCase();
    return haystack.indexOf(query) !== -1;
  }

  function visibleItems() {
    return state.items.filter(function (item) {
      if (state.verdict !== "all" && item.verdict !== state.verdict) {
        return false;
      }
      if (state.topic !== "all" && item.topic !== state.topic) {
        return false;
      }
      return matchesQuery(item, state.query);
    });
  }

  function filtersActive() {
    return state.verdict !== "all" || state.topic !== "all" || Boolean(state.query);
  }

  function setVerdict(value) {
    state.verdict = value;
    document.querySelectorAll('[data-filter="verdict"]').forEach(function (button) {
      button.setAttribute("aria-checked", button.getAttribute("data-value") === value ? "true" : "false");
    });
    document.querySelectorAll("[data-stat-verdict]").forEach(function (button) {
      button.classList.toggle("is-active", button.getAttribute("data-stat-verdict") === value);
    });
  }

  function setTopic(value) {
    state.topic = value;
    document.querySelectorAll('[data-filter="topic"]').forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-value") === value ? "true" : "false");
    });
  }

  function updateCounts() {
    var counts = { True: 0, False: 0, Misleading: 0, Unproven: 0 };
    state.items.forEach(function (item) {
      if (counts[item.verdict] !== undefined) {
        counts[item.verdict] += 1;
      }
    });
    Object.keys(counts).forEach(function (key) {
      els.counts[key].textContent = String(counts[key]);
    });
    var total = state.items.length;
    els.itemCount.textContent = total === 1 ? "1 check" : total + " checks";
  }

  function sourceList(item) {
    var details = document.createElement("details");
    var summary = document.createElement("summary");
    var sources = Array.isArray(item.sources) ? item.sources : [];
    var label = document.createElement("span");
    label.textContent = "Sources (" + sources.length + ")";
    var chevron = document.createElement("span");
    chevron.className = "chevron";
    chevron.setAttribute("aria-hidden", "true");
    chevron.innerHTML =
      '<svg viewBox="0 0 16 16" width="14" height="14" fill="none"><path d="M4 6.2 8 10l4-3.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    summary.appendChild(label);
    summary.appendChild(chevron);
    details.appendChild(summary);

    var list = document.createElement("ul");
    list.className = "sources";
    sources.forEach(function (source) {
      var li = document.createElement("li");
      if (source && isHttpUrl(source.url)) {
        var link = document.createElement("a");
        link.href = source.url;
        link.rel = "noopener noreferrer";
        link.target = "_blank";
        link.textContent = source.title || source.url;
        li.appendChild(link);
        var domain = domainOf(source.url);
        if (domain) {
          var host = document.createElement("span");
          host.className = "source-domain";
          host.textContent = domain;
          li.appendChild(host);
        }
      } else {
        li.textContent = (source && source.title) || "Source unavailable";
      }
      list.appendChild(li);
    });
    details.appendChild(list);
    return details;
  }

  function renderCard(item, index) {
    var li = document.createElement("li");
    li.className = "check-card";
    if (index < 12) {
      li.style.animationDelay = index * 30 + "ms";
    }

    var meta = document.createElement("div");
    meta.className = "card-meta";

    var verdictInfo = VERDICTS[item.verdict] || { mark: "?", className: "badge-unproven" };
    var badge = document.createElement("span");
    badge.className = "badge " + verdictInfo.className;
    var mark = document.createElement("span");
    mark.className = "badge-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = verdictInfo.mark;
    badge.appendChild(mark);
    badge.appendChild(document.createTextNode(item.verdict || "Unknown"));
    meta.appendChild(badge);

    var topicName = item.topic || "Other";
    var topic = document.createElement("span");
    topic.className = "badge " + (TOPICS[topicName] || "topic-other");
    topic.textContent = topicName;
    meta.appendChild(topic);

    var date = document.createElement("time");
    date.className = "card-date";
    date.dateTime = item.date || "";
    date.textContent = formatDate(item.date);
    meta.appendChild(date);

    var heading = document.createElement("h2");
    heading.textContent = item.claim || "Untitled claim";

    var explanation = document.createElement("p");
    explanation.className = "explanation";
    explanation.textContent = item.explanation || "";

    var footer = document.createElement("div");
    footer.className = "card-footer";
    if (isHttpUrl(item.claim_source_url)) {
      var origin = document.createElement("a");
      origin.className = "origin-link";
      origin.href = item.claim_source_url;
      origin.rel = "noopener noreferrer";
      origin.target = "_blank";
      origin.textContent = "View the original post ↗";
      footer.appendChild(origin);
    }
    footer.appendChild(sourceList(item));

    li.appendChild(meta);
    li.appendChild(heading);
    li.appendChild(explanation);
    li.appendChild(footer);
    return li;
  }

  function render() {
    var items = visibleItems();
    els.list.replaceChildren();
    els.error.hidden = true;
    els.loading.hidden = true;
    els.searchClear.hidden = !els.search.value;
    els.reset.hidden = !filtersActive();

    if (!state.items.length) {
      els.empty.hidden = false;
      els.empty.querySelector("h2").textContent = "No checks have been published yet";
      els.empty.querySelector("p").textContent =
        "The first daily check runs tomorrow morning. When items are added, they will appear here, newest first.";
      els.emptyReset.hidden = true;
      els.meta.textContent = "";
      return;
    }

    els.empty.querySelector("h2").textContent = "No checks match these filters";
    els.empty.querySelector("p").textContent =
      "Clear the search box or choose All under verdict and topic to see every item on the desk.";
    els.emptyReset.hidden = false;

    if (!items.length) {
      els.empty.hidden = false;
      els.meta.textContent = "0 of " + state.items.length + " checks shown";
      return;
    }

    els.empty.hidden = true;
    els.meta.textContent =
      items.length +
      " of " +
      state.items.length +
      (state.items.length === 1 ? " check shown" : " checks shown") +
      (state.usingDemo ? " from the example set" : "") +
      ", newest first";

    items.forEach(function (item, index) {
      els.list.appendChild(renderCard(item, index));
    });
  }

  function resetFilters() {
    setVerdict("all");
    setTopic("all");
    state.query = "";
    els.search.value = "";
    render();
    els.search.focus();
  }

  function closeProjects() {
    els.projectsMenu.hidden = true;
    els.projectsToggle.setAttribute("aria-expanded", "false");
  }

  function closeSheet() {
    els.topicPanel.classList.remove("is-open");
    els.filtersToggle.setAttribute("aria-expanded", "false");
    var backdrop = document.querySelector(".sheet-backdrop");
    if (backdrop) {
      backdrop.remove();
    }
  }

  function openSheet() {
    els.topicPanel.classList.add("is-open");
    els.filtersToggle.setAttribute("aria-expanded", "true");
    if (!document.querySelector(".sheet-backdrop")) {
      var backdrop = document.createElement("button");
      backdrop.type = "button";
      backdrop.className = "sheet-backdrop";
      backdrop.setAttribute("aria-label", "Close filters");
      backdrop.addEventListener("click", closeSheet);
      document.body.appendChild(backdrop);
    }
  }

  function loadJson(path) {
    return fetch(path, { cache: "no-store" }).then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load " + path);
      }
      return response.json();
    });
  }

  function applyStatus(status) {
    var formatted = formatLastChecked(status && status.last_checked);
    els.lastChecked.textContent = formatted;
    els.footerLastChecked.textContent = formatted;
    els.statusDot.hidden = !(status && status.last_checked);
  }

  function showError() {
    els.lastChecked.textContent = "unavailable";
    els.footerLastChecked.textContent = "unavailable";
    els.itemCount.textContent = "Checks unavailable";
    els.statusDot.hidden = true;
    els.banner.hidden = true;
    els.loading.hidden = true;
    els.list.replaceChildren();
    els.empty.hidden = true;
    els.meta.textContent = "";
    els.reset.hidden = true;
    els.error.hidden = false;
  }

  function loadDesk() {
    els.error.hidden = true;
    els.loading.hidden = false;
    els.empty.hidden = true;
    els.list.replaceChildren();

    Promise.all([loadJson("data/checks.json"), loadJson("data/status.json")])
      .then(function (results) {
        var checks = Array.isArray(results[0]) ? results[0] : [];
        var status = results[1] || {};
        applyStatus(status);

        if (checks.length) {
          state.items = checks.slice().sort(compareItems);
          state.usingDemo = false;
          els.banner.hidden = true;
          updateCounts();
          render();
          return null;
        }

        return loadJson("data/demo-checks.json").then(function (demo) {
          state.items = (Array.isArray(demo) ? demo : []).slice().sort(compareItems);
          state.usingDemo = state.items.length > 0;
          els.banner.hidden = !state.usingDemo;
          updateCounts();
          render();
        });
      })
      .catch(showError);
  }

  document.querySelectorAll('[data-filter="verdict"]').forEach(function (button) {
    button.addEventListener("click", function () {
      setVerdict(button.getAttribute("data-value"));
      render();
    });
  });

  document.querySelectorAll('[data-filter="topic"]').forEach(function (button) {
    button.addEventListener("click", function () {
      setTopic(button.getAttribute("data-value"));
      render();
    });
  });

  document.querySelectorAll("[data-stat-verdict]").forEach(function (button) {
    button.addEventListener("click", function () {
      var value = button.getAttribute("data-stat-verdict");
      setVerdict(state.verdict === value ? "all" : value);
      render();
    });
  });

  document.getElementById("verdict-filters").addEventListener("keydown", function (event) {
    var keys = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"];
    if (keys.indexOf(event.key) === -1) {
      return;
    }
    var radios = Array.prototype.slice.call(this.querySelectorAll('[role="radio"]'));
    var index = radios.indexOf(document.activeElement);
    if (index === -1) {
      return;
    }
    event.preventDefault();
    var next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (index + 1) % radios.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (index - 1 + radios.length) % radios.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = radios.length - 1;
    }
    radios[next].focus();
    setVerdict(radios[next].getAttribute("data-value"));
    render();
  });

  els.search.addEventListener("input", function () {
    state.query = els.search.value.trim().toLowerCase();
    render();
  });

  els.searchClear.addEventListener("click", function () {
    els.search.value = "";
    state.query = "";
    render();
    els.search.focus();
  });

  els.reset.addEventListener("click", resetFilters);
  els.emptyReset.addEventListener("click", resetFilters);
  els.retry.addEventListener("click", loadDesk);

  els.projectsToggle.addEventListener("click", function () {
    var open = els.projectsMenu.hidden;
    els.projectsMenu.hidden = !open;
    els.projectsToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  els.filtersToggle.addEventListener("click", function () {
    if (els.topicPanel.classList.contains("is-open")) {
      closeSheet();
    } else {
      openSheet();
    }
  });

  els.sheetClose.addEventListener("click", closeSheet);

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeProjects();
      closeSheet();
    }
  });

  window.addEventListener(
    "scroll",
    function () {
      els.header.classList.toggle("is-scrolled", window.scrollY > 4);
    },
    { passive: true }
  );

  loadDesk();
})();
