"use strict";

const HOSPITAL_NAME = "Purrwell Cat Hospital";     
const FOUNDED_YEAR = 2014;                     
const HAS_EMERGENCY_ROOM = true;                
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]; 
const TIME_SLOTS = ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];


let factoryProductCount = 0;                     

function demonstrateScope() {
  if (true) {
    var oldStyle = "var is visible outside the block";
    let blockOnly = "let stays inside the block";
  }
  return {
    oldStyle,
    blockOnlyType: typeof blockOnly 
  };
}

/* =========================================================
   FACTORY 17 - FACTORY WITH SINGLETON
   A factory that creates the object once, then reuses it.
   (Defined first because the singletons below use it.)
   ========================================================= */
function createSingletonFactory(creator) {
  let instance = null;                          
  return function getInstance() {
    if (instance === null) instance = creator();
    return instance;
  };
}

/* =========================================================
   TOPIC 6 - SINGLETON PATTERN
   ========================================================= */

/** Singleton 1: hospital settings (class + private static field). */
class HospitalConfig {
  static #instance = null;

  constructor() {
    if (HospitalConfig.#instance) return HospitalConfig.#instance;

    this.name = HOSPITAL_NAME;
    this.tagline = "A calm, cat hospital where every room, tool and routine is designed around cats.";
    this.founded = FOUNDED_YEAR;
    this.emergency = HAS_EMERGENCY_ROOM;
    this.phone = "09959126676";
    this.email = "lopezmechelle55@gmail.com";
    this.address = "Logarta st. San Roque, Cebu City, 6000 Cebu, Philippines";
    this.catsCared = 8500;
    this.suites = 24;
    this.hours = Object.freeze([
      { days: "Monday - Friday", time: "8:00 AM - 8:00 PM" },
      { days: "Saturday", time: "8:00 AM - 5:00 PM" },
      { days: "Sunday", time: "9:00 AM - 1:00 PM" },
      { days: "Emergency Room", time: "Open 24/7" }
    ]);

    HospitalConfig.#instance = Object.freeze(this);
  }

  static getInstance() {
    return HospitalConfig.#instance || new HospitalConfig();
  }
}

/** Singleton 2: the one and only appointment store (kept in memory). */
const AppointmentStore = (function () {
  let instance = null;

  function createStore() {
    let items = [];                            
    let nextNumber = 1;
    const listeners = [];
    const emit = () => listeners.forEach((listener) => listener([...items]));

    return Object.freeze({
      nextId: () => `DEMO-${String(nextNumber++).padStart(3, "0")}`,
      add(item) { items = [...items, item]; emit(); },
      remove(id) { items = items.filter((item) => item.id !== id); emit(); },
      all: () => [...items],
      subscribe(listener) { listeners.push(listener); listener([...items]); }
    });
  }

  return {
    getInstance() {
      if (!instance) instance = createStore();
      return instance;
    }
  };
})();

/* =========================================================
   FACTORY 3 - ABSTRACT FACTORY
   Each factory builds a FAMILY of matching products.
   ========================================================= */
const LightThemeFactory = {
  name: "light",
  createToggle: () => ({ icon: "\u{1F319}", label: "Switch to dark mode" }),
  createBrowserColor: () => "#fff7ee",
  createMessage: () => "Light mode on."
};

const DarkThemeFactory = {
  name: "dark",
  createToggle: () => ({ icon: "\u2600\uFE0F", label: "Switch to light mode" }),
  createBrowserColor: () => "#17121f",
  createMessage: () => "Dark mode on."
};

const getThemeFactory = (name) => (name === "dark" ? DarkThemeFactory : LightThemeFactory);

/** Singleton 3: theme manager, made with the singleton factory. */
const getThemeManager = createSingletonFactory(() => {
  let current = "light";
  try { current = localStorage.getItem("purrwell-theme") || "light"; } catch (e) { /* storage blocked */ }

  function apply(name) {
    const factory = getThemeFactory(name);
    const toggle = factory.createToggle();
    const button = document.getElementById("theme-toggle");
    current = factory.name;
    document.documentElement.dataset.theme = current;
    document.querySelector('meta[name="theme-color"]').content = factory.createBrowserColor();
    button.textContent = toggle.icon;
    button.setAttribute("aria-label", toggle.label);
    try { localStorage.setItem("purrwell-theme", current); } catch (e) { /* ignore */ }
    return factory;
  }

  return {
    init: () => apply(current),
    toggle: () => apply(current === "light" ? "dark" : "light"),
    get current() { return current; }
  };
});

/* =========================================================
   FACTORY 12 - FACTORY WITH REGISTRATION
   New notification types can be added without editing create().
   ========================================================= */
const NotificationFactory = (function () {
  const registry = {};
  return {
    register(type, creator) { registry[type] = creator; },
    create(type, message) {
      const creator = registry[type] || registry.info;
      return creator(message);
    },
    types: () => Object.keys(registry)
  };
})();

[["info", "\u2139\uFE0F"], ["success", "\u2705"], ["error", "\u26D4"], ["warning", "\u26A0\uFE0F"]]
  .forEach(([type, icon]) => {
    NotificationFactory.register(type, (message) => ({ type, icon, message }));
  });

/** Singleton 4: one notification center for the whole page. */
const getNotifier = createSingletonFactory(() => ({
  show(message, type = "info", duration = 4500) {
    const data = NotificationFactory.create(type, message);
    const toast = document.createElement("div");
    toast.className = `toast ${data.type}`;
    toast.style.setProperty("--life", `${duration}ms`);

    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = data.icon;
    const text = document.createElement("span");
    text.textContent = data.message;
    const close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "Dismiss notification");
    close.textContent = "\u00D7";

    toast.append(icon, text, close);
    document.getElementById("toast-region").appendChild(toast);

    const remove = () => {
      toast.classList.add("leaving");
      setTimeout(() => toast.remove(), 300);
    };
    close.addEventListener("click", remove);
    setTimeout(remove, duration);
  }
}));

