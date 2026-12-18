import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import sqCommon from "../locales/sq/common.json";
import enCommon from "../locales/en/common.json";
import sqProjects from "../locales/sq/projects.json";
import enProjects from "../locales/en/projects.json";
import sqPhases from "../locales/sq/phases.json";
import enPhases from "../locales/en/phases.json";
import sqBudget from "../locales/sq/budget.json";
import enBudget from "../locales/en/budget.json";
import sqTasks from "../locales/sq/tasks.json";
import enTasks from "../locales/en/tasks.json";
import sqCalendar from "../locales/sq/calendar.json";
import enCalendar from "../locales/en/calendar.json";

void i18n.use(initReactI18next).init({
  resources: {
    sq: { common: sqCommon, projects: sqProjects, phases: sqPhases, budget: sqBudget, tasks: sqTasks, calendar: sqCalendar },
    en: { common: enCommon, projects: enProjects, phases: enPhases, budget: enBudget, tasks: enTasks, calendar: enCalendar },
  },
  lng: typeof localStorage !== "undefined" && localStorage.getItem("ndertoks_language") === "en" ? "en" : "sq",
  fallbackLng: "en",
  defaultNS: "common",
  interpolation: { escapeValue: false },
});

i18n.on("languageChanged", (language) => {
  if (typeof localStorage !== "undefined") localStorage.setItem("ndertoks_language", language.startsWith("sq") ? "sq" : "en");
});

export default i18n;
