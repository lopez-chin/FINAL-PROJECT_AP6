"use strict";

document.documentElement.classList.remove("no-js");

// TOPIC 5 - VARIABLES: const for things that are never reassigned
const hospital = HospitalConfig.getInstance();       // singleton
const store = container.resolve("store");            // singleton
const notifier = container.resolve("notifier");      // singleton
const bookingRules = container.resolve("rules");
const appointmentService = container.resolve("appointments");
const themeManager = getThemeManager();              // singleton

const FIELD_IDS = ["catName", "fullName", "email", "phone", "department", "doctor", "date", "time", "consent"];
const specialties = [...new Set(doctors.map((doctor) => doctor.specialty))].sort();
const formatTime = createFormatter("time");
const formatDate = createFormatter("date");
const formatNumber = createFormatter("number");

const byId = (id) => document.getElementById(id);

function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function buildOptions(items, placeholder) {
  return [`<option value="">${placeholder}</option>`, ...items.map((item) =>
    `<option value="${escapeHTML(item.value)}"${item.disabled ? " disabled" : ""}>${escapeHTML(item.label)}</option>`)].join("");
}

function renderHospitalInfo() {
  byId("hero-tagline").textContent = hospital.tagline;
  byId("year").textContent = new Date().getFullYear();
  document.querySelectorAll("[data-hospital]").forEach((element) => {
    element.textContent = hospital[element.dataset.hospital];
  });
  byId("hours-list").innerHTML = hospital.hours
    .map((slot) => `<li><strong>${slot.days}:</strong> ${slot.time}</li>`).join("");
}

function animateCounter(element, target, suffix) {
  if (reduceMotion) { element.textContent = formatNumber(target) + suffix; return; }
  const start = performance.now();
  (function step(now) {
    const progress = Math.max(0, Math.min((now - start) / 1800, 1));
    element.textContent = formatNumber(Math.round(target * (1 - Math.pow(1 - progress, 3)))) + suffix;
    if (progress < 1) requestAnimationFrame(step);
  })(start);
}

function renderStats() {
  const stats = ["cats", "vets", "years", "suites"].map(createStat);
  byId("hero-stats").innerHTML = stats
    .map((stat) => `<div class="stat"><dt>${stat.label}</dt><dd>0</dd></div>`).join("");
  byId("hero-stats").querySelectorAll("dd").forEach((element, index) =>
    animateCounter(element, stats[index].value, stats[index].suffix));
}

/* ---------- Doctors ---------- */
function renderDoctors() {
  const text = byId("filter-search").value.trim().toLowerCase();
  const specialty = byId("filter-specialty").value;
  const onlyToday = byId("filter-today").checked;
  const today = WEEKDAYS[new Date().getDay()];

  const results = doctors
    .filter((doctor) => doctor.name.toLowerCase().includes(text)
      && (!specialty || doctor.specialty === specialty)
      && (!onlyToday || doctor.worksOn(today)))
    .sort(createSortStrategy(byId("filter-sort").value));

  new DoctorCardCreator().render(byId("vets-grid"), results);
  byId("vet-empty").hidden = results.length > 0;
  byId("vet-count").textContent = `Showing ${results.length} of ${doctors.length} vets`;
}

function preselectDoctor(doctor) {
  byId("department").value = doctor.specialty;
  populateDoctorSelect(doctor.specialty);
  byId("doctor").value = String(doctor.id);
  byId("book").scrollIntoView();
  notifier.show(`${doctor.name} selected. Pick a date and time.`, "info");
  setTimeout(() => byId("date").focus({ preventScroll: true }), 600);
}

function showProfile(doctor) {
  const modal = createModal()
    .setIcon(createSpecialtyStyle(doctor.specialty).icon)
    .setTitle(doctor.name)
    .addRow("Service", doctor.specialty)
    .addRow("Level", createExperienceBadge(doctor.experience).level)
    .addRow("Experience", `${doctor.experience} years`)
    .addRow("Works", doctor.days.join(", "))
    .addAction("Close", "btn-ghost")
    .addAction("Book a visit", "btn-primary", () => preselectDoctor(doctor))
    .build();
  document.body.appendChild(modal);
  modal.showModal();
}