/* =========================================================
   FACTORY 1 - SIMPLE FACTORY (one function, many products)
   ========================================================= */
function createStat(type) {
  const config = HospitalConfig.getInstance();
  factoryProductCount += 1;
  switch (type) {
    case "cats": return { label: "Cats cared for", value: config.catsCared, suffix: "+" };
    case "vets": return { label: "Cat vets", value: doctors.length, suffix: "" };
    case "years": return { label: "Years of care", value: new Date().getFullYear() - config.founded, suffix: "" };
    case "suites": return { label: "Quiet cat suites", value: config.suites, suffix: "" };
    default: throw new Error(`Unknown stat: ${type}`);
  }
}

/* =========================================================
   FACTORY 6 - CLASS-BASED FACTORY
   ========================================================= */
class DoctorFactory {
  #nextId = 1;                                   // private counter

  create({ name, specialty, experience, rating, days }) {
    factoryProductCount += 1;
    return Object.freeze({
      id: this.#nextId++,
      name, specialty, experience, rating, days,
      lastName: name.split(" ").pop(),
      initials: name.replace("Dr. ", "").split(" ").map((part) => part[0]).join("").slice(0, 2),
      worksOn: (weekday) => days.includes(weekday)
    });
  }
}

const doctorFactory = new DoctorFactory();
const doctors = [
  ["Dr. Amelia Santos", "Wellness & Vaccines", 12, 4.9, ["Mon", "Tue", "Wed", "Fri", "Sat"]],
  ["Dr. Rafael Cruz", "Dentistry", 11, 4.8, ["Mon", "Tue", "Thu"]],
  ["Dr. Lina Fernandez", "Internal Medicine", 18, 4.9, ["Tue", "Thu", "Sat"]],
  ["Dr. Marco Villanueva", "Surgery", 15, 4.8, ["Mon", "Wed", "Fri"]],
  ["Dr. Priya Nair", "Skin & Coat", 8, 4.8, ["Tue", "Fri", "Sat"]],
  ["Dr. Daniel Reyes", "Emergency Care", 10, 4.9, [...WEEKDAYS]],
  ["Dr. Grace Lim", "Wellness & Vaccines", 6, 4.7, ["Wed", "Thu", "Sun"]]
].map(([name, specialty, experience, rating, days]) =>
  doctorFactory.create({ name, specialty, experience, rating, days }));

