/* السلوك المشترك للتنقل والبيانات والنماذج */
const numberFormat = new Intl.NumberFormat("ar-SY");

function formatNumber(value) {
  return numberFormat.format(Number(value) || 0);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`تعذر تحميل ${path}`);
  return response.json();
}

function showLoadError(container, message) {
  if (container) {
    container.innerHTML = `<p class="empty-state" role="status">${message}</p>`;
    container.setAttribute("aria-busy", "false");
  }
}

// قائمة الجوال وفتح نافذة التبرع
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
const closeNavigation = () => {
  navToggle?.setAttribute("aria-expanded", "false");
  navToggle?.setAttribute("aria-label", "فتح قائمة التنقل");
  navLinks?.classList.remove("is-open");
};
navToggle?.addEventListener("click", () => {
  const isOpen = navToggle.getAttribute("aria-expanded") === "true";
  navToggle.setAttribute("aria-expanded", String(!isOpen));
  navToggle.setAttribute(
    "aria-label",
    isOpen ? "فتح قائمة التنقل" : "إغلاق قائمة التنقل",
  );
  navLinks?.classList.toggle("is-open", !isOpen);
});
navLinks?.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    closeNavigation();
  }
});
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    navToggle?.getAttribute("aria-expanded") === "true"
  ) {
    closeNavigation();
    navToggle.focus();
  }
});
window
  .matchMedia("(min-width: 821px)")
  .addEventListener("change", closeNavigation);

document.querySelectorAll("[data-donate-open]").forEach((button) => {
  button.addEventListener("click", () =>
    document.querySelector("#donate-modal")?.showModal(),
  );
});
document.querySelector("[data-donate-close]")?.addEventListener("click", () => {
  document.querySelector("#donate-modal")?.close();
});

// تعبئة الإحصاءات من البيانات المنشورة
const statsTarget = document.querySelector("[data-stats]");
if (statsTarget) {
  loadJson("data/stats.json")
    .then((stats) => {
      Object.entries(stats).forEach(([key, value]) => {
        const target = statsTarget.querySelector(`[data-stat="${key}"]`);
        if (target)
          target.textContent =
            key === "totalDonations"
              ? formatNumber(value)
              : formatNumber(value);
      });
    })
    .catch(() => showLoadError(statsTarget, "تعذر تحميل الإحصاءات حاليًا."));
}

// بناء جدول الشفافية وتطبيق البحث والتصفية
const transparencyBody = document.querySelector("[data-transparency-body]");
if (transparencyBody) {
  const search = document.querySelector("[data-transparency-search]");
  const campaignFilter = document.querySelector("[data-campaign-filter]");
  const count = document.querySelector("[data-transparency-count]");
  const rowsTarget = document.querySelector("[data-transparency-body]");
  let reports = [];
  const renderReports = () => {
    const query = (search?.value || "").trim().toLocaleLowerCase("ar");
    const campaign = campaignFilter?.value || "";
    const filtered = reports.filter((report) => {
      const matchesQuery =
        `${report.campaign} ${report.notes || ""} ${report.date}`
          .toLocaleLowerCase("ar")
          .includes(query);
      return matchesQuery && (!campaign || report.campaign === campaign);
    });
    rowsTarget.innerHTML = filtered.length
      ? filtered
          .map(
            (report) => `
      <tr>
        <td>${escapeHtml(report.date)}</td><td>${escapeHtml(report.campaign)}</td>
        <td><span class="amount">${formatNumber(report.collected)}</span></td>
        <td><span class="amount">${formatNumber(report.spent)}</span></td>
        <td>${formatNumber(report.beneficiaries)}</td><td>${escapeHtml(report.notes || "-")}</td>
      </tr>`,
          )
          .join("")
      : '<tr><td class="empty-state" colspan="6">لا توجد نتائج مطابقة.</td></tr>';
    if (count)
      count.textContent = `عدد التقارير: ${formatNumber(filtered.length)}`;
  };
  loadJson("data/transparency.json")
    .then((data) => {
      reports = data;
      const campaigns = [...new Set(reports.map((report) => report.campaign))];
      campaigns.forEach((name) => campaignFilter?.add(new Option(name, name)));
      renderReports();
    })
    .catch(() =>
      showLoadError(
        rowsTarget,
        "تعذر تحميل تقارير الشفافية. افتح الموقع عبر خادم محلي.",
      ),
    );
  search?.addEventListener("input", renderReports);
  campaignFilter?.addEventListener("change", renderReports);
}

// عرض الأنشطة مع فلتر النوع
const activitiesTarget = document.querySelector("[data-activities]");
if (activitiesTarget) {
  const typeFilter = document.querySelector("[data-activity-filter]");
  let activities = [];
  const renderActivities = () => {
    const type = typeFilter?.value || "";
    const filtered = activities.filter(
      (activity) => !type || activity.type === type,
    );
    activitiesTarget.innerHTML = filtered.length
      ? filtered
          .map(
            (activity) => `
      <article class="activity-card">
        <img src="${escapeHtml(activity.image)}" alt="${escapeHtml(activity.imageAlt)}" loading="lazy" decoding="async" width="640" height="420">
        <div class="card-body">
          <div class="card-meta"><time datetime="${escapeHtml(activity.date)}">${new Intl.DateTimeFormat("ar-SY", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${activity.date}T00:00:00Z`))}</time><span class="card-tag">${escapeHtml(activity.type)}</span></div>
          <h2>${escapeHtml(activity.title)}</h2><p>${escapeHtml(activity.description)}</p>
          <p class="card-meta">المستفيدون: ${formatNumber(activity.beneficiaries)}</p>
        </div>
      </article>`,
          )
          .join("")
      : '<p class="empty-state">لا توجد أنشطة لهذا النوع حتى الآن.</p>';
    activitiesTarget.setAttribute("aria-busy", "false");
  };
  loadJson("data/activities.json")
    .then((data) => {
      activities = data;
      [...new Set(activities.map((activity) => activity.type))].forEach(
        (type) => typeFilter?.add(new Option(type, type)),
      );
      renderActivities();
    })
    .catch((error) => {
      console.error(error);
      showLoadError(activitiesTarget, "تعذر تحميل الأنشطة حاليًا.");
    });
  typeFilter?.addEventListener("change", renderActivities);
}

// تحقق محلي من نموذج التطوع؛ لا يتم إرسال البيانات أو تخزينها
const joinForm = document.querySelector("[data-join-form]");
joinForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const status = document.querySelector("[data-form-status]");
  if (!joinForm.reportValidity()) {
    status.textContent =
      "يرجى مراجعة الحقول المطلوبة والتأكد من صحة البريد الإلكتروني.";
    status.className = "form-status error";
    return;
  }
  status.textContent =
    "تم التحقق من البيانات محليًا، ولم تُرسل. احتفظ بنسخة من المعلومات حتى يتوفر تسجيل فعلي.";
  status.className = "form-status success";
});

document.querySelectorAll("[data-current-year]").forEach((element) => {
  element.textContent = new Date().getFullYear();
});