function setupDoctors() {
  byId("filter-specialty").innerHTML =
    buildOptions(specialties.map((name) => ({ value: name, label: name })), "All services");

  byId("filter-search").addEventListener("input", renderDoctors);
  ["filter-specialty", "filter-today", "filter-sort"].forEach((id) =>
    byId(id).addEventListener("change", renderDoctors));

  byId("filter-reset").addEventListener("click", () => {
    byId("vet-filters").reset();
    renderDoctors();
    notifier.show("Filters reset.", "info", 2500);
  });

  byId("vets-grid").addEventListener("click", (event) => {
    const button = event.target.closest("[data-book], [data-profile]");
    if (!button) return;
    const id = Number(button.dataset.book || button.dataset.profile);
    const doctor = doctors.find((item) => item.id === id);
    if (button.dataset.book) preselectDoctor(doctor);
    else showProfile(doctor);
  });

  byId("services-grid").addEventListener("click", (event) => {
    const button = event.target.closest("[data-specialty]");
    if (!button) return;
    byId("vet-filters").reset();
    byId("filter-specialty").value = button.dataset.specialty;
    renderDoctors();
    byId("vets").scrollIntoView();
  });

  renderDoctors();
}

/* ---------- Appointment form ---------- */
function populateDoctorSelect(department = "") {
  const list = department ? doctors.filter((doctor) => doctor.specialty === department) : doctors;
  byId("doctor").innerHTML = buildOptions(
    list.map((doctor) => ({ value: doctor.id, label: `${doctor.name} (${doctor.specialty})` })), "Select vet");
}

function populateTimeSlots(dateString) {
  const previous = byId("time").value;
  const items = bookingRules.slots.map((slot) => {
    const passed = bookingRules.isPassed(dateString, slot);
    return { value: slot, label: formatTime(slot) + (passed ? " (passed)" : ""), disabled: passed };
  });
  byId("time").innerHTML = buildOptions(items, "Select time");
  if (items.some((item) => item.value === previous && !item.disabled)) byId("time").value = previous;
}

function getFormValues() {
  const values = {};
  [...FIELD_IDS, "reason"].forEach((id) => {
    values[id] = id === "consent" ? byId(id).checked : byId(id).value;
  });
  return values;
}

function showFieldErrors(errors, onlyField) {
  FIELD_IDS.forEach((id) => {
    if (onlyField && id !== onlyField) return;
    const input = byId(id);
    byId(`err-${id}`).textContent = errors[id] || "";
    input.setAttribute("aria-invalid", String(Boolean(errors[id])));
    const wrapper = input.closest(".field");
    if (wrapper) wrapper.classList.toggle("invalid", Boolean(errors[id]));
  });
}

function renderAppointments(items) {
  byId("appointment-list").innerHTML = items.map((item) => `
    <li class="appointment-item">
      <div>
          <strong>${escapeHTML(item.id)} &middot; ${escapeHTML(item.doctorName)}</strong>
          <small>${escapeHTML(item.catName)} (${escapeHTML(item.owner)}) &middot; ${escapeHTML(formatDate(item.date))} at ${formatTime(item.time)}</small>
          <small>${escapeHTML(item.reason)} &middot; <em>${item.status}</em></small>
        </div>
        <button type="button" class="text-link" data-cancel="${item.id}" aria-label="Remove demo request ${item.id}">Remove</button>
    </li>`).join("");
  byId("appointment-count").textContent = items.length;
  byId("appointment-empty").hidden = items.length > 0;
}

function showConfirmation(request) {
  const modal = createModal()
    .setIcon("✅")
    .setTitle("Visit request created")
    .addRow("Reference", request.id)
    .addRow("Cat", request.catName)
    .addRow("Vet", request.doctorName)
    .addRow("Date", formatDate(request.date))
    .addRow("Time", formatTime(request.time))
    .addRow("Status", request.status)
    .addAction("Done", "btn-primary")
    .build();
  document.body.appendChild(modal);
  modal.showModal();
}