/* =========================================================
   FACTORY 7 - CONSTRUCTOR FACTORY (function used with `new`)
   ========================================================= */
function Service(icon, title, description, specialty) {
  this.icon = icon;
  this.title = title;
  this.description = description;
  this.specialty = specialty;
}
Service.prototype.countDoctors = function () {
  return doctors.filter((doctor) => doctor.specialty === this.specialty).length;
};

const services = [
  new Service("\u{1F489}", "Wellness & Vaccines", "Kitten visits, yearly check-ups, vaccines and parasite protection.", "Wellness & Vaccines"),
  new Service("\u{1F9B7}", "Cat Dentistry", "Gum checks, dental cleaning and care for painful teeth.", "Dentistry"),
  new Service("\u{1FA7A}", "Internal Medicine", "Kidney, thyroid, diabetes and tummy concerns, with lab tests and imaging.", "Internal Medicine"),
  new Service("\u2702\uFE0F", "Surgery & Spay/Neuter", "Spay, neuter and soft tissue surgery with monitored recovery.", "Surgery"),
  new Service("\u2728", "Skin & Coat", "Itching, hair loss, ear trouble and allergy care.", "Skin & Coat"),
  new Service("\u{1F6A8}", "Emergency Care", "Urgent help at any hour for cats that cannot wait.", "Emergency Care")
];

/* =========================================================
   FACTORY 8 - FACTORY WITH SWITCH
   ========================================================= */
function createStatus(isAvailable) {
  switch (isAvailable) {
    case true: return { className: "yes", text: "Available today" };
    default: return { className: "no", text: "Not in today" };
  }
}

/* =========================================================
   FACTORY 9 - FACTORY WITH IF / ELSE
   ========================================================= */
function createExperienceBadge(years) {
  if (years >= 15) {
    return { level: "Senior Consultant", className: "gold" };
  } else if (years >= 10) {
    return { level: "Consultant", className: "blue" };
  } else {
    return { level: "Specialist", className: "teal" };
  }
}

/* =========================================================
   FACTORY 10 - FACTORY WITH OBJECT MAPPING
   The object key chooses which creator function runs.
   ========================================================= */
const specialtyStyleCreators = {
  "Wellness & Vaccines": () => ({ icon: "\u{1F489}", colors: ["#e8744f", "#ffb38a"] }),
  "Dentistry": () => ({ icon: "\u{1F9B7}", colors: ["#1f8a85", "#6fd0c4"] }),
  "Internal Medicine": () => ({ icon: "\u{1FA7A}", colors: ["#6b4fbb", "#b49cf0"] }),
  "Surgery": () => ({ icon: "\u2702\uFE0F", colors: ["#2f6f9f", "#86c0e8"] }),
  "Skin & Coat": () => ({ icon: "\u2728", colors: ["#c4477a", "#f4a6c4"] }),
  "Emergency Care": () => ({ icon: "\u{1F6A8}", colors: ["#c0392b", "#ff8c6b"] })
};
const createSpecialtyStyle = (specialty) =>
  (specialtyStyleCreators[specialty] || (() => ({ icon: "\u{1F43E}", colors: ["#e8744f", "#ffb38a"] })))();

/* =========================================================
   FACTORY 11 - FACTORY WITH DICTIONARY / LOOKUP TABLE
   ========================================================= */
const formatterTable = new Map([
  ["time", (value) => {
    const [hourText, minutes] = value.split(":");
    const hour = Number(hourText);
    return `${hour % 12 || 12}:${minutes} ${hour >= 12 ? "PM" : "AM"}`;
  }],
  ["date", (value) => new Date(`${value}T00:00:00`).toLocaleDateString("en-US",
    { weekday: "short", year: "numeric", month: "short", day: "numeric" })],
  ["number", (value) => value.toLocaleString("en-US")]
]);
const createFormatter = (type) => formatterTable.get(type) || String;

/* =========================================================
   FACTORY 5 - FUNCTION FACTORY (a function that makes functions)
   ========================================================= */
function makePatternValidator(pattern, message) {
  return (value) => (pattern.test(value.trim()) ? "" : message);
}
function makeRequiredValidator(message) {
  return (value) => (value ? "" : message);
}

