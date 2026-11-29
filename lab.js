"use strict";

(function () {
  const byId = (id) => document.getElementById(id);
  const hospital = HospitalConfig.getInstance();
  const store = container.resolve("store");
  const notifier = container.resolve("notifier");
  const bookingRules = container.resolve("rules");
  const themeManager = getThemeManager();
  themeManager.init();
  byId("theme-toggle").addEventListener("click", () => themeManager.toggle());
  plugins.use(scrollPlugin).use(tiltPlugin).use(ripplePlugin);
  const sample = () => doctors[Math.floor(Math.random() * doctors.length)];
  const lines = (...items) => items.join("\n");
  let runCount = 0; 

  const demo = (topic, tag, title, text, run) => ({ topic, tag, title, text, run });
  const factory = (number, title, text, run) => demo("factory", `4 · Factory ${number}`, title, text, run);

  const demos = [
    factory(1, "Simple Factory", "createStat(type) builds the homepage counters.", () => {
      const stat = createStat("suites");
      return `createStat("suites")\n-> ${stat.label}: ${stat.value}`;
    }),
    factory(2, "Factory Method", "CardCreator renders; subclasses decide which card to create.", () =>
      lines(`ServiceCardCreator -> ${services.length} service cards`, `DoctorCardCreator  -> ${doctors.length} doctor cards`,
        `Both extend CardCreator: ${new DoctorCardCreator() instanceof CardCreator}`)),
    factory(3, "Abstract Factory", "Light and dark factories each make a matching family of theme parts.", () => {
      const theme = getThemeFactory(themeManager.current);
      return lines(`Current family: ${theme.name}`, `Button: ${theme.createToggle().icon}`, `Browser color: ${theme.createBrowserColor()}`);
    }),
    factory(4, "Static Factory", "Appointment.fromForm() creates appointments from form data.", () => {
      const item = Appointment.fromForm({ fullName: "Sample Owner", catName: "Mochi", date: bookingRules.today(), time: "09:00", reason: "" }, sample(), "PREVIEW");
      return lines(`${item.id}: ${item.catName} (${item.owner})`, `${item.doctorName}`, `Reason: ${item.reason}`);
    }),
    factory(5, "Function Factory", "makePatternValidator() returns a new validator function.", () => {
      const check = makePatternValidator(/^\d{4}$/, "Need 4 digits");
      return lines(`check("2026") -> "${check("2026")}" (valid)`, `check("ab")   -> "${check("ab")}"`);
    }),
    factory(6, "Class-Based Factory", "DoctorFactory builds every doctor and assigns private IDs.", () => {
      const doctor = new DoctorFactory().create({ name: "Dr. Test Sample", specialty: "Dentistry", experience: 5, rating: 4.5, days: ["Mon"] });
      return `id ${doctor.id}, initials ${doctor.initials}, works Mon: ${doctor.worksOn("Mon")}`;
    }),
    factory(7, "Constructor Factory", "new Service(...) creates the service objects.", () => {
      const service = services[runCount % services.length];
      return `${service.title}\ninstanceof Service: ${service instanceof Service}\nDoctors: ${service.countDoctors()}`;
    }),
    factory(8, "Factory with switch", "createStatus() picks the availability label.", () =>
      lines(`true  -> ${createStatus(true).text}`, `false -> ${createStatus(false).text}`)),
    factory(9, "Factory with if/else", "createExperienceBadge() picks a doctor level.", () => {
      const doctor = sample();
      return `${doctor.name}\n${doctor.experience} years -> ${createExperienceBadge(doctor.experience).level}`;
    }),
    factory(10, "Object Mapping", "An object maps each specialty to a style creator.", () => {
      const doctor = sample();
      const style = createSpecialtyStyle(doctor.specialty);
      return `${style.icon} ${doctor.specialty}\n${style.colors.join(" -> ")}`;
    }),
    factory(11, "Dictionary / Lookup Table", "A Map returns the right formatter by key.", () =>
      lines(`time   -> ${createFormatter("time")("14:00")}`, `number -> ${createFormatter("number")(8500)}`,
        `date   -> ${createFormatter("date")(bookingRules.today())}`)),
    factory(12, "Registration", "Notification types register themselves with the factory.", () => {
      NotificationFactory.register("lab", (message) => ({ type: "success", icon: "\u{1F9EA}", message }));
      notifier.show("A newly registered notification type!", "lab", 3000);
      return `Registered: ${NotificationFactory.types().join(", ")}`;
    }),
    factory(13, "Dependency Injection", "The appointment service receives its store, notifier and rules.", () => {
      const fake = createAppointmentService({ store: { remove() {} }, notifier: { show() {} }, rules: bookingRules });
      return `Built with fake dependencies for testing.\nMethods: ${Object.keys(fake).join(", ")}`;
    }),
    factory(14, "Configuration", "createBookingRules(options) changes behaviour by settings.", () => {
      const rules = createBookingRules({ maxDaysAhead: 30, slots: ["09:00", "10:00"] });
      return lines(`maxDaysAhead: 30`, `Last bookable date: ${rules.maxDate()}`, `Slots: ${rules.slots.join(", ")}`);
    }),
    factory(15, "Prototype", "Visit types inherit describe() from one prototype.", () =>
      visitTypes.map((type) => type.describe()).join("\n")),
    factory(16, "Builder Pattern", "ModalBuilder assembles pop-up windows step by step.", () => {
      const modal = createModal().setIcon("\u{1F3D7}️").setTitle("Built step by step")
        .addRow("Step 1", "setTitle()").addRow("Step 2", "addRow()").addRow("Step 3", "build()")
        .addAction("Close", "btn-primary").build();
      document.body.appendChild(modal);
      modal.showModal();
      return "Modal built and opened.";
    }),
    factory(17, "Factory with Singleton", "createSingletonFactory() creates once, then reuses.", () => {
      const get = createSingletonFactory(() => ({ madeAt: Date.now() }));
      return `get() === get() -> ${get() === get()}`;
    }),
    factory(18, "Strategy Pattern", "createSortStrategy() returns the chosen sorting rule.", () =>
      lines("Top 3 by experience:", ...[...doctors].sort(createSortStrategy("experience")).slice(0, 3)
        .map((doctor) => `${doctor.name} (${doctor.experience})`))),
    factory(19, "DI Container", "container.resolve() builds services and their dependencies.", () =>
      lines(`resolve("appointments") ok: ${Boolean(container.resolve("appointments"))}`,
        `Same store each time: ${container.resolve("store") === container.resolve("store")}`)),
    factory(20, "Plugin Architecture", "Scroll, tilt and ripple effects are plugins.", () =>
      `Installed:\n- ${plugins.list().join("\n- ")}`),

    demo("variables", "5 · Variables", "const", "A const cannot be reassigned.", () => {
      try {
        const suites = 24;
        suites = 30; 
        return String(suites);
      } catch (error) {
        return lines(`HOSPITAL_NAME = "${HOSPITAL_NAME}"`, `Reassigning a const -> ${error.name}`);
      }
    }),
    demo("variables", "5 · Variables", "let", "A let can change. This counts your lab runs.", () =>
      lines(`runCount = ${runCount}`, `factoryProductCount = ${factoryProductCount}`)),
    demo("variables", "5 · Variables", "var and scope", "var ignores block scope; let and const respect it.", () => {
      const result = demonstrateScope();
      return lines(result.oldStyle, `typeof blockOnly outside -> ${result.blockOnlyType}`);
    }),
    demo("variables", "5 · Variables", "Data types", "The types of values stored in variables.", () =>
      [["HOSPITAL_NAME", HOSPITAL_NAME], ["FOUNDED_YEAR", FOUNDED_YEAR], ["HAS_EMERGENCY_ROOM", HAS_EMERGENCY_ROOM], ["WEEKDAYS", WEEKDAYS], ["hospital", hospital]]
        .map(([name, value]) => `${name}: ${Array.isArray(value) ? "array" : typeof value}`).join("\n")),

    demo("singleton", "6 · Singleton", "HospitalConfig", "One frozen settings object for the whole site.", () =>
      lines(`getInstance() === new HospitalConfig() -> ${HospitalConfig.getInstance() === new HospitalConfig()}`,
        `Frozen: ${Object.isFrozen(hospital)}`)),
    demo("singleton", "6 · Singleton", "AppointmentStore", "The form and this lab share the same store.", () =>
      lines(`Same instance: ${AppointmentStore.getInstance() === store}`, `Requests stored: ${AppointmentStore.getInstance().all().length}`)),
    demo("singleton", "6 · Singleton", "ThemeManager", "One manager controls light and dark mode.", () =>
      lines(`Same instance: ${getThemeManager() === themeManager}`, `Theme: ${themeManager.current}`)),
    demo("singleton", "6 · Singleton", "Notifier", "One notification center shows every pop-up.", () => {
      getNotifier().show("Sent by the one shared notifier.", "success", 3000);
      return `Same instance: ${getNotifier() === notifier}`;
    })
  ];

  const topics = [["factory", "4. Factory (20)"], ["variables", "5. Variables"], ["singleton", "6. Singleton"]];
  const tabs = byId("lab-tabs");
  const grid = byId("lab-grid");

  function show(topic) {
    tabs.querySelectorAll("button").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset.topic === topic)));

    grid.innerHTML = "";
    demos.filter((item) => item.topic === topic).forEach((item, index) => {
      const card = document.createElement("article");
      card.className = "lab-card";
      card.style.setProperty("--delay", `${Math.min(index, 8) * 50}ms`);
      card.innerHTML = `
        <span class="lab-num">${item.tag}</span>
        <h3>${item.title}</h3>
        <p>${item.text}</p>
        <pre class="lab-output" aria-live="polite">Press Run to see the result.</pre>
        <button type="button" class="btn btn-ghost btn-sm">Run</button>`;
      const output = card.querySelector("pre");
      card.querySelector("button").addEventListener("click", () => {
        runCount += 1;
        output.textContent = item.run();
        output.classList.remove("flash");
        void output.offsetWidth; 
        output.classList.add("flash");
      });
      grid.appendChild(card);
    });
  }

  tabs.innerHTML = topics.map(([key, label]) =>
    `<button type="button" class="btn btn-ghost btn-sm" data-topic="${key}">${label}</button>`).join("");
  tabs.addEventListener("click", (event) => {
    const button = event.target.closest("[data-topic]");
    if (button) show(button.dataset.topic);
  });
  show("factory");
})();