function setupAppointmentForm() {
  const form = byId("appointment-form");
  const dateInput = byId("date");

  byId("department").innerHTML =
    buildOptions(specialties.map((name) => ({ value: name, label: name })), "Select service");
  byId("visit-types").innerHTML = visitTypes
    .map((type) => `<option value="${type.label}">${type.describe()}</option>`).join("");
  populateDoctorSelect();
  populateTimeSlots("");
  dateInput.min = bookingRules.today();
  dateInput.max = bookingRules.maxDate();

  byId("department").addEventListener("change", (event) => populateDoctorSelect(event.target.value));
  dateInput.addEventListener("change", () => populateTimeSlots(dateInput.value));

  FIELD_IDS.forEach((id) => {
    byId(id).addEventListener(id === "consent" ? "change" : "blur", () =>
      showFieldErrors(appointmentService.validate(getFormValues()), id));
  });
  ["doctor", "date", "time"].forEach((id) => byId(id).addEventListener("change", () => {
    const errors = appointmentService.validate(getFormValues());
    if (byId("date").value) showFieldErrors(errors, "date");
    if (byId("time").value) showFieldErrors(errors, "time");
  }));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = getFormValues();
    const errors = appointmentService.validate(values);
    showFieldErrors(errors);

    const firstError = FIELD_IDS.find((id) => errors[id]);
    if (firstError) {
      notifier.show("Please fix the highlighted fields.", "error");
      byId(firstError).focus();
      return;
    }

    const request = appointmentService.book(values);
    form.reset();
    populateDoctorSelect();
    populateTimeSlots("");
    showFieldErrors({});
    notifier.show(`Demo request ${request.id} created. It was NOT sent to a real clinic.`, "success", 6000);
    showConfirmation(request);
  });

  byId("appointment-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-cancel]");
    if (button) appointmentService.cancel(button.dataset.cancel);
  });

  store.subscribe(renderAppointments); 
}

function setupNavigation() {
  const toggle = byId("nav-toggle");
  const menu = byId("nav-menu");
  const setMenu = (open) => {
    menu.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };

  toggle.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("open")) { setMenu(false); toggle.focus(); }
  });
  byId("theme-toggle").addEventListener("click", () => notifier.show(themeManager.toggle().createMessage(), "info", 2000));

  const links = [...menu.querySelectorAll(".nav-link")];
  const markCurrent = () => {
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    const passed = links.filter((link) =>
      document.querySelector(link.getAttribute("href")).getBoundingClientRect().top <= window.innerHeight * .35);
    const current = atBottom ? links[links.length - 1] : passed[passed.length - 1] || links[0];
    links.forEach((link) => link.classList.toggle("active", link === current));
  };
  window.addEventListener("scroll", markCurrent, { passive: true });
  markCurrent();
}

function setupRevealAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.05 });
  document.querySelectorAll(".reveal").forEach((item) => observer.observe(item));
}

function openModal(builder) {
  const modal = builder.build();
  document.body.appendChild(modal);
  modal.showModal();
}

const goTo = (id) => () => byId(id).scrollIntoView();

const popups = {
  welcome: () => createModal()
    .setIcon("\u{1F431}")
    .setTitle("Welcome to Purrwell!")
    .setText("A calm hospital for cats only. Would you like to book a visit for your cat?")
    .addAction("Look around", "btn-ghost")
    .addAction("Book a visit", "btn-primary", goTo("book")),
  dogfree: () => createModal()
    .setIcon("\u{1F43E}")
    .setTitle("Dog-free waiting room")
    .setText("No barking and no big surprises. Only cats visit Purrwell.")
    .addAction("Lovely!", "btn-primary"),
  emergency: () => createModal()
    .setIcon("\u{1F6A8}")
    .setTitle("24/7 cat emergency")
    .setText("Trouble breathing, straining without passing urine, collapse, seizures or possible poisoning cannot wait. Call right away.")
    .addRow("Phone", hospital.phone)
    .addRow("Note", "Sample number for demonstration")
    .addAction("Close", "btn-primary"),
  developer: () => createModal()
    .setIcon("\u{1F469}\u200D\u{1F4BB}")
    .setTitle("Meet the Developer")
    .setText("Thank you for visiting my website!")
    .addRow("Name", "Michelle D. Lopez")
    .addRow("Course", "BSIT 4-A")
    .addRow("Project", "Purrwell Cat Hospital")
    .addRow("Built with", "HTML, CSS and JavaScript")
    .addAction("Close", "btn-primary")
};