const validators = {
  catName: makePatternValidator(/^\p{L}[\p{L}\p{N} .'-]*$/u, "Enter your cat's name."),
  fullName: makePatternValidator(/^\p{L}[\p{L} .'-]{2,}$/u, "Enter your full name (letters only, at least 3 characters)."),
  email: makePatternValidator(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Enter a valid email, like name@example.com."),
  phone: (value) => {
    const digits = value.replace(/\D/g, "").length;
    return /^[+\d\s()-]+$/.test(value.trim()) && digits >= 7 && digits <= 15
      ? "" : "Enter a valid phone number (7 to 15 digits).";
  },
  department: makeRequiredValidator("Please choose a service."),
  doctor: makeRequiredValidator("Please choose a vet."),
  consent: makeRequiredValidator("Please confirm you understand this is a demonstration.")
};

/* =========================================================
   FACTORY 14 - FACTORY WITH CONFIGURATION
   ========================================================= */
function toDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function createBookingRules({ maxDaysAhead = 180, slots = TIME_SLOTS } = {}) {
  const today = () => toDateString(new Date());
  const maxDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + maxDaysAhead);
    return toDateString(date);
  };
  const isPassed = (dateString, slot) => {
    const now = new Date();
    const clock = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    return dateString === today() && slot <= clock;
  };

  return {
    slots, today, maxDate, isPassed,
    checkDate(dateString, doctor) {
      if (!dateString) return "Please choose a date.";
      if (dateString < today()) return "Past dates are not allowed. Choose today or later.";
      if (dateString > maxDate()) return `Please choose a date within the next ${maxDaysAhead} days.`;
      const weekday = WEEKDAYS[new Date(`${dateString}T00:00:00`).getDay()];
      if (doctor && !doctor.worksOn(weekday)) {
        return `${doctor.name} does not work on ${weekday}. Works: ${doctor.days.join(", ")}.`;
      }
      return "";
    },
    checkTime(dateString, slot) {
      if (!slot) return "Please choose a time.";
      if (dateString && new Date(`${dateString}T00:00:00`).getDay() === 0 && slot >= "13:00") {
        return "On Sundays we see appointments until 1:00 PM.";
      }
      return isPassed(dateString, slot) ? "That time has already passed today." : "";
    }
  };
}

/* =========================================================
   FACTORY 4 - STATIC FACTORY (named creator on the class)
   ========================================================= */
class Appointment {
  constructor(data) {
    Object.assign(this, data);
    Object.freeze(this);
  }

  static fromForm(values, doctor, id) {
    factoryProductCount += 1;
    return new Appointment({
      id,
      owner: values.fullName.trim(),
      catName: values.catName.trim(),
      doctorName: doctor.name,
      department: doctor.specialty,
      date: values.date,
      time: values.time,
      reason: values.reason.trim() || "General check-up",
      status: "Demo only - not sent"
    });
  }
}

/* =========================================================
   FACTORY 15 - FACTORY WITH PROTOTYPE
   New objects inherit from one base object.
   ========================================================= */
const visitPrototype = {
  describe() { return `${this.label} (${this.minutes} min)`; },
  minutes: 30
};
function createVisitType(label, extra = {}) {
  return Object.assign(Object.create(visitPrototype), { label }, extra);
}
const visitTypes = [
  createVisitType("Yearly check-up"),
  createVisitType("Follow-up visit", { minutes: 15 }),
  createVisitType("First kitten visit", { minutes: 45 }),
  createVisitType("Vaccination", { minutes: 15 })
];

/* =========================================================
   FACTORY 16 - FACTORY WITH BUILDER PATTERN
   Build a pop-up window one step at a time.
   ========================================================= */
class ModalBuilder {
  #title = "";
  #icon = "";
  #rows = [];
  #actions = [];
  #text = "";

  setTitle(title) { this.#title = title; return this; }
  setIcon(icon) { this.#icon = icon; return this; }
  setText(text) { this.#text = text; return this; }
  addRow(label, value) { this.#rows.push([label, value]); return this; }
  addAction(label, className, onClick) { this.#actions.push({ label, className, onClick }); return this; }

  build() {
    const dialog = document.createElement("dialog");
    dialog.className = "modal";
    dialog.setAttribute("aria-label", this.#title);

    const add = (parent, tag, className, text) => {
      const element = document.createElement(tag);
      element.className = className;
      element.textContent = text;           
      parent.appendChild(element);
      return element;
    };

    add(dialog, "div", "modal-icon", this.#icon);
    add(dialog, "h3", "", this.#title);
    if (this.#text) add(dialog, "p", "modal-text", this.#text);
    const list = add(dialog, "dl", "modal-list", "");
    this.#rows.forEach(([label, value]) => {
      add(list, "dt", "", label);
      add(list, "dd", "", value);
    });

    // Play the closing animation, then really close.
    const dismiss = (after) => {
      dialog.classList.add("closing");
      setTimeout(() => {
        dialog.close();
        if (after) after();
      }, 220);
    };
    dialog.addEventListener("cancel", (event) => { event.preventDefault(); dismiss(); }); // Esc key
    dialog.addEventListener("click", (event) => {                                       // click outside
      const box = dialog.getBoundingClientRect();
      const outside = event.clientX < box.left || event.clientX > box.right
        || event.clientY < box.top || event.clientY > box.bottom;
      if (event.target === dialog && outside) dismiss();
    });

    const bar = add(dialog, "div", "modal-actions", "");
    this.#actions.forEach(({ label, className, onClick }) => {
      const button = add(bar, "button", `btn btn-sm ${className}`, label);
      button.type = "button";
      button.addEventListener("click", () => {
        dismiss(onClick);
      });
    });

    dialog.addEventListener("close", () => dialog.remove());
    return dialog;
  }
}
const createModal = () => new ModalBuilder();

/* =========================================================
   FACTORY 18 - FACTORY WITH STRATEGY PATTERN
   The factory returns the sorting rule you ask for.
   ========================================================= */
const sortStrategies = {
  recommended: (a, b) => a.id - b.id,
  rating: (a, b) => b.rating - a.rating,
  experience: (a, b) => b.experience - a.experience,
  name: (a, b) => a.lastName.localeCompare(b.lastName)
};
const createSortStrategy = (type) => sortStrategies[type] || sortStrategies.recommended;

/* =========================================================
   FACTORY 2 - FACTORY METHOD
   The parent class renders; each child decides what to create.
   ========================================================= */
class CardCreator {
  createCard() { throw new Error("A subclass must implement createCard()"); }

  render(container, items) {
    container.innerHTML = items.map((item, index) => this.createCard(item, index)).join("");
  }
}

class ServiceCardCreator extends CardCreator {
  createCard(service, index) {
    const style = createSpecialtyStyle(service.specialty);
    return `
      <article class="card service-card tilt" style="--delay:${index * 70}ms; --c1:${style.colors[0]}; --c2:${style.colors[1]}">
        <div class="service-icon" aria-hidden="true">${service.icon}</div>
        <h3>${service.title}</h3>
        <p>${service.description}</p>
        <div class="service-actions">
          <button type="button" class="text-link" data-info="${service.specialty}">Learn more</button>
          <button type="button" class="text-link" data-specialty="${service.specialty}">Meet the vet &rarr;</button>
        </div>
      </article>`;
  }
}

class DoctorCardCreator extends CardCreator {
  createCard(doctor, index) {
    const today = WEEKDAYS[new Date().getDay()];
    const status = createStatus(doctor.worksOn(today));
    const badge = createExperienceBadge(doctor.experience);
    const style = createSpecialtyStyle(doctor.specialty);
    const chips = WEEKDAYS.map((day) =>
      `<span class="chip${doctor.worksOn(day) ? " on" : ""}">${day}</span>`).join("");

    return `
      <article class="card vet-card tilt" style="--delay:${index * 70}ms; --c1:${style.colors[0]}; --c2:${style.colors[1]}">
        <div class="avatar" aria-hidden="true">${doctor.initials}<span>${style.icon}</span></div>
        <h3>${doctor.name}</h3>
        <p class="vet-spec">${doctor.specialty}</p>
        <p class="muted">${badge.level} &middot; ${doctor.experience} years with cats</p>
        <span class="status ${status.className}">${status.text}</span>
        <div class="chips" aria-label="Works ${doctor.days.join(", ")}">${chips}</div>
        <div class="card-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-profile="${doctor.id}">Profile</button>
          <button type="button" class="btn btn-primary btn-sm" data-book="${doctor.id}">Book visit</button>
        </div>
      </article>`;
  }
}

/* =========================================================
   FACTORY 13 - FACTORY WITH DEPENDENCY INJECTION
   The service receives what it needs instead of creating it.
   ========================================================= */
function createAppointmentService({ store, notifier, rules }) {
  return {
    validate(values) {
      const errors = {};
      Object.entries(validators).forEach(([field, check]) => {
        const message = check(field === "consent" ? (values.consent ? "yes" : "") : values[field]);
        if (message) errors[field] = message;
      });
      const doctor = doctors.find((item) => item.id === Number(values.doctor));
      const dateError = rules.checkDate(values.date, doctor);
      const timeError = rules.checkTime(values.date, values.time);
      if (dateError) errors.date = dateError;
      if (timeError) errors.time = timeError;
      return errors;
    },
    book(values) {
      const doctor = doctors.find((item) => item.id === Number(values.doctor));
      const appointment = Appointment.fromForm(values, doctor, store.nextId());
      store.add(appointment);
      return appointment;
    },
    cancel(id) {
      store.remove(id);
      notifier.show(`Demo request ${id} removed.`, "info", 3000);
    }
  };
}

/* =========================================================
   FACTORY 19 - FACTORY WITH DEPENDENCY INJECTION CONTAINER
   The container knows how to build everything.
   ========================================================= */
class Container {
  #providers = new Map();
  #cache = new Map();

  register(name, provider) { this.#providers.set(name, provider); return this; }

  resolve(name) {
    if (!this.#cache.has(name)) {
      const provider = this.#providers.get(name);
      if (!provider) throw new Error(`Nothing registered as "${name}"`);
      this.#cache.set(name, provider(this));
    }
    return this.#cache.get(name);
  }
}

const container = new Container()
  .register("store", () => AppointmentStore.getInstance())
  .register("notifier", () => getNotifier())
  .register("rules", () => createBookingRules({ maxDaysAhead: 180 }))
  .register("appointments", (c) => createAppointmentService({
    store: c.resolve("store"),
    notifier: c.resolve("notifier"),
    rules: c.resolve("rules")
  }));

/* =========================================================
   FACTORY 20 - FACTORY WITH PLUGIN ARCHITECTURE
   Extra features plug in without changing the core.
   ========================================================= */
function createPluginHost(context = {}) {
  const installed = [];
  return {
    use(plugin) {
      if (installed.includes(plugin.name)) return this;
      plugin.install(context);
      installed.push(plugin.name);
      return this;
    },
    list: () => [...installed]
  };
}

/* Plugins: each one adds an effect without changing the core. */
const plugins = createPluginHost({ root: document });
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const scrollPlugin = {
  name: "scroll-effects",
  install() {
    const bar = document.getElementById("progress");
    const button = document.getElementById("to-top");
    const header = document.querySelector(".site-header");
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      if (button) button.hidden = window.scrollY < 600;
      if (header) header.classList.toggle("scrolled", window.scrollY > 10);
    };
    window.addEventListener("scroll", update, { passive: true });
    if (button) button.addEventListener("click", () => window.scrollTo({ top: 0 }));
    update();
  }
};

const tiltPlugin = {
  name: "card-tilt",
  install({ root }) {
    if (reduceMotion || !window.matchMedia("(hover: hover)").matches) return;
    root.addEventListener("pointermove", (event) => {
      const card = event.target.closest(".tilt");
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty("--ry", `${((event.clientX - box.left) / box.width - .5) * 6}deg`);
      card.style.setProperty("--rx", `${(.5 - (event.clientY - box.top) / box.height) * 6}deg`);
    });
  }
};

const ripplePlugin = {
  name: "button-ripple",
  install({ root }) {
    root.addEventListener("pointerdown", (event) => {
      const button = event.target.closest(".btn");
      if (!button || reduceMotion) return;
      const box = button.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.left = `${event.clientX - box.left}px`;
      ripple.style.top = `${event.clientY - box.top}px`;
      button.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    });
  }
};
