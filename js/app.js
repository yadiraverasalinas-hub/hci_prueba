/* ==========================================================================
   VOLTGO – Lógica interactiva Fase 2 (HTML5 + CSS3 + JS puro)
   Entidades y estados independientes:
   - driver.batteryStatus: "baja" | "optima"
   - reservation.status: "ninguna" | "activa" | "vencida" | "cancelada" | "completada"
   - swap.status: "sin_iniciar" | "pendiente_validacion" | "confirmado"
   - merchantModules[].status: "cargado" | "en_carga" | "reservado" | "falla_tecnica"
   - incidents[].status: "abierta" | "en_revision" | "resuelta"
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "voltgo_eb1_state_v1";
  const COMMISSION_PER_SWAP = 2.5;
  const RESERVATION_SECONDS = 15 * 60;

  const NAV_CONFIG = {
    conductor: [
      { id: "inicio", desktopLabel: "Inicio / Autonomía", mobileLabel: "Inicio", icon: "icon-battery-full" },
      { id: "estaciones", desktopLabel: "Mapa / Estaciones", mobileLabel: "Estaciones", icon: "icon-map-pin" },
      { id: "reserva", desktopLabel: "Reserva / Intercambio", mobileLabel: "Reserva", icon: "icon-qr" },
      { id: "historial", desktopLabel: "Historial / Suscripción", mobileLabel: "Historial", icon: "icon-history" }
    ],
    comercio: [
      { id: "comercio-dashboard", desktopLabel: "Dashboard", mobileLabel: "Dashboard", icon: "icon-dashboard" },
      { id: "comercio-modulos", desktopLabel: "Estado de Módulos", mobileLabel: "Módulos", icon: "icon-grid" },
      { id: "comercio-incidencias", desktopLabel: "Incidencias / Soporte", mobileLabel: "Incidencias", icon: "icon-wrench" },
      { id: "comercio-comisiones", desktopLabel: "Comisiones / Cuenta", mobileLabel: "Comisiones", icon: "icon-wallet" }
    ]
  };

  function createInitialState() {
    return {
      portal: "conductor",
      conductorView: "inicio",
      comercioView: "comercio-dashboard",
      stationSearch: "",
      stationFilter: "all",
      selectedStationId: "st-miraflores",
      stationErrorId: null,
      stationErrorMessage: "",
      moduleFilter: "all",
      driver: {
        motoId: "Moto VG-4092",
        batteryPercent: 16,
        autonomyKm: 9,
        batteryStatus: "baja",
        monthSwaps: 18
      },
      reservation: {
        status: "ninguna",
        stationId: null,
        stationName: "",
        stationAddress: "",
        moduleId: "",
        slotNumber: null,
        code: "",
        remainingSeconds: 0
      },
      swap: {
        status: "sin_iniciar",
        lastReceipt: null
      },
      stations: [
        {
          id: "st-miraflores",
          name: "Bodega San Martín",
          district: "Miraflores",
          address: "Av. José Pardo 412, Miraflores",
          cabinetId: "VG-M01",
          distanceKm: 0.45,
          distanceLabel: "450 m",
          etaMinutes: 2,
          schedule: "Abierta 24 horas",
          pinX: 37,
          pinY: 50,
          loaded: 4,
          charging: 3,
          fault: 1,
          nextReadyMinutes: 8,
          isMerchantSynced: true
        },
        {
          id: "st-surquillo",
          name: "Minimarket El Sol",
          district: "Surquillo",
          address: "Av. Angamos Este 1180, Surquillo",
          cabinetId: "VG-S02",
          distanceKm: 0.85,
          distanceLabel: "850 m",
          etaMinutes: 4,
          schedule: "06:00 – 23:00",
          pinX: 68,
          pinY: 42,
          loaded: 0,
          charging: 5,
          fault: 1,
          nextReadyMinutes: 18,
          isMerchantSynced: false
        },
        {
          id: "st-sanisidro",
          name: "Café Ruta Verde",
          district: "San Isidro",
          address: "Av. Petit Thouars 2840, San Isidro",
          cabinetId: "VG-I03",
          distanceKm: 1.2,
          distanceLabel: "1.2 km",
          etaMinutes: 5,
          schedule: "07:00 – 22:00",
          pinX: 22,
          pinY: 25,
          loaded: 2,
          charging: 4,
          fault: 0,
          nextReadyMinutes: 11,
          isMerchantSynced: false
        },
        {
          id: "st-barranco",
          name: "Taller Eléctrico Sur",
          district: "Barranco",
          address: "Av. Grau 690, Barranco",
          cabinetId: "VG-B04",
          distanceKm: 1.9,
          distanceLabel: "1.9 km",
          etaMinutes: 7,
          schedule: "06:30 – 23:00",
          pinX: 74,
          pinY: 74,
          loaded: 5,
          charging: 3,
          fault: 0,
          nextReadyMinutes: 6,
          isMerchantSynced: false
        }
      ],
      swapHistory: [
        {
          id: "SW-904",
          stationName: "Bodega San Martín",
          district: "Miraflores",
          dateLabel: "05/12/2026 · 19:40",
          durationSeconds: 54,
          code: "VG-3190",
          gainLabel: "18 % a 100 %"
        },
        {
          id: "SW-903",
          stationName: "Café Ruta Verde",
          district: "San Isidro",
          dateLabel: "04/12/2026 · 14:15",
          durationSeconds: 61,
          code: "VG-2745",
          gainLabel: "21 % a 100 %"
        },
        {
          id: "SW-902",
          stationName: "Taller Eléctrico Sur",
          district: "Barranco",
          dateLabel: "03/12/2026 · 10:05",
          durationSeconds: 49,
          code: "VG-1804",
          gainLabel: "15 % a 100 %"
        }
      ],
      merchant: {
        todaySwapsCount: 14,
        monthSwapsCount: 171,
        modules: [
          { id: "MOD-01", slot: 1, charge: 100, status: "cargado" },
          { id: "MOD-02", slot: 2, charge: 100, status: "cargado" },
          { id: "MOD-03", slot: 3, charge: 100, status: "cargado" },
          { id: "MOD-04", slot: 4, charge: 100, status: "cargado" },
          { id: "MOD-05", slot: 5, charge: 78, status: "en_carga" },
          { id: "MOD-06", slot: 6, charge: 52, status: "en_carga" },
          { id: "MOD-07", slot: 7, charge: 34, status: "en_carga" },
          { id: "MOD-08", slot: 8, charge: 0, status: "falla_tecnica" }
        ],
        todayActivity: [
          { driver: "Moto VG-2180", time: "11:42", duration: "52 s", moduleId: "MOD-02" },
          { driver: "Moto VG-5519", time: "10:18", duration: "64 s", moduleId: "MOD-01" },
          { driver: "Moto VG-1044", time: "09:05", duration: "47 s", moduleId: "MOD-03" }
        ],
        incidents: [
          {
            id: "INC-204",
            moduleId: "MOD-08",
            type: "Carga detenida",
            detail: "La ranura 8 no detecta contacto al insertar la batería.",
            dateLabel: "06/12/2026 · 08:30",
            status: "en_revision"
          }
        ]
      }
    };
  }

  let state = loadState();
  let timerInterval = null;

  function loadState() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.driver && Array.isArray(parsed.stations) && parsed.merchant) {
          return parsed;
        }
      }
    } catch (error) {
      // Continuar con estado inicial si localStorage no está disponible
    }
    return createInitialState();
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      // Ignorar fallo de persistencia en modo privado o restringido
    }
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function announce(message) {
    const region = document.getElementById("live-announcer");
    if (region) {
      region.textContent = "";
      window.setTimeout(function () {
        region.textContent = message;
      }, 30);
    }
  }

  function showToast(message) {
    const container = document.getElementById("toast-region");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.innerHTML =
      "<span>" + escapeHtml(message) + "</span>" +
      '<button type="button" class="btn btn--ghost btn--sm" aria-label="Cerrar aviso" style="color:#FFFFFF;min-height:36px;min-width:36px;padding:4px;">' +
      '<svg class="icon icon--sm" aria-hidden="true"><use href="#icon-x"></use></svg>' +
      "</button>";

    const closeBtn = toast.querySelector("button");
    closeBtn.addEventListener("click", function () {
      toast.remove();
    });

    container.appendChild(toast);
    announce(message);

    window.setTimeout(function () {
      if (toast.parentNode) {
        toast.remove();
      }
    }, 4500);
  }

  function formatTimer(seconds) {
    const safe = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  }

  function syncMerchantCountsToStation() {
    const syncedStation = state.stations.find(function (st) {
      return st.isMerchantSynced;
    });
    if (!syncedStation) return;

    syncedStation.loaded = state.merchant.modules.filter(function (m) {
      return m.status === "cargado";
    }).length;
    syncedStation.charging = state.merchant.modules.filter(function (m) {
      return m.status === "en_carga";
    }).length;
    syncedStation.fault = state.merchant.modules.filter(function (m) {
      return m.status === "falla_tecnica";
    }).length;
  }

  function generateSwapCode() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return "VG-" + num;
  }

  function startReservationTimer() {
    stopReservationTimer();
    if (state.reservation.status !== "activa") return;

    timerInterval = window.setInterval(function () {
      if (state.reservation.status !== "activa") {
        stopReservationTimer();
        return;
      }
      state.reservation.remainingSeconds -= 1;
      if (state.reservation.remainingSeconds <= 0) {
        expireActiveReservation();
        return;
      }
      saveState();
      updateTimerDisplays();
    }, 1000);
  }

  function stopReservationTimer() {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function updateTimerDisplays() {
    const formatted = formatTimer(state.reservation.remainingSeconds);
    const mainTimer = document.getElementById("reservation-timer-value");
    if (mainTimer) mainTimer.textContent = formatted;
    const stripTimer = document.getElementById("strip-timer-value");
    if (stripTimer) stripTimer.textContent = formatted;
  }

  function releaseReservedModule() {
    const station = state.stations.find(function (s) {
      return s.id === state.reservation.stationId;
    });
    if (!station) return;

    if (station.isMerchantSynced) {
      const mod = state.merchant.modules.find(function (m) {
        return m.id === state.reservation.moduleId && m.status === "reservado";
      });
      if (mod) {
        mod.status = "cargado";
      }
      syncMerchantCountsToStation();
    } else {
      station.loaded += 1;
    }
  }

  function expireActiveReservation() {
    stopReservationTimer();
    releaseReservedModule();
    state.reservation.status = "vencida";
    state.reservation.remainingSeconds = 0;
    state.swap.status = "sin_iniciar";
    saveState();
    renderAll();
    showToast("El tiempo de tu reserva venció y el módulo volvió a quedar disponible.");
  }

  function cancelActiveReservation() {
    stopReservationTimer();
    releaseReservedModule();
    state.reservation = {
      status: "cancelada",
      stationId: null,
      stationName: "",
      stationAddress: "",
      moduleId: "",
      slotNumber: null,
      code: "",
      remainingSeconds: 0
    };
    state.swap.status = "sin_iniciar";
    saveState();
    renderAll();
    showToast("Reserva cancelada. El módulo quedó liberado en la estación.");
  }

  /* ========================================================================
     Navegación y Cambio de Portal
     ======================================================================== */
  function setPortal(portal) {
    state.portal = portal === "comercio" ? "comercio" : "conductor";
    saveState();
    renderAll();
    const main = document.getElementById("main-content");
    if (main) main.focus({ preventScroll: true });
    announce("Cambiado a vista " + (state.portal === "conductor" ? "App Móvil Conductor" : "Plataforma Web Comercio Aliado"));
  }

  function setView(viewId) {
    if (state.portal === "conductor") {
      state.conductorView = viewId;
    } else {
      state.comercioView = viewId;
    }
    state.stationErrorId = null;
    state.stationErrorMessage = "";
    saveState();
    renderAll();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function renderNavigation() {
    const items = NAV_CONFIG[state.portal];
    const activeView = state.portal === "conductor" ? state.conductorView : state.comercioView;

    const subtitle = document.getElementById("header-role-subtitle");
    if (subtitle) {
      subtitle.textContent = state.portal === "conductor" ? "App Móvil · Conductor" : "Web · Comercio Aliado";
    }

    document.querySelectorAll("[data-portal-switch]").forEach(function (btn) {
      const isCurrent = btn.getAttribute("data-portal-switch") === state.portal;
      btn.classList.toggle("is-active", isCurrent);
      btn.setAttribute("aria-pressed", String(isCurrent));
    });

    const desktopNav = document.getElementById("desktop-nav");
    if (desktopNav) {
      desktopNav.innerHTML = items
        .map(function (item) {
          const isCurrent = item.id === activeView;
          return (
            '<button type="button" class="desktop-nav-btn" data-nav-view="' + item.id + '"' +
            (isCurrent ? ' aria-current="page"' : "") +
            ">" +
            '<svg class="icon icon--sm" aria-hidden="true"><use href="#' + item.icon + '"></use></svg>' +
            "<span>" + escapeHtml(item.desktopLabel) + "</span>" +
            "</button>"
          );
        })
        .join("");
    }

    const bottomNav = document.getElementById("bottom-nav");
    if (bottomNav) {
      bottomNav.innerHTML = items
        .map(function (item) {
          const isCurrent = item.id === activeView;
          return (
            '<button type="button" class="bottom-nav-btn" data-nav-view="' + item.id + '" aria-label="' + escapeHtml(item.desktopLabel) + '"' +
            (isCurrent ? ' aria-current="page"' : "") +
            ">" +
            '<svg class="icon" aria-hidden="true"><use href="#' + item.icon + '"></use></svg>' +
            "<span>" + escapeHtml(item.mobileLabel) + "</span>" +
            "</button>"
          );
        })
        .join("");
    }

    document.getElementById("portal-conductor").hidden = state.portal !== "conductor";
    document.getElementById("portal-comercio").hidden = state.portal !== "comercio";

    document.querySelectorAll(".app-view").forEach(function (sec) {
      sec.hidden = true;
      sec.classList.remove("is-active");
    });

    const targetSection = document.getElementById("view-" + activeView);
    if (targetSection) {
      targetSection.hidden = false;
      targetSection.classList.add("is-active");
    }
  }

  /* ========================================================================
     Render: Conductor – Inicio / Autonomía
     ======================================================================== */
  function renderInicio() {
    const isLow = state.driver.batteryStatus === "baja";
    const alertBanner = document.getElementById("battery-alert-banner");
    const badge = document.getElementById("battery-status-badge");
    const heroIcon = document.getElementById("battery-hero-icon");
    const percentVal = document.getElementById("battery-percent-value");
    const autonomyVal = document.getElementById("battery-autonomy-value");
    const progressBar = document.getElementById("battery-progressbar");
    const progressFill = document.getElementById("battery-progress-fill");
    const recText = document.getElementById("battery-recommendation");

    if (isLow) {
      alertBanner.className = "alert-banner alert-banner--warning";
      alertBanner.setAttribute("role", "alert");
      alertBanner.innerHTML =
        '<svg class="icon icon--lg" aria-hidden="true"><use href="#icon-alert-triangle"></use></svg>' +
        '<div>' +
        '<p class="alert-title">Alerta de batería baja (' + state.driver.batteryPercent + ' %)</p>' +
        '<p class="alert-body">Te quedan aproximadamente ' + state.driver.autonomyKm + ' km de autonomía. Busca una estación cercana con módulos cargados para continuar tu jornada sin esperas.</p>' +
        "</div>";

      badge.className = "badge badge--warning";
      badge.textContent = "Batería baja";
      heroIcon.innerHTML = '<use href="#icon-battery-low"></use>';
      heroIcon.style.color = "#92400E";
      progressFill.className = "progress-fill progress-fill--warning";
      recText.textContent = "Evita una parada de 4 a 6 horas por recarga lenta. Cambia tu batería en menos de 90 segundos en un comercio aliado.";
    } else {
      alertBanner.className = "alert-banner alert-banner--success";
      alertBanner.setAttribute("role", "status");
      alertBanner.innerHTML =
        '<svg class="icon icon--lg" aria-hidden="true"><use href="#icon-check-circle"></use></svg>' +
        '<div>' +
        '<p class="alert-title">Autonomía completa disponible (' + state.driver.batteryPercent + ' %)</p>' +
        '<p class="alert-body">Tu batería recién intercambiada te brinda ' + state.driver.autonomyKm + ' km de recorrido estimado en ciudad.</p>' +
        "</div>";

      badge.className = "badge badge--success";
      badge.textContent = "Carga óptima";
      heroIcon.innerHTML = '<use href="#icon-battery-full"></use>';
      heroIcon.style.color = "#0B7A24";
      progressFill.className = "progress-fill progress-fill--success";
      recText.textContent = "Tu moto está lista para continuar repartiendo. Puedes consultar estaciones cercanas o revisar tu historial de intercambios.";
    }

    percentVal.textContent = state.driver.batteryPercent + " %";
    autonomyVal.textContent = state.driver.autonomyKm + " km restantes";
    progressBar.setAttribute("aria-valuenow", String(state.driver.batteryPercent));
    progressFill.style.width = state.driver.batteryPercent + "%";

    // Banner de reserva activa en Inicio
    const strip = document.getElementById("active-reservation-strip");
    if (state.reservation.status === "activa") {
      strip.hidden = false;
      strip.innerHTML =
        '<div>' +
        '<p class="alert-title">Reserva activa en ' + escapeHtml(state.reservation.stationName) + "</p>" +
        '<p class="alert-body">Módulo ' + escapeHtml(state.reservation.moduleId) + ' · Código <strong>' + escapeHtml(state.reservation.code) + '</strong> · Tiempo restante: <strong id="strip-timer-value">' + formatTimer(state.reservation.remainingSeconds) + "</strong></p>" +
        "</div>" +
        '<button type="button" class="btn btn--primary btn--sm" id="btn-strip-goto-reserva">Validar intercambio</button>';
      document.getElementById("btn-strip-goto-reserva").addEventListener("click", function () {
        setView("reserva");
      });
    } else {
      strip.hidden = true;
      strip.innerHTML = "";
    }

    // Estación más cercana con disponibilidad
    const nearestAvailable = state.stations
      .filter(function (s) {
        return s.loaded > 0;
      })
      .sort(function (a, b) {
        return a.distanceKm - b.distanceKm;
      })[0];

    const nearestBadge = document.getElementById("nearest-station-badge");
    const nearestSummary = document.getElementById("nearest-station-summary");

    if (nearestAvailable) {
      nearestBadge.className = "badge badge--success";
      nearestBadge.textContent = nearestAvailable.loaded + (nearestAvailable.loaded === 1 ? " cargado" : " cargados");
      nearestSummary.innerHTML =
        '<p class="nearest-name">' + escapeHtml(nearestAvailable.name) + "</p>" +
        '<p class="helper-text">' + escapeHtml(nearestAvailable.address) + "</p>" +
        '<div class="nearest-meta">' +
        "<span>Distancia: <strong>" + escapeHtml(nearestAvailable.distanceLabel) + "</strong></span>" +
        "<span>Llegada: <strong>" + nearestAvailable.etaMinutes + " min</strong></span>" +
        "<span>Horario: <strong>" + escapeHtml(nearestAvailable.schedule) + "</strong></span>" +
        "</div>";
      document.getElementById("btn-quick-nearest").setAttribute("data-quick-station-id", nearestAvailable.id);
    } else {
      nearestBadge.className = "badge badge--error";
      nearestBadge.textContent = "0 disponibles";
      nearestSummary.innerHTML = '<p class="helper-text">No hay estaciones con módulos cargados en este momento. Revisa el mapa para ver el tiempo estimado de próxima carga.</p>';
    }
  }

  /* ========================================================================
     Render: Conductor – Mapa / Estaciones
     ======================================================================== */
  function getFilteredStations() {
    const query = state.stationSearch.trim().toLowerCase();
    return state.stations.filter(function (st) {
      const matchesText =
        !query ||
        st.name.toLowerCase().includes(query) ||
        st.district.toLowerCase().includes(query) ||
        st.address.toLowerCase().includes(query);

      if (!matchesText) return false;
      if (state.stationFilter === "available") return st.loaded > 0;
      if (state.stationFilter === "nearby") return st.distanceKm < 1.0;
      return true;
    });
  }

  function renderEstaciones() {
    const filtered = getFilteredStations();
    const countPill = document.getElementById("stations-count-pill");
    if (countPill) {
      countPill.textContent = filtered.length + (filtered.length === 1 ? " estación visible" : " estaciones visibles");
    }

    const searchInput = document.getElementById("station-search");
    if (searchInput && searchInput.value !== state.stationSearch) {
      searchInput.value = state.stationSearch;
    }

    document.querySelectorAll("[data-station-filter]").forEach(function (chip) {
      const active = chip.getAttribute("data-station-filter") === state.stationFilter;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });

    // Pines en el mapa
    const pinsLayer = document.getElementById("map-pins-layer");
    pinsLayer.innerHTML = filtered
      .map(function (st) {
        const isAvailable = st.loaded > 0;
        const isSelected = st.id === state.selectedStationId;
        return (
          '<button type="button" class="map-pin ' +
          (isAvailable ? "map-pin--available" : "map-pin--empty") +
          (isSelected ? " is-selected" : "") +
          '" style="left:' + st.pinX + "%; top:" + st.pinY + '%;" data-select-station="' + st.id + '"' +
          ' aria-label="' + escapeHtml(st.name) + ", " + st.loaded + ' módulos cargados">' +
          '<svg class="icon icon--sm" aria-hidden="true"><use href="#icon-bolt"></use></svg>' +
          "<span>" + st.loaded + "</span>" +
          "</button>"
        );
      })
      .join("");

    // Lista de estaciones
    const listContainer = document.getElementById("station-list");
    if (filtered.length === 0) {
      listContainer.innerHTML =
        '<div class="card empty-state">' +
        '<svg class="icon icon--xl icon--primary" aria-hidden="true"><use href="#icon-search"></use></svg>' +
        '<p class="card-title">Sin estaciones para ese filtro</p>' +
        '<p class="helper-text">Prueba limpiando el texto de búsqueda o cambiando el filtro de disponibilidad.</p>' +
        '<button type="button" class="btn btn--secondary btn--sm" id="btn-reset-station-filters">Mostrar todas las estaciones</button>' +
        "</div>";
      const resetBtn = document.getElementById("btn-reset-station-filters");
      if (resetBtn) {
        resetBtn.addEventListener("click", function () {
          state.stationSearch = "";
          state.stationFilter = "all";
          saveState();
          renderEstaciones();
        });
      }
    } else {
      listContainer.innerHTML = filtered
        .map(function (st) {
          const isAvailable = st.loaded > 0;
          const isSelected = st.id === state.selectedStationId;
          return (
            '<article class="station-card' + (isSelected ? " is-selected" : "") + '">' +
            '<div class="station-card-top">' +
            "<div>" +
            '<h2 class="station-name">' + escapeHtml(st.name) + "</h2>" +
            '<p class="helper-text">' + escapeHtml(st.address) + "</p>" +
            "</div>" +
            '<span class="badge ' + (isAvailable ? "badge--success" : "badge--error") + '">' +
            (isAvailable ? st.loaded + " disponibles" : "Sin módulos") +
            "</span>" +
            "</div>" +
            '<div class="station-meta-row">' +
            "<span>Distancia: <strong>" + escapeHtml(st.distanceLabel) + "</strong></span>" +
            "<span>Tiempo: <strong>" + st.etaMinutes + " min</strong></span>" +
            "<span>En carga: <strong>" + st.charging + "</strong></span>" +
            "</div>" +
            '<button type="button" class="btn ' + (isSelected ? "btn--primary" : "btn--secondary") + ' btn--sm" data-select-station="' + st.id + '">' +
            (isSelected ? "Ficha seleccionada" : "Ver ficha de estación") +
            "</button>" +
            "</article>"
          );
        })
        .join("");
    }

    renderStationDetail();
  }

  function renderStationDetail() {
    const panel = document.getElementById("station-detail-panel");
    const st = state.stations.find(function (item) {
      return item.id === state.selectedStationId;
    }) || state.stations[0];

    if (!st) return;

    const isAvailable = st.loaded > 0;
    const alternative = state.stations
      .filter(function (s) {
        return s.loaded > 0 && s.id !== st.id;
      })
      .sort(function (a, b) {
        return a.distanceKm - b.distanceKm;
      })[0];

    const hasInlineError = state.stationErrorId === st.id && Boolean(state.stationErrorMessage);

    let alertHtml = "";
    if (!isAvailable) {
      alertHtml =
        '<div class="alert-banner alert-banner--error" role="alert">' +
        '<svg class="icon icon--lg" aria-hidden="true"><use href="#icon-alert-triangle"></use></svg>' +
        "<div>" +
        '<p class="alert-title">Estación sin módulos cargados disponibles</p>' +
        '<p class="alert-body">' +
        (hasInlineError
          ? escapeHtml(state.stationErrorMessage)
          : "Actualmente hay 0 baterías al 100 % en este gabinete. La próxima batería terminará su carga en " + st.nextReadyMinutes + " minutos.") +
        "</p>" +
        "</div>" +
        "</div>";
    } else if (hasInlineError) {
      alertHtml =
        '<div class="alert-banner alert-banner--warning" role="alert">' +
        '<svg class="icon icon--lg" aria-hidden="true"><use href="#icon-alert-triangle"></use></svg>' +
        "<div>" +
        '<p class="alert-title">No se pudo crear una nueva reserva</p>' +
        '<p class="alert-body">' + escapeHtml(state.stationErrorMessage) + "</p>" +
        "</div>" +
        "</div>";
    }

    panel.innerHTML =
      '<div class="card-head">' +
      "<div>" +
      '<p class="eyebrow">Ficha de estación · ' + escapeHtml(st.cabinetId) + "</p>" +
      '<h2 id="station-detail-heading" class="card-title">' + escapeHtml(st.name) + "</h2>" +
      "</div>" +
      '<span class="badge ' + (isAvailable ? "badge--success" : "badge--error") + '">' +
      (isAvailable ? "Disponible" : "Sin módulos") +
      "</span>" +
      "</div>" +
      '<p class="helper-text">' + escapeHtml(st.address) + " · " + escapeHtml(st.schedule) + "</p>" +
      '<div class="detail-metrics">' +
      '<div class="mini-metric"><span class="mini-metric-value">' + st.loaded + '</span><span class="mini-metric-label">Cargados</span></div>' +
      '<div class="mini-metric"><span class="mini-metric-value">' + st.charging + '</span><span class="mini-metric-label">En carga</span></div>' +
      '<div class="mini-metric"><span class="mini-metric-value">' + st.fault + '</span><span class="mini-metric-label">Falla técnica</span></div>' +
      "</div>" +
      alertHtml +
      '<p class="helper-text">Batería compatible: <strong>VOLTGO LFP 48V (100 % · 62 km)</strong> · Intercambio estimado: <strong>&lt; 90 segundos</strong>.</p>' +
      '<div class="card-actions card-actions--stack">' +
      '<button type="button" class="btn ' + (isAvailable ? "btn--primary" : "btn--danger-outline") + ' btn--lg btn--block" id="btn-reserve-module" data-station-id="' + st.id + '">' +
      '<svg class="icon" aria-hidden="true"><use href="#icon-bolt"></use></svg>' +
      "<span>Reservar módulo cargado</span>" +
      "</button>" +
      (!isAvailable && alternative
        ? '<button type="button" class="btn btn--secondary btn--block" id="btn-switch-alternative" data-alt-station="' + alternative.id + '">' +
          "<span>Cambiar a " + escapeHtml(alternative.name) + " (" + alternative.loaded + " disponibles · " + escapeHtml(alternative.distanceLabel) + ")</span>" +
          "</button>"
        : "") +
      (state.reservation.status === "activa"
        ? '<button type="button" class="btn btn--secondary btn--block" id="btn-goto-active-res">Ir a mi reserva activa</button>'
        : "") +
      "</div>";

    const reserveBtn = document.getElementById("btn-reserve-module");
    if (reserveBtn) {
      reserveBtn.addEventListener("click", function () {
        handleReserveStation(st.id);
      });
    }

    const altBtn = document.getElementById("btn-switch-alternative");
    if (altBtn) {
      altBtn.addEventListener("click", function () {
        state.selectedStationId = altBtn.getAttribute("data-alt-station");
        state.stationErrorId = null;
        state.stationErrorMessage = "";
        saveState();
        renderEstaciones();
        showToast("Estación cambiada a " + alternative.name + " con módulos disponibles.");
      });
    }

    const gotoActiveBtn = document.getElementById("btn-goto-active-res");
    if (gotoActiveBtn) {
      gotoActiveBtn.addEventListener("click", function () {
        setView("reserva");
      });
    }
  }

  function handleReserveStation(stationId) {
    const st = state.stations.find(function (item) {
      return item.id === stationId;
    });
    if (!st) return;

    // Regla 1: estación sin módulos disponibles (validación obligatoria del caso)
    if (st.loaded <= 0) {
      state.stationErrorId = st.id;
      state.stationErrorMessage =
        "No es posible reservar en " + st.name + " porque no cuenta con módulos cargados (0 disponibles). Selecciona una estación cercana con disponibilidad o espera " + st.nextReadyMinutes + " min.";
      saveState();
      renderStationDetail();
      announce("Error de validación: estación sin módulos disponibles.");
      return;
    }

    // Regla 2: impedir reserva duplicada si ya existe una reserva activa
    if (state.reservation.status === "activa") {
      state.stationErrorId = st.id;
      state.stationErrorMessage =
        "Ya tienes una reserva activa en " + state.reservation.stationName + " (código " + state.reservation.code + "). Valida o cancela tu reserva actual antes de crear otra.";
      saveState();
      renderStationDetail();
      announce("Ya existe una reserva activa.");
      return;
    }

    // Asignar módulo cargado y actualizar estado independiente
    let assignedModuleId = "MOD-0" + Math.min(8, st.loaded);
    let assignedSlot = Math.min(8, st.loaded);

    if (st.isMerchantSynced) {
      const availableMod = state.merchant.modules.find(function (m) {
        return m.status === "cargado";
      });
      if (availableMod) {
        availableMod.status = "reservado";
        assignedModuleId = availableMod.id;
        assignedSlot = availableMod.slot;
      }
      syncMerchantCountsToStation();
    } else {
      st.loaded -= 1;
    }

    const code = generateSwapCode();
    state.stationErrorId = null;
    state.stationErrorMessage = "";
    state.reservation = {
      status: "activa",
      stationId: st.id,
      stationName: st.name,
      stationAddress: st.address,
      moduleId: assignedModuleId,
      slotNumber: assignedSlot,
      code: code,
      remainingSeconds: RESERVATION_SECONDS
    };
    state.swap.status = "pendiente_validacion";
    state.conductorView = "reserva";

    saveState();
    startReservationTimer();
    renderAll();
    showToast("Módulo " + assignedModuleId + " reservado en " + st.name + ". Tienes 15 minutos para validar el intercambio.");
  }

  /* ========================================================================
     Render: Conductor – Reserva / Intercambio
     ======================================================================== */
  function buildInlineQrSvg(code) {
    // QR esquemático determinista en SVG sin dependencias remotas
    return (
      '<svg width="136" height="136" viewBox="0 0 136 136" role="img" aria-label="Código QR de validación ' + escapeHtml(code) + '">' +
      '<rect width="136" height="136" rx="10" fill="#FFFFFF" stroke="#CFE3CC" stroke-width="2"/>' +
      '<g fill="#14301A">' +
      '<rect x="14" y="14" width="32" height="32" rx="3"/><rect x="20" y="20" width="20" height="20" fill="#FFFFFF"/><rect x="25" y="25" width="10" height="10"/>' +
      '<rect x="90" y="14" width="32" height="32" rx="3"/><rect x="96" y="20" width="20" height="20" fill="#FFFFFF"/><rect x="101" y="25" width="10" height="10"/>' +
      '<rect x="14" y="90" width="32" height="32" rx="3"/><rect x="20" y="96" width="20" height="20" fill="#FFFFFF"/><rect x="25" y="101" width="10" height="10"/>' +
      '<rect x="56" y="18" width="8" height="8"/><rect x="70" y="18" width="8" height="16"/><rect x="56" y="34" width="16" height="8"/>' +
      '<rect x="18" y="58" width="16" height="8"/><rect x="42" y="54" width="12" height="12"/><rect x="62" y="54" width="14" height="14"/>' +
      '<rect x="84" y="58" width="12" height="8"/><rect x="104" y="54" width="16" height="12"/><rect x="56" y="76" width="8" height="18"/>' +
      '<rect x="72" y="76" width="14" height="8"/><rect x="94" y="76" width="10" height="14"/><rect x="112" y="78" width="10" height="10"/>' +
      '<rect x="56" y="102" width="16" height="16"/><rect x="80" y="98" width="12" height="10"/><rect x="100" y="100" width="20" height="20"/>' +
      '<rect x="80" y="114" width="14" height="8"/>' +
      "</g>" +
      "</svg>"
    );
  }

  function renderReserva() {
    const badgesContainer = document.getElementById("reservation-state-badges");
    const content = document.getElementById("reservation-content");

    const resLabels = {
      ninguna: { text: "Reserva: Sin reserva", cls: "status-pill--neutral" },
      activa: { text: "Reserva: Activa", cls: "badge--warning" },
      vencida: { text: "Reserva: Vencida", cls: "badge--error" },
      cancelada: { text: "Reserva: Cancelada", cls: "status-pill--neutral" },
      completada: { text: "Reserva: Completada", cls: "badge--success" }
    };

    const swapLabels = {
      sin_iniciar: { text: "Intercambio: Sin iniciar", cls: "status-pill--neutral" },
      pendiente_validacion: { text: "Intercambio: Pendiente QR", cls: "badge--warning" },
      confirmado: { text: "Intercambio: Confirmado", cls: "badge--success" }
    };

    const rBadge = resLabels[state.reservation.status] || resLabels.ninguna;
    const sBadge = swapLabels[state.swap.status] || swapLabels.sin_iniciar;

    badgesContainer.innerHTML =
      '<span class="badge ' + rBadge.cls + '">' + escapeHtml(rBadge.text) + "</span>" +
      '<span class="badge ' + sBadge.cls + '">' + escapeHtml(sBadge.text) + "</span>";

    // Sub-estado: Confirmación de intercambio exitoso
    if (state.swap.status === "confirmado" && state.swap.lastReceipt) {
      const rec = state.swap.lastReceipt;
      content.innerHTML =
        '<article class="card card--elevated confirmation-card" role="status" aria-live="polite">' +
        '<div class="confirmation-hero">' +
        '<span class="confirmation-icon"><svg class="icon icon--lg" aria-hidden="true"><use href="#icon-check-circle"></use></svg></span>' +
        '<h2 class="view-title" style="font-size:1.5rem;">Intercambio confirmado con éxito</h2>' +
        '<p class="helper-text">Tu batería descargada quedó cargando en el gabinete y ya cuentas con autonomía completa para continuar tu ruta.</p>' +
        "</div>" +
        '<dl class="info-list">' +
        '<div class="info-row"><dt>Estación aliada</dt><dd>' + escapeHtml(rec.stationName) + "</dd></div>" +
        '<div class="info-row"><dt>Módulo entregado</dt><dd>' + escapeHtml(rec.moduleId) + " · 100 % (62 km)</dd></div>" +
        '<div class="info-row"><dt>Código validado</dt><dd>' + escapeHtml(rec.code) + "</dd></div>" +
        '<div class="info-row"><dt>Tiempo físico de intercambio</dt><dd>' + rec.durationSeconds + " segundos (cumple meta &lt; 90 s)</dd></div>" +
        '<div class="info-row"><dt>Fecha y hora</dt><dd>' + escapeHtml(rec.dateLabel) + "</dd></div>" +
        "</dl>" +
        '<div class="card-actions">' +
        '<button type="button" class="btn btn--primary" id="btn-confirm-go-inicio">Ver mi autonomía actualizada</button>' +
        '<button type="button" class="btn btn--secondary" id="btn-confirm-go-history">Ver historial de intercambios</button>' +
        "</div>" +
        "</article>";

      document.getElementById("btn-confirm-go-inicio").addEventListener("click", function () {
        setView("inicio");
      });
      document.getElementById("btn-confirm-go-history").addEventListener("click", function () {
        setView("historial");
      });
      return;
    }

    // Sub-estado: Reserva vencida
    if (state.reservation.status === "vencida") {
      content.innerHTML =
        '<article class="card card--elevated">' +
        '<div class="alert-banner alert-banner--error" role="alert">' +
        '<svg class="icon icon--lg" aria-hidden="true"><use href="#icon-alert-triangle"></use></svg>' +
        "<div>" +
        '<p class="alert-title">Tu reserva expiró por límite de tiempo</p>' +
        '<p class="alert-body">Superaste el plazo de 15 minutos en ' + escapeHtml(state.reservation.stationName) + '. El módulo reservado fue liberado automáticamente para otros conductores.</p>' +
        "</div>" +
        "</div>" +
        '<div class="card-actions">' +
        '<button type="button" class="btn btn--primary" id="btn-expired-go-stations">Buscar estación cercana</button>' +
        "</div>" +
        "</article>";
      document.getElementById("btn-expired-go-stations").addEventListener("click", function () {
        setView("estaciones");
      });
      return;
    }

    // Sub-estado: Reserva activa con temporizador y validación por QR / código
    if (state.reservation.status === "activa") {
      const res = state.reservation;
      content.innerHTML =
        '<div class="reservation-grid">' +
        '<article class="card card--elevated">' +
        '<div class="card-head">' +
        '<h2 class="card-title">Módulo reservado</h2>' +
        '<span class="badge badge--success">100 % cargado</span>' +
        "</div>" +
        '<dl class="info-list">' +
        '<div class="info-row"><dt>Estación</dt><dd>' + escapeHtml(res.stationName) + "</dd></div>" +
        '<div class="info-row"><dt>Dirección</dt><dd>' + escapeHtml(res.stationAddress) + "</dd></div>" +
        '<div class="info-row"><dt>Módulo y ranura</dt><dd>' + escapeHtml(res.moduleId) + " · Ranura " + res.slotNumber + "</dd></div>" +
        "</dl>" +
        '<div class="timer-box" aria-live="off">' +
        "<div>" +
        '<p class="range-label">Temporizador de reserva</p>' +
        '<p class="helper-text">Acércate al gabinete antes de que llegue a 00:00</p>' +
        "</div>" +
        '<p class="timer-value" id="reservation-timer-value">' + formatTimer(res.remainingSeconds) + "</p>" +
        "</div>" +
        '<div class="card-actions">' +
        '<button type="button" class="btn btn--danger-outline btn--sm" id="btn-cancel-reservation">Cancelar reserva</button>' +
        '<button type="button" class="btn btn--ghost btn--sm" id="btn-simulate-expire">Simular vencimiento (demo)</button>' +
        "</div>" +
        "</article>" +

        '<article class="card card--elevated">' +
        '<div class="card-head">' +
        '<h2 class="card-title">Validación por QR / código</h2>' +
        '<svg class="icon icon--primary" aria-hidden="true"><use href="#icon-qr"></use></svg>' +
        "</div>" +
        '<div class="qr-panel">' +
        buildInlineQrSvg(res.code) +
        '<p class="helper-text">Código de tu reserva activa</p>' +
        '<p class="qr-code-text">' + escapeHtml(res.code) + "</p>" +
        '<button type="button" class="btn btn--secondary btn--sm" id="btn-fill-qr">Simular escaneo QR</button>' +
        "</div>" +
        '<form id="swap-validation-form" class="stacked-form" novalidate>' +
        '<div class="form-field">' +
        '<label for="swap-code-input" class="field-label">Código de validación del gabinete</label>' +
        '<input id="swap-code-input" class="text-input" type="text" autocomplete="off" placeholder="Ingresa ' + escapeHtml(res.code) + '" aria-describedby="swap-code-help swap-code-error">' +
        '<p id="swap-code-help" class="helper-text">Escanea el QR o escribe el código de tu reserva para abrir la ranura y confirmar el intercambio.</p>' +
        '<p id="swap-code-error" class="field-error" role="alert"></p>' +
        "</div>" +
        '<button type="submit" class="btn btn--primary btn--lg btn--block">' +
        '<svg class="icon" aria-hidden="true"><use href="#icon-check-circle"></use></svg>' +
        "<span>Confirmar intercambio</span>" +
        "</button>" +
        "</form>" +
        "</article>" +
        "</div>";

      document.getElementById("btn-cancel-reservation").addEventListener("click", cancelActiveReservation);
      document.getElementById("btn-simulate-expire").addEventListener("click", expireActiveReservation);

      document.getElementById("btn-fill-qr").addEventListener("click", function () {
        const input = document.getElementById("swap-code-input");
        const errorEl = document.getElementById("swap-code-error");
        input.value = res.code;
        input.setAttribute("aria-invalid", "false");
        errorEl.textContent = "";
        input.focus();
        announce("Código QR escaneado: " + res.code + ". Ahora puedes confirmar el intercambio.");
      });

      document.getElementById("swap-validation-form").addEventListener("submit", function (event) {
        event.preventDefault();
        handleConfirmSwap();
      });
      return;
    }

    // Sub-estado: Sin reserva activa (o cancelada)
    content.innerHTML =
      '<article class="card empty-state">' +
      '<svg class="icon icon--xl icon--primary" aria-hidden="true"><use href="#icon-qr"></use></svg>' +
      '<h2 class="card-title">No tienes una reserva activa</h2>' +
      '<p class="helper-text">Selecciona una estación cercana con módulos cargados en Mapa / Estaciones para apartar tu batería por 15 minutos.</p>' +
      '<button type="button" class="btn btn--primary" id="btn-empty-go-stations">Buscar estación cercana</button>' +
      "</article>";

    document.getElementById("btn-empty-go-stations").addEventListener("click", function () {
      setView("estaciones");
    });
  }

  function handleConfirmSwap() {
    const input = document.getElementById("swap-code-input");
    const errorEl = document.getElementById("swap-code-error");
    if (!input || !errorEl) return;

    const entered = input.value.trim().toUpperCase();
    const expected = state.reservation.code.toUpperCase();

    if (!entered) {
      input.setAttribute("aria-invalid", "true");
      errorEl.textContent = "Ingresa el código de validación (por ejemplo, " + expected + ") o presiona Simular escaneo QR.";
      input.focus();
      return;
    }

    if (entered !== expected) {
      input.setAttribute("aria-invalid", "true");
      errorEl.textContent = "El código ingresado no coincide con tu reserva activa (" + expected + "). Verifica los 4 dígitos e inténtalo nuevamente.";
      input.focus();
      return;
    }

    input.setAttribute("aria-invalid", "false");
    errorEl.textContent = "";
    stopReservationTimer();

    const prevBattery = state.driver.batteryPercent;
    const swapDuration = 48;
    const nowLabel = "06/12/2026 · 12:48";

    const st = state.stations.find(function (s) {
      return s.id === state.reservation.stationId;
    });

    // Actualizar gabinete y comercio aliado si aplica
    if (st && st.isMerchantSynced) {
      const mod = state.merchant.modules.find(function (m) {
        return m.id === state.reservation.moduleId;
      });
      if (mod) {
        mod.status = "en_carga";
        mod.charge = prevBattery;
      }
      state.merchant.todaySwapsCount += 1;
      state.merchant.monthSwapsCount += 1;
      state.merchant.todayActivity.unshift({
        driver: state.driver.motoId,
        time: "12:48",
        duration: swapDuration + " s",
        moduleId: state.reservation.moduleId
      });
      syncMerchantCountsToStation();
    } else if (st) {
      st.charging += 1;
    }

    // Actualizar estado del conductor y estados independientes de reserva e intercambio
    state.driver.batteryPercent = 100;
    state.driver.autonomyKm = 62;
    state.driver.batteryStatus = "optima";
    state.driver.monthSwaps += 1;

    const receipt = {
      id: "SW-" + (905 + state.swapHistory.length),
      stationName: state.reservation.stationName,
      district: st ? st.district : "Lima",
      moduleId: state.reservation.moduleId,
      code: state.reservation.code,
      durationSeconds: swapDuration,
      dateLabel: nowLabel,
      gainLabel: prevBattery + " % a 100 %"
    };

    state.swapHistory.unshift(receipt);
    state.reservation.status = "completada";
    state.reservation.remainingSeconds = 0;
    state.swap.status = "confirmado";
    state.swap.lastReceipt = receipt;

    saveState();
    renderAll();
    showToast("Intercambio confirmado en " + swapDuration + " segundos. Batería al 100 %.");
  }

  /* ========================================================================
     Render: Conductor – Historial / Suscripción
     ======================================================================== */
  function renderHistorial() {
    document.getElementById("driver-month-swaps").textContent = String(state.driver.monthSwaps);
    document.getElementById("history-total-label").textContent = state.swapHistory.length + " registros recientes";

    const list = document.getElementById("swap-history-list");
    list.innerHTML = state.swapHistory
      .map(function (item) {
        return (
          '<li class="history-item">' +
          "<div>" +
          '<p class="history-title">' + escapeHtml(item.stationName) + " (" + escapeHtml(item.district) + ")</p>" +
          '<p class="helper-text">' + escapeHtml(item.dateLabel) + " · Código " + escapeHtml(item.code) + " · " + escapeHtml(item.gainLabel) + "</p>" +
          "</div>" +
          '<div class="history-meta">' +
          '<span class="badge badge--success">' + item.durationSeconds + " s</span>" +
          "</div>" +
          "</li>"
        );
      })
      .join("");
  }

  /* ========================================================================
     Render: Comercio Aliado (IA Web)
     ======================================================================== */
  function renderComercio() {
    syncMerchantCountsToStation();
    const mods = state.merchant.modules;
    const loaded = mods.filter(function (m) { return m.status === "cargado"; }).length;
    const charging = mods.filter(function (m) { return m.status === "en_carga"; }).length;
    const reserved = mods.filter(function (m) { return m.status === "reservado"; }).length;
    const fault = mods.filter(function (m) { return m.status === "falla_tecnica"; }).length;

    // Dashboard KPIs
    const kpiGrid = document.getElementById("merchant-kpi-grid");
    kpiGrid.innerHTML =
      '<div class="kpi-card"><p class="kpi-label">Módulos cargados</p><p class="kpi-value">' + loaded + "</p></div>" +
      '<div class="kpi-card"><p class="kpi-label">Módulos en carga</p><p class="kpi-value">' + charging + "</p></div>" +
      '<div class="kpi-card"><p class="kpi-label">Intercambios del día</p><p class="kpi-value">' + state.merchant.todaySwapsCount + "</p></div>" +
      '<div class="kpi-card"><p class="kpi-label">Fallas técnicas</p><p class="kpi-value">' + fault + "</p></div>";

    // Alertas activas
    const alerts = [];
    if (reserved > 0) {
      alerts.push({
        badge: "badge--warning",
        label: "Reserva activa",
        title: "Conductor en camino al gabinete",
        detail: "1 módulo bloqueado por reserva móvil (" + state.reservation.moduleId + ")."
      });
    }
    state.merchant.incidents
      .filter(function (inc) { return inc.status !== "resuelta"; })
      .forEach(function (inc) {
        alerts.push({
          badge: "badge--error",
          label: "Falla técnica",
          title: inc.moduleId + " · " + inc.type,
          detail: inc.detail
        });
      });

    document.getElementById("merchant-alerts-count").textContent =
      alerts.length + (alerts.length === 1 ? " alerta" : " alertas");

    const alertsList = document.getElementById("merchant-alerts-list");
    alertsList.innerHTML = alerts.length
      ? alerts
          .map(function (a) {
            return (
              '<li class="simple-list-item">' +
              "<div>" +
              '<p class="history-title">' + escapeHtml(a.title) + "</p>" +
              '<p class="helper-text">' + escapeHtml(a.detail) + "</p>" +
              "</div>" +
              '<span class="badge ' + a.badge + '">' + escapeHtml(a.label) + "</span>" +
              "</li>"
            );
          })
          .join("")
      : '<li class="simple-list-item"><p class="helper-text">No hay alertas activas en el gabinete.</p></li>';

    // Actividad del día
    const activityList = document.getElementById("merchant-today-swaps");
    activityList.innerHTML = state.merchant.todayActivity
      .slice(0, 5)
      .map(function (act) {
        return (
          '<li class="simple-list-item">' +
          "<div>" +
          '<p class="history-title">' + escapeHtml(act.driver) + " · " + escapeHtml(act.moduleId) + "</p>" +
          '<p class="helper-text">Hora: ' + escapeHtml(act.time) + " · Duración: " + escapeHtml(act.duration) + "</p>" +
          "</div>" +
          '<span class="badge badge--success">+S/ 2.50</span>' +
          "</li>"
        );
      })
      .join("");

    // Estado de Módulos
    document.querySelectorAll("[data-module-filter]").forEach(function (chip) {
      const isCurrent = chip.getAttribute("data-module-filter") === state.moduleFilter;
      chip.classList.toggle("is-active", isCurrent);
      chip.setAttribute("aria-pressed", String(isCurrent));
    });

    const filteredMods = mods.filter(function (m) {
      return state.moduleFilter === "all" || m.status === state.moduleFilter;
    });

    const statusMeta = {
      cargado: { label: "Cargado", badge: "badge--success", fill: "progress-fill--success" },
      en_carga: { label: "En carga", badge: "badge--warning", fill: "progress-fill--warning" },
      reservado: { label: "Reservado", badge: "badge--warning", fill: "progress-fill--success" },
      falla_tecnica: { label: "Falla técnica", badge: "badge--error", fill: "progress-fill--warning" }
    };

    const modsGrid = document.getElementById("merchant-modules-grid");
    modsGrid.innerHTML = filteredMods.length
      ? filteredMods
          .map(function (m) {
            const meta = statusMeta[m.status] || statusMeta.cargado;
            return (
              '<article class="module-card">' +
              '<div class="card-head" style="margin-bottom:0;">' +
              '<h2 class="station-name">Ranura ' + m.slot + " · " + escapeHtml(m.id) + "</h2>" +
              '<span class="badge ' + meta.badge + '">' + meta.label + "</span>" +
              "</div>" +
              '<p class="helper-text">Nivel de carga: <strong>' + m.charge + " %</strong></p>" +
              '<div class="progress-track" style="margin-bottom:0;" role="progressbar" aria-label="Carga de ' + escapeHtml(m.id) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + m.charge + '">' +
              '<div class="progress-fill ' + meta.fill + '" style="width:' + m.charge + '%;"></div>' +
              "</div>" +
              '<button type="button" class="btn btn--secondary btn--sm" data-report-module="' + escapeHtml(m.id) + '">Reportar falla</button>' +
              "</article>"
            );
          })
          .join("")
      : '<div class="card empty-state"><p class="helper-text">No hay módulos en este estado.</p></div>';

    // Incidencias
    const incList = document.getElementById("incident-history-list");
    document.getElementById("incident-count-label").textContent =
      state.merchant.incidents.length + (state.merchant.incidents.length === 1 ? " reporte" : " reportes");

    incList.innerHTML = state.merchant.incidents
      .map(function (inc) {
        const badgeCls = inc.status === "abierta" ? "badge--error" : "badge--warning";
        const statusTxt = inc.status === "abierta" ? "Abierta" : "En revisión";
        return (
          '<li class="simple-list-item">' +
          "<div>" +
          '<p class="history-title">' + escapeHtml(inc.id) + " · " + escapeHtml(inc.moduleId) + " (" + escapeHtml(inc.type) + ")</p>" +
          '<p class="helper-text">' + escapeHtml(inc.detail) + " · " + escapeHtml(inc.dateLabel) + "</p>" +
          "</div>" +
          '<span class="badge ' + badgeCls + '">' + statusTxt + "</span>" +
          "</li>"
        );
      })
      .join("");

    // Comisiones del mes
    const totalCommission = (state.merchant.monthSwapsCount * COMMISSION_PER_SWAP).toFixed(2);
    document.getElementById("merchant-month-commission").textContent = "S/ " + totalCommission;
    document.getElementById("merchant-commission-formula").textContent =
      state.merchant.monthSwapsCount + " intercambios completados x S/ 2.50 de comisión por intercambio.";
    document.getElementById("merchant-drivers-month").textContent = state.merchant.monthSwapsCount + " visitas";
  }

  function handleIncidentSubmit(event) {
    event.preventDefault();
    const modSelect = document.getElementById("incident-module");
    const typeSelect = document.getElementById("incident-type");
    const detailInput = document.getElementById("incident-detail");
    const modErr = document.getElementById("incident-module-error");
    const typeErr = document.getElementById("incident-type-error");
    const detailErr = document.getElementById("incident-detail-error");
    const statusEl = document.getElementById("incident-form-status");

    let valid = true;

    if (!modSelect.value) {
      modSelect.setAttribute("aria-invalid", "true");
      modErr.textContent = "Selecciona la ranura o módulo afectado.";
      valid = false;
    } else {
      modSelect.setAttribute("aria-invalid", "false");
      modErr.textContent = "";
    }

    if (!typeSelect.value) {
      typeSelect.setAttribute("aria-invalid", "true");
      typeErr.textContent = "Selecciona el tipo de falla técnica.";
      valid = false;
    } else {
      typeSelect.setAttribute("aria-invalid", "false");
      typeErr.textContent = "";
    }

    if (detailInput.value.trim().length < 10) {
      detailInput.setAttribute("aria-invalid", "true");
      detailErr.textContent = "Describe el problema con al menos 10 caracteres.";
      valid = false;
    } else {
      detailInput.setAttribute("aria-invalid", "false");
      detailErr.textContent = "";
    }

    if (!valid) {
      statusEl.textContent = "";
      announce("Corrige los campos marcados en el formulario de incidencias.");
      return;
    }

    const newIncident = {
      id: "INC-" + (205 + state.merchant.incidents.length),
      moduleId: modSelect.value,
      type: typeSelect.value,
      detail: detailInput.value.trim(),
      dateLabel: "06/12/2026 · 12:50",
      status: "abierta"
    };

    state.merchant.incidents.unshift(newIncident);
    const targetMod = state.merchant.modules.find(function (m) {
      return m.id === modSelect.value;
    });
    if (targetMod) {
      targetMod.status = "falla_tecnica";
    }
    syncMerchantCountsToStation();
    saveState();

    event.target.reset();
    renderAll();
    statusEl.textContent = "Reporte " + newIncident.id + " registrado. El módulo " + newIncident.moduleId + " pasó a estado Falla técnica.";
    showToast("Incidencia " + newIncident.id + " reportada correctamente.");
  }

  function renderAll() {
    renderNavigation();
    renderInicio();
    renderEstaciones();
    renderReserva();
    renderHistorial();
    renderComercio();
  }

  /* ========================================================================
     Eventos globales
     ======================================================================== */
  function bindEvents() {
    // Logo volver al inicio
    document.getElementById("brand-home-link").addEventListener("click", function (event) {
      event.preventDefault();
      setView(state.portal === "conductor" ? "inicio" : "comercio-dashboard");
    });

    // Conmutador Conductor / Comercio
    document.querySelectorAll("[data-portal-switch]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setPortal(btn.getAttribute("data-portal-switch"));
      });
    });

    // Delegación de clics para navegación y botones dinámicos
    document.addEventListener("click", function (event) {
      const navBtn = event.target.closest("[data-nav-view]");
      if (navBtn) {
        setView(navBtn.getAttribute("data-nav-view"));
        return;
      }

      const selectStationBtn = event.target.closest("[data-select-station]");
      if (selectStationBtn) {
        state.selectedStationId = selectStationBtn.getAttribute("data-select-station");
        state.stationErrorId = null;
        state.stationErrorMessage = "";
        saveState();
        renderEstaciones();
        const detailHeading = document.getElementById("station-detail-heading");
        if (detailHeading && window.innerWidth < 768) {
          detailHeading.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        return;
      }

      const stationFilterChip = event.target.closest("[data-station-filter]");
      if (stationFilterChip) {
        state.stationFilter = stationFilterChip.getAttribute("data-station-filter");
        saveState();
        renderEstaciones();
        return;
      }

      const moduleFilterChip = event.target.closest("[data-module-filter]");
      if (moduleFilterChip) {
        state.moduleFilter = moduleFilterChip.getAttribute("data-module-filter");
        saveState();
        renderComercio();
        return;
      }

      const gotoComercioBtn = event.target.closest("[data-goto-comercio]");
      if (gotoComercioBtn) {
        setView(gotoComercioBtn.getAttribute("data-goto-comercio"));
        return;
      }

      const reportModBtn = event.target.closest("[data-report-module]");
      if (reportModBtn) {
        const modId = reportModBtn.getAttribute("data-report-module");
        setView("comercio-incidencias");
        const modSelect = document.getElementById("incident-module");
        if (modSelect) {
          modSelect.value = modId;
          modSelect.focus();
        }
      }
    });

    // Botones principales de Inicio
    document.getElementById("btn-go-stations").addEventListener("click", function () {
      setView("estaciones");
    });

    document.getElementById("btn-quick-nearest").addEventListener("click", function () {
      const quickId = this.getAttribute("data-quick-station-id");
      if (quickId) state.selectedStationId = quickId;
      setView("estaciones");
    });

    document.getElementById("btn-simulate-low-battery").addEventListener("click", function () {
      stopReservationTimer();
      state = createInitialState();
      saveState();
      renderAll();
      showToast("Simulación reiniciada: batería baja al 16 % (9 km de autonomía).");
    });

    // Búsqueda en estaciones
    document.getElementById("station-search").addEventListener("input", function (event) {
      state.stationSearch = event.target.value;
      saveState();
      renderEstaciones();
    });

    // Soporte conductor
    document.getElementById("btn-driver-support").addEventListener("click", function () {
      const feedback = document.getElementById("driver-support-feedback");
      feedback.textContent = "Solicitud de asistencia #SUP-741 registrada. Un operador VOLTGO te contactará en menos de 2 minutos (simulado).";
      announce(feedback.textContent);
    });

    // Formulario de incidencias comercio
    document.getElementById("incident-form").addEventListener("submit", handleIncidentSubmit);

    // Tecla Escape limpia mensajes toast visibles
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        const toastRegion = document.getElementById("toast-region");
        if (toastRegion) toastRegion.innerHTML = "";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindEvents();
    renderAll();
    if (state.reservation.status === "activa") {
      startReservationTimer();
    }
  });
})();