function setupPopups() {
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-popup]");
    if (trigger) openModal(popups[trigger.dataset.popup]());

    const info = event.target.closest("[data-info]");
    if (!info) return;
    const service = services.find((item) => item.specialty === info.dataset.info);
    const team = doctors.filter((doctor) => doctor.specialty === service.specialty);
    openModal(createModal()
      .setIcon(service.icon)
      .setTitle(service.title)
      .setText(service.description)
      .addRow("Your vet", team.map((doctor) => doctor.name).join(", "))
      .addAction("Close", "btn-ghost")
      .addAction("Book this service", "btn-primary", () => {
        byId("department").value = service.specialty;
        populateDoctorSelect(service.specialty);
        goTo("book")();
      }));
  });

  let seen = false;
  try {
    seen = sessionStorage.getItem("purrwell-welcome") === "yes";
    sessionStorage.setItem("purrwell-welcome", "yes");
  } catch (error) { /* storage blocked: just show it */ }
  if (!seen) {
    setTimeout(() => {
      const busy = document.querySelector("dialog[open]") || window.scrollY > 200;
      if (!busy) openModal(popups.welcome());
    }, 1200);
  }
}

const scrollAnimationPlugin = {
  name: "scroll-animations",
  install({ root }) {
    if (reduceMotion || !("IntersectionObserver" in window)) return;

    
    const groups = [
      [".head > *", "up"],
      [".service-card", "zoom"],
      [".vet-card", "flip"],
      [".filters", "up"],
      [".care-grid > :first-child > *:not(ul), .ticks li", "left"],
      [".faq > *", "right"],
      [".book-grid > :first-child", "left"],
      ["#appointment-form", "right"],
      [".footer-grid > div", "up"],
      [".dev", "zoom"]
    ];

    const show = new IntersectionObserver((entries) => {
      entries.filter((entry) => entry.isIntersecting).forEach((entry) => entry.target.classList.add("in"));
    }, { rootMargin: "0px 0px -50px 0px" });
    const reset = new IntersectionObserver((entries) => {
      entries.filter((entry) => !entry.isIntersecting).forEach((entry) => entry.target.classList.remove("in"));
    }, { rootMargin: "150px 0px 150px 0px" });

    const prepare = () => groups.forEach(([selector, effect]) => {
      root.querySelectorAll(selector).forEach((element, index) => {
        if (element.classList.contains("sr")) return;
        element.classList.remove("reveal", "visible");
        element.classList.add("sr", `sr-${effect}`);
        element.style.setProperty("--wait", `${(index % 3) * 130}ms`);
        show.observe(element);
        reset.observe(element);
      });
    });

    root.querySelectorAll("#services-grid, .care-grid > .reveal").forEach((element) => element.classList.remove("reveal"));
    prepare();
    new MutationObserver(prepare).observe(byId("vets-grid"), { childList: true });

    const art = root.querySelector(".hero-art");
    window.addEventListener("scroll", () => {
      if (window.scrollY < window.innerHeight * 1.5) art.style.translate = `0 ${window.scrollY * .18}px`;
    }, { passive: true });
  }
};

function init() {
  themeManager.init();
  renderHospitalInfo();
  renderStats();
  new ServiceCardCreator().render(byId("services-grid"), services);
  setupDoctors();
  setupAppointmentForm();
  setupNavigation();
  setupRevealAnimations();
  setupPopups();
  plugins.use(scrollPlugin).use(tiltPlugin).use(ripplePlugin).use(scrollAnimationPlugin);
}

init();
