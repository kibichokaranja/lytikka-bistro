(function () {
  var WA = "https://wa.me/254728455613";
  var STORAGE_KEYS = {
    name: "lytikka:name",
    area: "lytikka:area",
    orderType: "lytikka:orderType",
    budget: "lytikka:budget",
    occasion: "lytikka:occasion"
  };
  function trackEvent(name, payload) {
    var data = { event: name, timestamp: Date.now(), payload: payload || {} };
    window.lytikkaEvents = window.lytikkaEvents || [];
    window.lytikkaEvents.push(data);
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(data);
    }
  }
  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }
  function pickVariant(key, variants) {
    if (!variants || variants.length === 0) return null;
    var lsKey = "lytikka:exp:" + key;
    var existing = safeGet(lsKey);
    if (existing && variants.indexOf(existing) !== -1) return existing;
    var chosen = variants[Math.floor(Math.random() * variants.length)];
    safeSet(lsKey, chosen);
    return chosen;
  }
  function applyCtaExperiment() {
    var aiBtn = document.querySelector('[data-exp-key="ai-suggest-cta"]');
    if (!aiBtn) return;
    var variant = pickVariant("ai-suggest-cta", ["A", "B"]);
    if (variant === "B") aiBtn.textContent = "Get my best picks";
    trackEvent("exp_assigned", { key: "ai-suggest-cta", variant: variant || "A" });
  }

  /* Landing overlay — home page only, shows on every refresh */
  var landingOverlay = document.getElementById("landingOverlay");
  if (landingOverlay) {
    var hasSectionHash = !!(window.location.hash && window.location.hash !== "#top");
    if (hasSectionHash) {
      landingOverlay.style.display = "none";
    } else {
      document.body.style.overflow = "hidden";
      function dismissLanding() {
        landingOverlay.classList.add("is-dismissed");
        landingOverlay.addEventListener("animationend", function onEnd() {
          landingOverlay.removeEventListener("animationend", onEnd);
          landingOverlay.style.display = "none";
          document.body.style.overflow = "";
        }, { once: true });
      }
      setTimeout(dismissLanding, 3500);
    }
  }

  /* Compact header on scroll */
  var header = document.querySelector(".site-header");
  if (header) {
    var lastCompact = false;
    function onScroll() {
      var compact = (window.scrollY || document.documentElement.scrollTop || 0) > 18;
      if (compact !== lastCompact) {
        header.classList.toggle("is-compact", compact);
        lastCompact = compact;
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* Mobile nav */
  var toggle = document.querySelector(".nav-toggle");
  var drawer = document.querySelector(".nav-drawer");
  if (toggle && drawer) {
    toggle.addEventListener("click", function () {
      var open = drawer.hidden;
      drawer.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    drawer.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        drawer.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* Highlight active nav section */
  var navLinks = Array.from(document.querySelectorAll('.nav-main a[href^="#"]'));
  if (navLinks.length) {
    var targets = navLinks
      .map(function (link) {
        var hash = link.getAttribute("href");
        var target = hash ? document.querySelector(hash) : null;
        return target ? { link: link, target: target, hash: hash } : null;
      })
      .filter(Boolean);
    var lastActiveHash = "";
    function setActiveLink(hash) {
      if (!hash || hash === lastActiveHash) return;
      lastActiveHash = hash;
      navLinks.forEach(function (link) {
        link.classList.toggle("is-active", link.getAttribute("href") === hash);
      });
    }
    function updateActiveByScroll() {
      var y = (window.scrollY || window.pageYOffset || 0) + 130;
      var currentHash = "#top";
      targets.forEach(function (entry) {
        if (entry.target.offsetTop <= y) currentHash = entry.hash;
      });
      setActiveLink(currentHash);
    }
    window.addEventListener("scroll", updateActiveByScroll, { passive: true });
    window.addEventListener("hashchange", function () {
      setActiveLink(window.location.hash || "#top");
    });
    updateActiveByScroll();
  }

  /* Mobile toggle for fixed weekly menu card */
  document.querySelectorAll(".fixed-week-menu").forEach(function (menuCard) {
    var toggleBtn = menuCard.querySelector(".fixed-week-toggle");
    var body = menuCard.querySelector(".fixed-week-body");
    if (!toggleBtn || !body) return;

    function syncForViewport() {
      var mobile = window.matchMedia("(max-width: 760px)").matches;
      if (mobile) {
        body.hidden = true;
        toggleBtn.hidden = false;
        toggleBtn.setAttribute("aria-expanded", "false");
        toggleBtn.textContent = "View 7-day menu";
      } else {
        body.hidden = false;
        toggleBtn.hidden = true;
      }
    }

    toggleBtn.addEventListener("click", function () {
      var expanded = toggleBtn.getAttribute("aria-expanded") === "true";
      var next = !expanded;
      toggleBtn.setAttribute("aria-expanded", next ? "true" : "false");
      toggleBtn.textContent = next ? "Hide 7-day menu" : "View 7-day menu";
      body.hidden = !next;
    });

    window.addEventListener("resize", syncForViewport);
    syncForViewport();
  });

  /* Slider */
  var slider = document.querySelector("[data-slider]");
  if (slider) {
    try {
      var slides = slider.querySelectorAll(".slide");
      var prev = slider.querySelector(".prev");
      var next = slider.querySelector(".next");
      var dotsWrap = slider.querySelector(".slider-dots");

      // If required controls are missing, fail silently so other scripts still run.
      if (!prev || !next || !dotsWrap || !slides || slides.length < 2) return;

      // Reset dots
      dotsWrap.innerHTML = "";

      var i = 0;
      var timer;
      var sliderVisible = true;
      var tabVisible = document.visibilityState !== "hidden";

      slides.forEach(function (_, idx) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", "Slide " + (idx + 1));
        b.setAttribute("aria-current", idx === 0 ? "true" : "false");
        b.addEventListener("click", function () {
          go(idx);
          resetTimer();
        });
        dotsWrap.appendChild(b);
      });

      var dots = dotsWrap.querySelectorAll("button");

      function go(n) {
        i = (n + slides.length) % slides.length;
        slides.forEach(function (s, j) {
          s.classList.toggle("active", j === i);
        });
        dots.forEach(function (d, j) {
          d.setAttribute("aria-current", j === i ? "true" : "false");
        });
      }

      function resetTimer() {
        clearInterval(timer);
        if (!sliderVisible || !tabVisible) return;
        timer = setInterval(function () {
          go(i + 1);
        }, 5500);
      }

      prev.addEventListener("click", function () {
        go(i - 1);
        resetTimer();
        trackEvent("slider_prev_click", { index: i });
      });
      next.addEventListener("click", function () {
        go(i + 1);
        resetTimer();
        trackEvent("slider_next_click", { index: i });
      });
      document.addEventListener("visibilitychange", function () {
        tabVisible = document.visibilityState !== "hidden";
        resetTimer();
      });
      if ("IntersectionObserver" in window) {
        var sliderObserver = new IntersectionObserver(function (entries) {
          sliderVisible = !!(entries[0] && entries[0].isIntersecting);
          resetTimer();
        }, { threshold: 0.2 });
        sliderObserver.observe(slider);
      }

      resetTimer();
    } catch (e) {
      // Avoid breaking other scripts if slider markup is different on a page.
      try { console.warn("Slider init failed:", e); } catch (err) {}
    }
  }

  /* AI menu helper — rule-based suggestions from real menu */
  var dishes = [
    { name: "Sunshine Grilled Chicken Salad", price: 350, tags: ["light", "under400"] },
    { name: "Fiesta Chicken Taco", price: 400, tags: ["light", "spicy", "under400"] },
    { name: "Golden Bliss Fries", price: 150, tags: ["share", "under400"] },
    { name: "Maple BBQ Wings", price: 400, tags: ["share", "comfort", "under400"] },
    { name: "Korean Honey Butterfly Drumsticks", price: 450, tags: ["share", "sweet", "comfort"] },
    { name: "Teriyaki Chicken (rice bowl)", price: 500, tags: ["comfort", "treat"] },
    { name: "Chicken Tagliatelle Pasta", price: 550, tags: ["comfort", "treat"] },
    { name: "Braised Beef Sandwich", price: 500, tags: ["comfort", "treat", "hearty"] },
    { name: "Buffalo Chicken Sandwich", price: 480, tags: ["comfort", "spicy", "treat"] },
    { name: "Pulled Pork Sandwich", price: 480, tags: ["comfort", "treat"] },
    { name: "Classic Beef Burger", price: 520, tags: ["comfort", "treat", "hearty"] },
    { name: "Crispy Chicken Burger", price: 480, tags: ["comfort", "spicy", "treat"] },
    { name: "Strawberry Lemonade", price: 100, tags: ["sweet", "under400"] },
    { name: "Lemon Mint Mojito (slushy)", price: 100, tags: ["sweet", "under400"] }
  ];

  /** Fixed 7-day meal prep menu (PDF) — weekly order mode only */
  var MEAL_PREP_PACKAGE_KES = 4000;
  var mealPrepDays = [
    {
      day: 1,
      label: "Kenyan Beef Stew",
      meal: "Kenyan Beef Stew served with mashed potatoes",
      ingredients:
        "Beef stew meat, potatoes, carrots, onions, tomatoes, garlic, beef stock, salt, pepper, maize flour",
      calories: 500
    },
    {
      day: 2,
      label: "Grilled Pork with Ugali",
      meal: "Grilled pork served with Ugali and Kachumbari",
      ingredients:
        "Pork, lemon, salt, pepper, maize flour, tomatoes, onions, cilantro, lime juice, garlic, soy sauce",
      calories: 450
    },
    {
      day: 3,
      label: "Chicken Fettuccine Alfredo",
      meal: "Chicken Fettuccine Alfredo",
      ingredients:
        "Fettuccine pasta, chicken breast, heavy cream, Parmesan cheese, garlic, butter, salt, pepper, parsley",
      calories: 550
    },
    {
      day: 4,
      label: "Coconut Lentil Curry with Rice",
      meal: "Coconut Lentil Curry served with steamed rice",
      ingredients:
        "Lentils, coconut milk, tomatoes, onions, garlic, ginger, curry powder, rice, vegetable oil",
      calories: 400
    },
    {
      day: 5,
      label: "Nyama Choma & Sukuma Wiki",
      meal: "Nyama Choma with Kachumbari and a side of Sukuma Wiki",
      ingredients:
        "Beef or goat meat, salt, pepper, tomatoes, onions, cilantro, lemon, sukuma wiki, garlic",
      calories: 550
    },
    {
      day: 6,
      label: "Bacon, Garlic & Egg Fried Rice",
      meal: "Bacon, Garlic, and Egg Fried Rice Bowl",
      ingredients: "Rice, bacon, garlic, eggs, vegetable oil, salt, pepper",
      calories: 450
    },
    {
      day: 7,
      label: "Teriyaki Chicken Rice Bowl",
      meal: "Teriyaki Chicken Rice Bowl",
      ingredients:
        "Chicken fillet, teriyaki sauce, rice, mixed vegetables (bell peppers, carrots, onions), vegetable oil, salt, pepper",
      calories: 500
    }
  ];

  var occasionMap = {
    light: ["light"],
    comfort: ["comfort", "hearty"],
    spicy: ["spicy"],
    share: ["share"],
    sweet: ["sweet"]
  };

  var btn = document.getElementById("ai-suggest");
  var out = document.getElementById("ai-output");
  var waBtn = document.getElementById("ai-whatsapp");
  var addToOrderBtn = document.getElementById("ai-add-to-order");
  var lastSuggestedNames = [];
  var lastSuggestedDishes = [];
  applyCtaExperiment();
  function escapeForHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function labelForTag(tag) {
    var labels = {
      light: "Light",
      comfort: "Comfort",
      hearty: "Hearty",
      spicy: "Spicy",
      share: "Sharing",
      sweet: "Sweet",
      under400: "Under KES 400",
      treat: "Treat choice"
    };
    return labels[tag] || tag;
  }
  function rankDish(dish, want, budget, occ) {
    var score = 0;
    var reasons = [];
    want.forEach(function (tag) {
      if (dish.tags.indexOf(tag) !== -1) {
        score += 3;
        reasons.push(labelForTag(tag));
      }
    });
    if (budget === "under400" && dish.price <= 400) {
      score += 2;
      reasons.push("Budget fit");
    }
    if (budget === "treat" && dish.price >= 450) {
      score += 2;
      reasons.push("Premium pick");
    }
    if (occ === "light" && dish.price <= 400) score += 1;
    if (dish.tags.indexOf("under400") !== -1 && budget !== "treat") score += 0.5;
    return { dish: dish, score: score, reasons: reasons.slice(0, 3) };
  }
  function renderHelperSuggestions(suggestions) {
    if (!out) return;
    if (!suggestions || suggestions.length === 0) {
      out.innerHTML = "";
      return;
    }
    out.innerHTML = suggestions.map(function (item, idx) {
      var reasonHtml = item.reasons.length
        ? item.reasons.map(function (reason) {
            return '<span class="ai-chip">' + escapeForHtml(reason) + '</span>';
          }).join("")
        : '<span class="ai-chip">Recommended</span>';
      return (
        '<div class="ai-suggestion">' +
          '<div class="ai-suggestion-head">' +
            '<strong>' + (idx + 1) + ". " + escapeForHtml(item.dish.name) + '</strong>' +
            '<span class="ai-price">' + escapeForHtml("KES " + item.dish.price) + '</span>' +
          "</div>" +
          '<div class="ai-reasons">' + reasonHtml + "</div>" +
        "</div>"
      );
    }).join("") + '<p class="ai-note">Reply on WhatsApp to confirm availability and add sides or drinks.</p>';
  }
  function refreshAddToOrderButton() {
    if (!addToOrderBtn) return;
    var count = lastSuggestedNames.length;
    addToOrderBtn.hidden = count === 0;
    addToOrderBtn.textContent = count > 0 ? ("Add " + count + " suggestions to order") : "Add suggestions to order";
  }
  if (btn && out) {
    btn.addEventListener("click", function () {
      var occ = document.getElementById("ai-occasion").value;
      var budget = document.getElementById("ai-budget").value;
      var want = occasionMap[occ] || [];
      var ranked = dishes.map(function (d) { return rankDish(d, want, budget, occ); });
      ranked.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.dish.price - b.dish.price;
      });
      var top = ranked.filter(function (entry) { return entry.score > 0; }).slice(0, 3);
      if (top.length === 0) top = ranked.slice(0, 3);
      lastSuggestedDishes = top.map(function (entry) { return entry.dish; });
      lastSuggestedNames = lastSuggestedDishes.map(function (d) { return d.name; });
      renderHelperSuggestions(top);
      if (waBtn) {
        var msg = encodeURIComponent(
          "Hi LYTIKKA BISTRO — I'd like to enquire about: " + lastSuggestedNames.join(", ")
        );
        waBtn.href = WA + "?text=" + msg;
        waBtn.hidden = false;
      }
      refreshAddToOrderButton();
      trackEvent("helper_suggestions_generated", {
        occasion: occ,
        budget: budget,
        suggestionCount: lastSuggestedNames.length
      });
    });
  }
  if (addToOrderBtn) {
    addToOrderBtn.addEventListener("click", function () {
      if (!lastSuggestedNames || lastSuggestedNames.length === 0) return;
      var addedFromHelper = lastSuggestedNames.length;
      addToOrderBtn.disabled = true;
      addToOrderBtn.textContent = "Added to order";
      document.dispatchEvent(
        new CustomEvent("ai:addToOrder", { detail: { names: lastSuggestedNames } })
      );
      lastSuggestedNames = [];
      lastSuggestedDishes = [];
      refreshAddToOrderButton();
      trackEvent("helper_add_to_order", { addedCount: addedFromHelper });
      setTimeout(function () {
        addToOrderBtn.disabled = false;
      }, 800);
    });
  }

  /* Website order builder -> WhatsApp summary */
  function $(id) { return document.getElementById(id); }

  var orderRoot = document.querySelector(".section-order");
  if (orderRoot) {
    var orderLinesEl = $("orderLines");
    var sendBtn = $("sendToWhatsApp");
    var clearBtn = $("clearOrder");
    var notesEl = $("orderNotes");
    var nameEl = $("orderName");
    var startEl = $("orderStart");
    var startFieldEl = $("deliveryStartField");
    var oneTimeEtaEl = $("oneTimeEta");
    var areaEl = $("deliveryArea");
    var etaEl = $("deliveryEta");
    var nameErrorEl = $("orderNameError");
    var startErrorEl = $("orderStartError");
    var areaErrorEl = $("deliveryAreaError");
    var weeklySelectionErrorEl = $("weeklySelectionError");
    var orderFeedbackEl = $("orderFeedback");
    if (startEl && typeof startEl.showPicker === "function") {
      startEl.addEventListener("focus", function () { startEl.showPicker(); });
      startEl.addEventListener("click", function () { startEl.showPicker(); });
    }
    if (startEl) {
      var minDeliveryDate = new Date();
      minDeliveryDate.setDate(minDeliveryDate.getDate() + 3);
      var minStr = minDeliveryDate.toISOString().slice(0, 10);
      startEl.min = minStr;
    }

    var singlePanel = orderRoot.querySelector('[data-panel="single"]');
    var weeklyPanel = orderRoot.querySelector('[data-panel="weekly"]');
    var radios = orderRoot.querySelectorAll('input[name="orderType"]');

    var singleItem = $("singleItem");
    var singleQty = $("singleQty");
    var mealPrepQty = $("mealPrepQty");
    var fixedPlanDaysRoot = $("fixedPlanDays");
    var weeklySetupModeEl = $("weeklySetupMode");
    var weeklyFixedBlock = $("weeklyFixedBlock");
    var weeklyCustomBlock = $("weeklyCustomBlock");
    var customWeekRows = $("customWeekRows");
    var presetCustom1x7Btn = $("presetCustom1x7");
    var presetCustom2x3Btn = $("presetCustom2x3");
    var presetCustomClearBtn = $("presetCustomClear");

    var addSingle = $("addSingle");
    var addWeekly = $("addWeekly");

    var cart = [];
    var FIXED_PLAN_DAILY_KES = MEAL_PREP_PACKAGE_KES / 7;
    var deliveryEtaDefault =
      "Estimated delivery window: shared on WhatsApp after we confirm your location.";
    function setFieldError(inputEl, errorEl, message) {
      if (!inputEl || !errorEl) return;
      var field = inputEl.closest(".field");
      if (field) field.classList.toggle("is-error", !!message);
      errorEl.textContent = message || "";
    }
    function setStatusMessage(message) {
      if (!orderFeedbackEl) return;
      orderFeedbackEl.textContent = message || "";
    }
    function refreshWhatsAppHref() {
      if (!sendBtn) return;
      if (cart.length === 0) {
        sendBtn.href = "#";
        return;
      }
      sendBtn.href = WA + "?text=" + encodeURIComponent(buildWhatsAppMessage());
    }
    function clearWeeklySelectionError() {
      if (weeklySelectionErrorEl) weeklySelectionErrorEl.textContent = "";
    }
    function getSelectedOrderType() {
      var typeEl = orderRoot.querySelector('input[name="orderType"]:checked');
      return typeEl && typeEl.value ? typeEl.value : "single";
    }
    function validateCoreFields() {
      var isWeeklyOrder = getSelectedOrderType() === "weekly";
      var nameValue = (nameEl && nameEl.value || "").trim();
      var startValue = (startEl && startEl.value || "").trim();
      var areaValue = (areaEl && areaEl.value || "").trim();
      var startError = "";
      if (isWeeklyOrder) {
        if (!startValue) startError = "Please select a delivery start day.";
        if (!startError && startEl && startEl.min && startValue < startEl.min) {
          startError = "Please pick a date at least 3 days from today.";
        }
        if (!startError && startValue) {
          var selected = new Date(startValue + "T12:00:00");
          if (selected.getDay() === 0) {
            startError = "Sunday starts are unavailable. Please choose another day.";
          }
        }
      }
      setFieldError(nameEl, nameErrorEl, nameValue ? "" : "Please enter your name.");
      setFieldError(startEl, startErrorEl, startError);
      setFieldError(areaEl, areaErrorEl, areaValue ? "" : "Please enter your delivery area.");
      return !!(nameValue && !startError && areaValue);
    }
    if (nameEl) {
      var savedName = safeGet(STORAGE_KEYS.name);
      if (savedName && !nameEl.value) nameEl.value = savedName;
      nameEl.addEventListener("input", function () {
        setFieldError(nameEl, nameErrorEl, "");
        safeSet(STORAGE_KEYS.name, (nameEl.value || "").trim());
        refreshWhatsAppHref();
      });
    }
    if (startEl) {
      startEl.addEventListener("change", function () {
        validateCoreFields();
        refreshWhatsAppHref();
      });
    }
    if (areaEl) {
      var savedArea = safeGet(STORAGE_KEYS.area);
      if (savedArea) areaEl.value = savedArea;
      var applyDeliveryArea = function () {
        if (etaEl) etaEl.textContent = deliveryEtaDefault;
        setFieldError(areaEl, areaErrorEl, "");
        safeSet(STORAGE_KEYS.area, (areaEl.value || "").trim());
      };
      areaEl.addEventListener("input", applyDeliveryArea);
      areaEl.addEventListener("change", applyDeliveryArea);
      applyDeliveryArea();
    }
    if (notesEl) {
      notesEl.addEventListener("input", refreshWhatsAppHref);
    }

    function formatKes(n) {
      try { return "KES " + Number(n).toFixed(0); } catch (e) { return "KES " + n; }
    }

    function dishOptionsHtml() {
      return dishes
        .slice()
        .sort(function (a, b) { return a.price - b.price; })
        .map(function (d) {
          return '<option value="' + encodeURIComponent(d.name) + '">' + d.name + " (" + formatKes(d.price) + ")</option>";
        })
        .join("");
    }

    function getDishByName(name) {
      for (var i = 0; i < dishes.length; i++) {
        if (dishes[i].name === name) return dishes[i];
      }
      return null;
    }

    function getMealPrepDay(n) {
      for (var i = 0; i < mealPrepDays.length; i++) {
        if (mealPrepDays[i].day === n) return mealPrepDays[i];
      }
      return null;
    }
    var weeklyCustomDays = [
      { key: "mon", label: "Monday" },
      { key: "tue", label: "Tuesday" },
      { key: "wed", label: "Wednesday" },
      { key: "thu", label: "Thursday" },
      { key: "fri", label: "Friday" },
      { key: "sat", label: "Saturday" },
      { key: "sun", label: "Sunday" }
    ];
    var fixedWeeklyMenu = {
      mon: {
        breakfast: "Sweet potato + eggs",
        lunch: "Beef stew + mash",
        dinner: "Teriyaki rice bowl"
      },
      tue: {
        breakfast: "Omelette muffins",
        lunch: "Grilled pork + ugali",
        dinner: "Lentil curry + rice"
      },
      wed: {
        breakfast: "Coconut oats",
        lunch: "Chicken Alfredo",
        dinner: "Maple BBQ wings"
      },
      thu: {
        breakfast: "Nduma + eggs",
        lunch: "Lentil curry + rice",
        dinner: "Nyama choma + sukuma"
      },
      fri: {
        breakfast: "Chapati chicken roll",
        lunch: "Nyama choma + kachumbari",
        dinner: "Garlic beef + chapati"
      },
      sat: {
        breakfast: "Mandazi + chai",
        lunch: "Bacon egg fried rice",
        dinner: "Korean honey drumsticks"
      },
      sun: {
        breakfast: "Millet porridge",
        lunch: "Teriyaki rice bowl",
        dinner: "Creamy pasta bake"
      }
    };

    function buildFixedPlanDays() {
      if (!fixedPlanDaysRoot) return;
      fixedPlanDaysRoot.innerHTML = weeklyCustomDays
        .map(function (d) {
          return (
            '<label class="fixed-day-chip">' +
              '<input type="checkbox" class="fixed-day-check" value="' + d.key + '" checked />' +
              "<span>" + d.label + "</span>" +
            "</label>"
          );
        })
        .join("");
    }
    function buildWeeklyMealOptionsHtml() {
      return dishes
        .slice()
        .sort(function (a, b) { return a.price - b.price; })
        .map(function (d) {
          return '<option value="' + encodeURIComponent(d.name) + '">' + d.name + " (" + formatKes(d.price) + ")</option>";
        })
        .join("");
    }
    function buildCustomWeekRows() {
      if (!customWeekRows) return;
      var mealOpts = buildWeeklyMealOptionsHtml();
      customWeekRows.innerHTML = weeklyCustomDays
        .map(function (d) {
          return (
            '<div class="custom-week-row" data-day="' + d.key + '">' +
              '<label class="custom-day-toggle">' +
                '<input type="checkbox" class="custom-day-enabled" />' +
                '<span>' + d.label + "</span>" +
              "</label>" +
              '<div class="custom-day-config" hidden>' +
                '<label class="field custom-count-field">' +
                  "<span>Meals</span>" +
                  '<select class="custom-meals-count">' +
                    '<option value="1">1 meal</option>' +
                    '<option value="2">2 meals</option>' +
                    '<option value="3">3 meals</option>' +
                  "</select>" +
                "</label>" +
                '<label class="field custom-meal-field">' +
                  "<span>Meal 1</span>" +
                  '<select class="custom-meal-a">' + mealOpts + "</select>" +
                "</label>" +
                '<label class="field custom-meal-field custom-meal-b-wrap" hidden>' +
                  "<span>Meal 2</span>" +
                  '<select class="custom-meal-b">' + mealOpts + "</select>" +
                "</label>" +
                '<label class="field custom-meal-field custom-meal-c-wrap" hidden>' +
                  "<span>Meal 3</span>" +
                  '<select class="custom-meal-c">' + mealOpts + "</select>" +
                "</label>" +
              "</div>" +
            "</div>"
          );
        })
        .join("");
      customWeekRows.querySelectorAll(".custom-week-row").forEach(function (row) {
        var enabled = row.querySelector(".custom-day-enabled");
        var config = row.querySelector(".custom-day-config");
        var count = row.querySelector(".custom-meals-count");
        var mealBWrap = row.querySelector(".custom-meal-b-wrap");
        var mealCWrap = row.querySelector(".custom-meal-c-wrap");
        if (enabled && config) {
          enabled.addEventListener("change", function () {
            config.hidden = !enabled.checked;
          });
        }
        if (count && mealBWrap) {
          count.addEventListener("change", function () {
            var countNum = parseInt(count.value || "1", 10);
            mealBWrap.hidden = countNum < 2;
            if (mealCWrap) mealCWrap.hidden = countNum < 3;
          });
        }
      });
    }
    function applyWeeklySetupMode() {
      var mode = weeklySetupModeEl ? weeklySetupModeEl.value : "fixed";
      if (weeklyFixedBlock) weeklyFixedBlock.hidden = mode !== "fixed";
      if (weeklyCustomBlock) weeklyCustomBlock.hidden = mode !== "custom";
      clearWeeklySelectionError();
    }
    function getCustomWeeklySelections() {
      if (!customWeekRows) return [];
      var rows = Array.from(customWeekRows.querySelectorAll(".custom-week-row"));
      return rows
        .map(function (row) {
          var enabled = row.querySelector(".custom-day-enabled");
          if (!enabled || !enabled.checked) return null;
          var labelEl = row.querySelector(".custom-day-toggle span");
          var countEl = row.querySelector(".custom-meals-count");
          var mealAEl = row.querySelector(".custom-meal-a");
          var mealBEl = row.querySelector(".custom-meal-b");
          var mealCEl = row.querySelector(".custom-meal-c");
          var count = Math.max(1, parseInt((countEl && countEl.value) || "1", 10));
          var meals = [];
          if (mealAEl && mealAEl.value) meals.push(decodeName(mealAEl.value));
          if (count >= 2 && mealBEl && mealBEl.value) meals.push(decodeName(mealBEl.value));
          if (count >= 3 && mealCEl && mealCEl.value) meals.push(decodeName(mealCEl.value));
          meals = meals.filter(Boolean);
          if (meals.length !== count) return null;
          return {
            day: labelEl ? labelEl.textContent : "Selected day",
            meals: meals
          };
        })
        .filter(Boolean);
    }
    function applyCustomPreset(preset) {
      if (!customWeekRows) return;
      var rows = Array.from(customWeekRows.querySelectorAll(".custom-week-row"));
      rows.forEach(function (row, idx) {
        var enabled = row.querySelector(".custom-day-enabled");
        var config = row.querySelector(".custom-day-config");
        var count = row.querySelector(".custom-meals-count");
        var mealBWrap = row.querySelector(".custom-meal-b-wrap");
        var mealCWrap = row.querySelector(".custom-meal-c-wrap");
        if (!enabled || !count) return;

        var selectDay = false;
        var mealsCount = "1";
        if (preset === "1x7") {
          selectDay = true;
          mealsCount = "1";
        } else if (preset === "2x3") {
          selectDay = idx < 3;
          mealsCount = "2";
        } else if (preset === "clear") {
          selectDay = false;
          mealsCount = "1";
        }

        enabled.checked = selectDay;
        if (config) config.hidden = !selectDay;
        count.value = mealsCount;
        if (mealBWrap) mealBWrap.hidden = parseInt(mealsCount, 10) < 2;
        if (mealCWrap) mealCWrap.hidden = parseInt(mealsCount, 10) < 3;
      });
      clearWeeklySelectionError();
    }

    function decodeName(v) {
      try { return decodeURIComponent(v); } catch (e) { return v; }
    }

    function renderCart() {
      if (!orderLinesEl) return;
      if (cart.length === 0) {
        orderLinesEl.innerHTML = "<p class=\"order-hint\">No items yet. Add a meal to build your order.</p>";
        if (sendBtn) sendBtn.href = "#";
        setStatusMessage("");
        return;
      }

      var totalEstimate = 0;
      orderLinesEl.innerHTML = cart
        .map(function (line, idx) {
          var left = "<strong>" + escapeHtml(line.item) + "</strong>";
          var meta = [];
          var dish = line.type === "single" || line.type === "weekly" ? getDishByName(line.item) : null;
          var linePrice = 0;
          if (line.type === "mealprep-full") {
            linePrice = MEAL_PREP_PACKAGE_KES * Number(line.qty || 1);
          } else if (line.type === "mealprep-fixed-days") {
            linePrice = Number(line.qty || 1) * FIXED_PLAN_DAILY_KES * Number((line.days && line.days.length) || 0);
          } else if (dish) {
            linePrice = dish.price * Number(line.qty || 1);
          }
          totalEstimate += linePrice;
          if (line.type === "weekly") meta.push(escapeHtml(line.day));
          if (line.type === "weekly") meta.push(escapeHtml(line.meal));
          meta.push("Qty " + escapeHtml(String(line.qty)));
          if (line.type === "mealprep-full") {
            meta.push("Line total " + escapeHtml(formatKes(linePrice)));
            meta.push(escapeHtml("Feeds 3–4 · sauces + 2 slushies"));
          } else if (line.type === "mealprep-fixed-days") {
            if (Array.isArray(line.days) && line.days.length) {
              meta.push("Days: " + escapeHtml(line.days.join(", ")));
            }
            meta.push("Portions " + escapeHtml(String(line.qty)));
            meta.push("Line total " + escapeHtml(formatKes(linePrice)));
            meta.push("Fixed breakfast + lunch + dinner menu");
          } else if (line.type === "mealprep-custom-day") {
            if (line.day) meta.push(escapeHtml(line.day));
            if (Array.isArray(line.meals) && line.meals.length) {
              meta.push(escapeHtml(line.meals.join(" + ")));
            }
            meta.push("Portions per meal " + escapeHtml(String(line.qty)));
            meta.push("Est. price on WhatsApp");
          } else if (line.type === "mealprep-day") {
            meta.push(escapeHtml("~ " + line.calories + " kcal"));
            meta.push("Est. price on WhatsApp");
          } else if (linePrice > 0) {
            meta.push("Line total " + escapeHtml(formatKes(linePrice)));
          }
          return (
            "<div class=\"order-line\">" +
              "<div>" + left + "<div class=\"small\">" + meta.join(" · ") + "</div></div>" +
              "<button type=\"button\" data-remove=\"" + idx + "\">Remove</button>" +
            "</div>"
          );
        })
        .join("") +
        '<div class="order-total-line"><strong>Estimated total</strong><span>' + escapeHtml(formatKes(totalEstimate)) + "</span></div>";

      orderLinesEl.querySelectorAll("[data-remove]").forEach(function (b) {
        b.addEventListener("click", function () {
          var i = Number(b.getAttribute("data-remove"));
          if (!Number.isNaN(i)) {
            cart.splice(i, 1);
            renderCart();
          }
        });
      });

      if (sendBtn) {
        refreshWhatsAppHref();
      }
    }

    function escapeHtml(s) {
      return String(s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function sanitizeWaText(s) {
      return String(s || "").replace(/\*/g, "·");
    }

    function computeCartTotalKes() {
      return cart.reduce(function (sum, c) {
        if (c.type === "mealprep-full") {
          return sum + MEAL_PREP_PACKAGE_KES * Number(c.qty || 1);
        }
        if (c.type === "mealprep-fixed-days") {
          return sum + Number(c.qty || 1) * FIXED_PLAN_DAILY_KES * Number((c.days && c.days.length) || 0);
        }
        var dish = getDishByName(c.item);
        var line = dish ? dish.price * Number(c.qty || 1) : 0;
        return sum + line;
      }, 0);
    }

    function getOrderSummaryPageUrl() {
      var path = window.location.pathname || "/";
      var i = path.lastIndexOf("/");
      var dir = i >= 0 ? path.slice(0, i + 1) : "/";
      return window.location.origin + dir + "order-summary.html";
    }

    function isFullWeekDaySelection(dayLabels) {
      if (!Array.isArray(dayLabels) || dayLabels.length !== 7) return false;
      var seen = {};
      for (var i = 0; i < dayLabels.length; i++) {
        seen[dayLabels[i]] = true;
      }
      for (var j = 0; j < weeklyCustomDays.length; j++) {
        if (!seen[weeklyCustomDays[j].label]) return false;
      }
      return true;
    }

    function buildWhatsAppMessage() {
      var nm = sanitizeWaText((nameEl && nameEl.value || "").trim());
      var start = (startEl && startEl.value || "").trim();
      var notes = sanitizeWaText((notesEl && notesEl.value || "").trim());
      var type = getSelectedOrderType();
      var area = sanitizeWaText((areaEl && areaEl.value || "").trim());
      var totalEstimate = computeCartTotalKes();

      var lines = [];
      lines.push("*LYTIKKA BISTRO*");
      lines.push("_New order_");
      lines.push("");
      lines.push("*Customer*");
      if (nm) lines.push("• Name: " + nm);
      lines.push("• Type: " + (type === "weekly" ? "Weekly meal prep" : "One meal"));
      if (type === "weekly" && start) lines.push("• Start date: " + start);
      if (type !== "weekly") {
        lines.push("• Delivery: Same day");
        lines.push("• ETA: Chef + dispatch confirm on WhatsApp");
      }
      if (area) lines.push("• Area: " + area);
      lines.push("");
      lines.push("*Order*");

      var anyMealPrepDay = false;
      var anyMealPrepCustomDay = false;
      var anyMealPrepFixed = false;

      cart.forEach(function (c) {
        if (c.type === "weekly") {
          lines.push(
            "• " + sanitizeWaText(c.day) + " — " + sanitizeWaText(c.item) + " ×" + c.qty + " (" + sanitizeWaText(c.meal) + ")"
          );
        } else if (c.type === "mealprep-full") {
          lines.push(
            "• Full 7-day plan ×" + c.qty + " @ " + formatKes(MEAL_PREP_PACKAGE_KES) + " (feeds 3–4 · sauces + 2 slushies)"
          );
        } else if (c.type === "mealprep-fixed-days") {
          anyMealPrepFixed = true;
          var qty = Number(c.qty || 1);
          var days = Array.isArray(c.days) ? c.days : [];
          if (isFullWeekDaySelection(days)) {
            lines.push(
              "• Fixed weekly ×" + qty + " — full week (Mon–Sun), standard breakfast / lunch / dinner menu"
            );
            lines.push("  _(Details on breakdown link or menu page)_");
          } else if (days.length) {
            lines.push("• Fixed weekly ×" + qty + " — days: " + days.join(", "));
            days.forEach(function (dayLabel) {
              var dayKey = weeklyCustomDays.find(function (d) { return d.label === dayLabel; });
              var menu = dayKey ? fixedWeeklyMenu[dayKey.key] : null;
              if (!menu) return;
              lines.push(
                "  ◦ " +
                  dayLabel +
                  ": B " +
                  menu.breakfast +
                  " · L " +
                  menu.lunch +
                  " · D " +
                  menu.dinner
              );
            });
          } else {
            lines.push("• Fixed weekly ×" + qty + " _(no days selected — please fix on site)_");
          }
        } else if (c.type === "mealprep-day") {
          anyMealPrepDay = true;
          lines.push("• " + sanitizeWaText(c.item) + " ×" + c.qty);
          var calPart = c.calories != null && c.calories !== "" ? " · ~" + c.calories + " kcal" : "";
          lines.push("  " + sanitizeWaText(c.meal) + calPart);
        } else if (c.type === "mealprep-custom-day") {
          anyMealPrepCustomDay = true;
          var mealsJoined = Array.isArray(c.meals) ? c.meals.map(sanitizeWaText).join(" · ") : "";
          lines.push(
            "• " + sanitizeWaText(c.day || "Day") + " — " + mealsJoined + " _(×" + c.qty + " per meal)_"
          );
        } else {
          lines.push("• " + sanitizeWaText(c.item) + " ×" + c.qty);
        }
      });

      if (totalEstimate > 0) {
        lines.push("");
        lines.push("*Estimate*");
        lines.push(formatKes(totalEstimate));
      }

      lines.push("");
      lines.push("*Notes*");
      var noteBits = [];
      if (anyMealPrepFixed) noteBits.push("Fixed plan = set B/L/D menu.");
      if (anyMealPrepCustomDay) noteBits.push("Custom week — final total on WhatsApp.");
      if (anyMealPrepDay) noteBits.push("Single prep days — package total on WhatsApp.");
      if (noteBits.length) {
        noteBits.forEach(function (b) {
          lines.push("• " + b);
        });
      } else {
        lines.push("• —");
      }

      lines.push("");
      lines.push("*Policy*");
      if (type === "weekly") {
        lines.push("• Weekly prep: order ≥3 days before first delivery day.");
      } else {
        lines.push("• One-time meals: same-day delivery when available.");
      }

      if (notes) {
        lines.push("");
        lines.push("*Your notes*");
        lines.push(notes);
      }

      try {
        var payload = {
          v: 1,
          ts: Date.now(),
          name: nm,
          orderType: type,
          start: type === "weekly" ? start : "",
          area: area,
          notes: notes,
          estimatedTotalKes: totalEstimate,
          cart: JSON.parse(JSON.stringify(cart))
        };
        var json = JSON.stringify(payload);
        if (json.length < 12000) {
          var b64 = btoa(unescape(encodeURIComponent(json)))
            .replace(/\+/g, "-")
            .replace(/\//g, "_")
            .replace(/=+$/, "");
          lines.push("");
          lines.push("*Full breakdown* _(tap link)_");
          lines.push(getOrderSummaryPageUrl() + "#" + b64);
        }
      } catch (err) {}

      return lines.join("\n");
    }

    function switchPanels(type) {
      if (type === "weekly") {
        if (weeklyPanel) weeklyPanel.hidden = false;
        if (singlePanel) singlePanel.hidden = true;
        if (startFieldEl) startFieldEl.hidden = false;
        if (startEl) startEl.required = true;
        if (oneTimeEtaEl) oneTimeEtaEl.hidden = true;
      } else {
        if (weeklyPanel) weeklyPanel.hidden = true;
        if (singlePanel) singlePanel.hidden = false;
        if (startFieldEl) startFieldEl.hidden = true;
        if (startEl) {
          startEl.required = false;
          startEl.value = "";
        }
        setFieldError(startEl, startErrorEl, "");
        if (oneTimeEtaEl) oneTimeEtaEl.hidden = false;
      }
      cart = [];
      renderCart();
      refreshWhatsAppHref();
    }

    if (singleItem) {
      singleItem.innerHTML = dishOptionsHtml();
    }
    if (fixedPlanDaysRoot) {
      buildFixedPlanDays();
    }
    if (customWeekRows) {
      buildCustomWeekRows();
    }
    if (weeklySetupModeEl) {
      weeklySetupModeEl.addEventListener("change", function () {
        applyWeeklySetupMode();
        refreshWhatsAppHref();
      });
      applyWeeklySetupMode();
    }
    if (presetCustom1x7Btn) {
      presetCustom1x7Btn.addEventListener("click", function () {
        if (weeklySetupModeEl) {
          weeklySetupModeEl.value = "custom";
          applyWeeklySetupMode();
        }
        applyCustomPreset("1x7");
      });
    }
    if (presetCustom2x3Btn) {
      presetCustom2x3Btn.addEventListener("click", function () {
        if (weeklySetupModeEl) {
          weeklySetupModeEl.value = "custom";
          applyWeeklySetupMode();
        }
        applyCustomPreset("2x3");
      });
    }
    if (presetCustomClearBtn) {
      presetCustomClearBtn.addEventListener("click", function () {
        if (weeklySetupModeEl) {
          weeklySetupModeEl.value = "custom";
          applyWeeklySetupMode();
        }
        applyCustomPreset("clear");
      });
    }

    radios.forEach(function (r) {
      var savedType = safeGet(STORAGE_KEYS.orderType);
      if (savedType && r.value === savedType) r.checked = true;
      r.addEventListener("change", function () {
        safeSet(STORAGE_KEYS.orderType, r.value);
        switchPanels(r.value);
        refreshWhatsAppHref();
      });
    });
    var activeType = orderRoot.querySelector('input[name="orderType"]:checked');
    if (activeType) switchPanels(activeType.value);

    if (addSingle) {
      addSingle.addEventListener("click", function () {
        var item = decodeName(singleItem.value);
        var qty = Math.max(1, Number(singleQty.value || 1));
        cart.push({ type: "single", item: item, qty: qty });
        clearWeeklySelectionError();
        setStatusMessage("Added " + item + " x" + qty + ".");
        trackEvent("order_item_added", { mode: "single", item: item, qty: qty });
        renderCart();
      });
    }

    if (addWeekly) {
      addWeekly.addEventListener("click", function () {
        var qty = Math.max(1, Number((mealPrepQty && mealPrepQty.value) || 1));
        var mode = weeklySetupModeEl ? weeklySetupModeEl.value : "fixed";
        clearWeeklySelectionError();
        if (mode === "custom") {
          var selections = getCustomWeeklySelections();
          if (selections.length === 0) {
            if (weeklySelectionErrorEl) {
              weeklySelectionErrorEl.textContent = "Choose at least one day and meal for custom weekly setup.";
            }
            return;
          }
          selections.forEach(function (sel) {
            cart.push({
              type: "mealprep-custom-day",
              item: "Custom weekly day",
              day: sel.day,
              meals: sel.meals,
              qty: qty
            });
          });
          setStatusMessage(
            "Added custom weekly setup: " + selections.length + " day(s), " + qty + " portion(s) per meal."
          );
          trackEvent("order_item_added", {
            mode: "mealprep-custom",
            days: selections.length,
            portions: qty
          });
        } else {
          var selectedFixedDays = [];
          if (fixedPlanDaysRoot) {
            Array.from(fixedPlanDaysRoot.querySelectorAll(".fixed-day-check:checked")).forEach(function (cb) {
              var match = weeklyCustomDays.find(function (d) { return d.key === cb.value; });
              if (match) selectedFixedDays.push(match.label);
            });
          }
          if (selectedFixedDays.length === 0) {
            if (weeklySelectionErrorEl) weeklySelectionErrorEl.textContent = "Select at least one day for the fixed weekly plan.";
            return;
          }
          cart.push({
            type: "mealprep-fixed-days",
            item: "Fixed weekly meal prep",
            days: selectedFixedDays,
            qty: qty
          });
          setStatusMessage("Added fixed weekly plan for " + selectedFixedDays.length + " day(s).");
          trackEvent("order_item_added", { mode: "mealprep-fixed-days", days: selectedFixedDays.length, qty: qty });
        }
        renderCart();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (cart.length > 0 && !window.confirm("Clear all items from your order summary?")) {
          return;
        }
        cart = [];
        clearWeeklySelectionError();
        renderCart();
      });
    }
    if (sendBtn && nameEl) {
      sendBtn.addEventListener("click", function (event) {
        if (cart.length === 0) {
          event.preventDefault();
          setStatusMessage("Add at least one item before sending your order.");
          return;
        }
        if (validateCoreFields()) return;
        event.preventDefault();
        if (nameEl && !(nameEl.value || "").trim()) nameEl.focus();
        else if (getSelectedOrderType() === "weekly" && startEl && !(startEl.value || "").trim()) startEl.focus();
        else if (areaEl && !(areaEl.value || "").trim()) areaEl.focus();
        trackEvent("order_send_blocked", { reason: "missing_required_fields" });
      });
      sendBtn.addEventListener("click", function () {
        if (sendBtn.href && sendBtn.href.indexOf("wa.me") !== -1 && cart.length > 0 && validateCoreFields()) {
          trackEvent("order_send_whatsapp_click", { items: cart.length });
        }
      });
    }

    document.addEventListener("ai:addToOrder", function (event) {
      var names = event && event.detail && event.detail.names;
      if (!Array.isArray(names) || names.length === 0) return;

      var added = 0;
      names.forEach(function (name) {
        if (getDishByName(name)) {
          cart.push({ type: "single", item: name, qty: 1 });
          added += 1;
        }
      });
      if (added === 0) return;

      if (singlePanel) singlePanel.hidden = false;
      if (weeklyPanel) weeklyPanel.hidden = true;
      var singleRadio = orderRoot.querySelector('input[name="orderType"][value="single"]');
      if (singleRadio) singleRadio.checked = true;

      renderCart();
      trackEvent("helper_items_merged_into_order", { added: added });
      orderRoot.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    renderCart();
  }

  /* Menu helper preference memory */
  var occasionEl = document.getElementById("ai-occasion");
  var budgetEl = document.getElementById("ai-budget");
  if (occasionEl) {
    var savedOccasion = safeGet(STORAGE_KEYS.occasion);
    if (savedOccasion) occasionEl.value = savedOccasion;
    occasionEl.addEventListener("change", function () {
      safeSet(STORAGE_KEYS.occasion, occasionEl.value);
    });
  }
  if (budgetEl) {
    var savedBudget = safeGet(STORAGE_KEYS.budget);
    if (savedBudget) budgetEl.value = savedBudget;
    budgetEl.addEventListener("change", function () {
      safeSet(STORAGE_KEYS.budget, budgetEl.value);
    });
  }

})();
