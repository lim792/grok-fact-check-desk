(function () {
  "use strict";

  var VERDICTS = {
    True: { mark: "✓", className: "badge-true" },
    False: { mark: "✕", className: "badge-false" },
    Misleading: { mark: "≈", className: "badge-misleading" },
    Unproven: { mark: "?", className: "badge-unproven" },
  };

  var state = {
    items: [],
    usingDemo: false,
    verdict: "all",
    topic: "all",
    query: "",
  };

  var els = {
    lastChecked: document.getElementById("last-checked"),
    banner: document.getElementById("example-banner"),
    search: document.getElementById("search"),
    list: document.getElementById("card-list"),
    empty: document.getElementById("empty-state"),
    error: document.getElementById("error-state"),
    meta: document.getElementById("results-meta"),
    reset: document.getElementById("reset-filters"),
  };

  function isHttpUrl(value) {
    try {
      var url = new URL(value, window.location.href);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch (err) {
      return false;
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
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
      timeZoneName: "short",
    }).format(date);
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

  function setPressed(filter, value) {
    var buttons = document.querySelectorAll('[data-filter="' + filter + '"]');
    buttons.forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-value") === value ? "true" : "false");
    });
  }

  function sourceList(item) {
    var details = document.createElement("details");
    var summary = document.createElement("summary");
    var sources = Array.isArray(item.sources) ? item.sources : [];
    summary.textContent = sources.length === 1 ? "1 source" : sources.length + " sources";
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
      } else {
        li.textContent = (source && source.title) || "Source unavailable";
      }
      list.appendChild(li);
    });
    details.appendChild(list);
    return details;
  }

  function renderCard(item) {
    var li = document.createElement("li");
    li.className = "check-card";

    var meta = document.createElement("div");
    meta.className = "card-meta";

    var verdictInfo = VERDICTS[item.verdict] || { mark: "Note", className: "badge-unproven" };
    var badge = document.createElement("span");
    badge.className = "badge " + verdictInfo.className;
    var mark = document.createElement("span");
    mark.className = "badge-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = verdictInfo.mark;
    badge.appendChild(mark);
    badge.appendChild(document.createTextNode(" " + (item.verdict || "Unknown")));
    meta.appendChild(badge);

    var topic = document.createElement("span");
    topic.className = "topic-pill";
    topic.textContent = item.topic || "Other";
    meta.appendChild(topic);

    var date = document.createElement("time");
    date.className = "date-pill";
    date.dateTime = item.date || "";
    date.textContent = formatDate(item.date);
    meta.appendChild(date);

    var heading = document.createElement("h2");
    heading.textContent = item.claim || "Untitled claim";

    var explanation = document.createElement("p");
    explanation.className = "explanation";
    explanation.textContent = item.explanation || "";

    var actions = document.createElement("div");
    actions.className = "card-actions";
    if (isHttpUrl(item.claim_source_url)) {
      var origin = document.createElement("a");
      origin.className = "origin-link";
      origin.href = item.claim_source_url;
      origin.rel = "noopener noreferrer";
      origin.target = "_blank";
      origin.textContent = "View the original post";
      actions.appendChild(origin);
    }

    li.appendChild(meta);
    li.appendChild(heading);
    li.appendChild(explanation);
    li.appendChild(actions);
    li.appendChild(sourceList(item));
    return li;
  }

  function render() {
    var items = visibleItems();
    els.list.replaceChildren();
    els.error.hidden = true;

    if (!state.items.length) {
      els.empty.hidden = false;
      els.empty.querySelector("h2").textContent = "No checks have been published yet";
      els.empty.querySelector("p").textContent =
        "When the daily routine adds items to the check list, they will appear here, newest first.";
      els.reset.hidden = true;
      els.meta.textContent = "";
      return;
    }

    els.reset.hidden = false;
    els.empty.querySelector("h2").textContent = "No checks match these filters";
    els.empty.querySelector("p").textContent =
      "Clear the search box or choose All under verdict and topic to see every item on the desk.";

    if (!items.length) {
      els.empty.hidden = false;
      els.meta.textContent = "0 checks shown";
      return;
    }

    els.empty.hidden = true;
    var label = items.length === 1 ? "1 check" : items.length + " checks";
    els.meta.textContent = state.usingDemo
      ? label + " shown from the example set, newest first"
      : label + " shown, newest first";

    items.forEach(function (item) {
      els.list.appendChild(renderCard(item));
    });
  }

  function resetFilters() {
    state.verdict = "all";
    state.topic = "all";
    state.query = "";
    els.search.value = "";
    setPressed("verdict", "all");
    setPressed("topic", "all");
    render();
    els.search.focus();
  }

  function loadJson(path) {
    return fetch(path, { cache: "no-store" }).then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load " + path);
      }
      return response.json();
    });
  }

  document.querySelectorAll("[data-filter]").forEach(function (button) {
    button.addEventListener("click", function () {
      var filter = button.getAttribute("data-filter");
      var value = button.getAttribute("data-value");
      state[filter] = value;
      setPressed(filter, value);
      render();
    });
  });

  els.search.addEventListener("input", function () {
    state.query = els.search.value.trim().toLowerCase();
    render();
  });

  els.reset.addEventListener("click", resetFilters);

  Promise.all([loadJson("data/checks.json"), loadJson("data/status.json")])
    .then(function (results) {
      var checks = Array.isArray(results[0]) ? results[0] : [];
      var status = results[1] || {};
      els.lastChecked.textContent = formatLastChecked(status.last_checked);

      if (checks.length) {
        state.items = checks.slice().sort(compareItems);
        state.usingDemo = false;
        els.banner.hidden = true;
        render();
        return null;
      }

      return loadJson("data/demo-checks.json").then(function (demo) {
        state.items = (Array.isArray(demo) ? demo : []).slice().sort(compareItems);
        state.usingDemo = state.items.length > 0;
        els.banner.hidden = !state.usingDemo;
        render();
      });
    })
    .catch(function () {
      els.lastChecked.textContent = "unavailable";
      els.banner.hidden = true;
      els.list.replaceChildren();
      els.empty.hidden = true;
      els.meta.textContent = "";
      els.error.hidden = false;
    });
})();
