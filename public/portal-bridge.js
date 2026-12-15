/* BIIT Job Fair - live data bridge for the static portal screens.
   Injects real database records into the existing HTML mockups while
   keeping their visual design untouched. Loaded with `defer`. */
(function () {
  "use strict";

  var PAGE = location.pathname.replace(/\.html$/i, "").replace(/\/+$/, "");
  var BRIDGE_FLAG = "__bjfBridgeReady";

  function esc(value) {
    return String(value === undefined || value === null ? "" : value).replace(
      /[&<>"']/g,
      function (ch) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
      },
    );
  }

  function api(url, options) {
    var init = Object.assign({ credentials: "same-origin", cache: "no-store" }, options || {});
    var headers = Object.assign({ "Content-Type": "application/json" }, (options && options.headers) || {});
    init.headers = headers;
    if (init.body && typeof init.body !== "string") init.body = JSON.stringify(init.body);
    return fetch(url, init).then(function (res) {
      return res
        .json()
        .catch(function () {
          return {};
        })
        .then(function (data) {
          if (!res.ok || data.ok === false) {
            var error = new Error(data.message || "Request failed (" + res.status + ")");
            error.status = res.status;
            throw error;
          }
          return data;
        });
    });
  }

  function fmtDate(value) {
    if (!value) return "—";
    var date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
  }

  function fmtTime(value) {
    if (!value) return "—";
    var date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) return String(value);
    return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }

  function fmtDateTime(value) {
    if (!value) return "—";
    var date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    return fmtDate(date) + " · " + fmtTime(date);
  }

  function initials(name) {
    return String(name || "")
      .split(/[\s\-_]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) {
        return part.charAt(0).toUpperCase();
      })
      .join("");
  }

  function shortSemester(value) {
    var match = /(\d+)/.exec(value || "");
    return match ? match[1] + "th" : value || "—";
  }

  function showNotice(message, isError) {
    var node = document.createElement("div");
    node.setAttribute("role", "status");
    node.style.cssText =
      "position:fixed;top:16px;right:16px;z-index:9999;max-width:360px;padding:12px 16px;" +
      "border-radius:8px;font:500 14px/1.4 'Radio Canada Big',sans-serif;box-shadow:0 8px 24px rgba(0,21,57,.18);" +
      (isError
        ? "background:#FFDAD6;color:#93000A;border:1px solid #BA1A1A;"
        : "background:#DBE1FF;color:#00174B;border:1px solid #0051D5;");
    node.textContent = message;
    document.body.appendChild(node);
    setTimeout(function () {
      node.remove();
    }, 6000);
  }

  var PILL = {
    pending: "bg-light-surface-container text-light-on-surface-variant",
    approved: "bg-light-secondary-container text-light-on-secondary-container",
    success: "bg-emerald-100 text-emerald-800",
    danger: "bg-light-error-container text-light-on-error-container",
    info: "bg-indigo-100 text-indigo-800",
  };

  function badge(label, kind, attrs) {
    return (
      '<span ' +
      (attrs || "") +
      ' class="inline-flex items-center px-2 py-0.5 rounded-full ' +
      PILL[kind] +
      ' font-label text-label-sm">' +
      esc(label) +
      "</span>"
    );
  }

  var BTN_GHOST =
    "px-2 py-1 rounded bg-light-surface border border-light-outline-variant text-light-primary font-label text-label-sm hover:bg-light-surface-container-low";
  var BTN_PRIMARY =
    "px-2 py-1 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm hover:opacity-90";
  var BTN_DANGER =
    "px-2 py-1 rounded text-light-error hover:bg-light-error-container font-label text-label-sm";
  var BTN_ICON =
    "inline-flex items-center justify-center w-7 h-7 rounded text-light-error hover:bg-light-error-container";

  function btn(label, cls, attrs) {
    return '<button type="button" class="' + cls + '" ' + (attrs || "") + ">" + label + "</button>";
  }

  function actionsWrap(html) {
    return '<div class="inline-flex items-center justify-end gap-1">' + html + "</div>";
  }

  function cell(row, index) {
    return row.children[index];
  }

  function setText(row, index, value) {
    var target = cell(row, index);
    if (target) target.textContent = value === undefined || value === null ? "—" : String(value);
  }

  function setHtml(row, index, html) {
    var target = cell(row, index);
    if (target) target.innerHTML = html;
  }

  function rebuild(tbody, items, build) {
    if (!tbody) return [];
    var originals = Array.prototype.slice
      .call(tbody.children)
      .filter(function (node) {
        return node.tagName === "TR";
      });
    if (!originals.length) return [];
    var template = originals[0].cloneNode(true);
    var columns = tbody.closest("table")
      ? tbody.closest("table").querySelectorAll("thead th").length
      : 1;
    originals.forEach(function (node) {
      node.remove();
    });
    if (!items.length) {
      var emptyRow = document.createElement("tr");
      var emptyCell = document.createElement("td");
      emptyCell.colSpan = columns || 1;
      emptyCell.className = "px-gutter-md py-6 text-center font-body text-body-sm text-light-on-surface-variant";
      emptyCell.textContent = "No records found.";
      emptyRow.appendChild(emptyCell);
      tbody.appendChild(emptyRow);
      return [];
    }
    return items.map(function (item, index) {
      var row = template.cloneNode(true);
      row.removeAttribute("hidden");
      build(row, item, index);
      tbody.appendChild(row);
      return row;
    });
  }

  function updateCards(sectionSelector, values) {
    var section = document.querySelector(sectionSelector);
    if (!section) return;
    Array.prototype.forEach.call(section.children, function (card) {
      var spans = card.querySelectorAll("span");
      if (!spans.length) return;
      var label = spans[0].textContent.trim();
      var match = null;
      Object.keys(values).forEach(function (key) {
        if (!match && label.toLowerCase().indexOf(key.toLowerCase()) !== -1) match = key;
      });
      if (!match) return;
      var display = card.querySelector('[class*="font-display"]');
      if (display && values[match].value !== undefined) display.textContent = values[match].value;
      if (values[match].sub) {
        var sub = Array.prototype.filter.call(card.querySelectorAll("span"), function (node) {
          return node.className.indexOf("text-body-sm") !== -1;
        })[0];
        if (sub) sub.textContent = values[match].sub;
      }
    });
  }

  function repopulateSelect(select, values) {
    if (!select) return;
    var unique = [];
    values.forEach(function (value) {
      if (value && unique.indexOf(value) === -1) unique.push(value);
    });
    unique.sort();
    var current = select.value;
    select.innerHTML = '<option value="all">All</option>';
    unique.forEach(function (value) {
      var option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
    if (current && current !== "all" && unique.indexOf(current) !== -1) select.value = current;
  }

  function bindFilters(config) {
    var activeStatus = "all";
    var query = "";

    function apply() {
      var rows = config.rows();
      var lower = query.trim().toLowerCase();
      rows.forEach(function (row) {
        var status = (row.getAttribute("data-status") || "").toLowerCase();
        var haystack = ((row.getAttribute("data-search") || "") + " " + row.textContent).toLowerCase();
        var statusOk = activeStatus === "all" || status === activeStatus;
        var searchOk = !lower || haystack.indexOf(lower) !== -1;
        var selectOk = (config.selects || []).every(function (entry) {
          var select = document.querySelector(entry.input);
          if (!select || !select.value || select.value === "all") return true;
          return (row.getAttribute(entry.attr) || "").toLowerCase() === select.value.toLowerCase();
        });
        if (statusOk && searchOk && selectOk) row.removeAttribute("hidden");
        else row.setAttribute("hidden", "");
      });
      if (config.onApply) config.onApply(rows);
    }

    document.querySelectorAll("[data-filter-btn]").forEach(function (button) {
      button.addEventListener("click", function () {
        activeStatus = (button.getAttribute("data-filter-btn") || "all").toLowerCase();
        document.querySelectorAll("[data-filter-btn]").forEach(function (node) {
          node.classList.remove("bg-light-primary", "text-light-on-primary");
          node.classList.add("bg-light-surface", "border", "border-light-outline-variant", "text-light-on-surface-variant");
        });
        button.classList.remove("bg-light-surface", "border", "border-light-outline-variant", "text-light-on-surface-variant");
        button.classList.add("bg-light-primary", "text-light-on-primary");
        apply();
      });
    });

    (config.searchInputs || []).forEach(function (selector) {
      var input = document.querySelector(selector);
      if (input) {
        input.addEventListener("input", function () {
          query = input.value;
          apply();
        });
      }
    });

    (config.selects || []).forEach(function (entry) {
      var select = document.querySelector(entry.input);
      if (select) select.addEventListener("change", apply);
    });

    apply();
    return apply;
  }

  function openModal(id) {
    var modal = document.getElementById(id);
    if (modal) modal.removeAttribute("hidden");
  }

  function closeModal(id) {
    var modal = document.getElementById(id);
    if (modal) modal.setAttribute("hidden", "");
  }

  function bindClose(buttonId, modalId) {
    var button = document.getElementById(buttonId);
    if (button) button.addEventListener("click", function () { closeModal(modalId); });
  }

  /* ------------------------------------------------------------------ */
  /* Admin dashboard                                                     */
  /* ------------------------------------------------------------------ */
  function adminDashboard() {
    var payload;
    return api("/api/admin/stats")
      .then(function (data) {
        payload = data;
        var stats = data.stats;
        updateCards('section[aria-label="Platform statistics"]', {
          "Total Students": { value: String(stats.students), sub: stats.students + " registered" },
          "Total Companies": { value: String(stats.companies), sub: stats.companies + " hiring partners" },
          "Total Jobs": { value: String(stats.jobs), sub: stats.activeJobs + " active" },
          "Total Applications": { value: String(stats.applications), sub: stats.interviews + " interviews" },
        });

        var chart = document.querySelector("#application-stats");
        if (chart) {
          var columns = chart.querySelectorAll('[class*="grid-cols-6"] > div');
          var months = data.monthlyApplications || [];
          var max = Math.max.apply(
            null,
            months.map(function (m) { return m.count; }).concat([1]),
          );
          columns.forEach(function (column, index) {
            var month = months[index];
            if (!month) return;
            var bars = column.querySelectorAll('[class*="h-40"] > div');
            if (bars.length === 2) {
              var submitted = Math.max(month.count ? 6 : 2, Math.round((month.count / max) * 100));
              var shortlisted = Math.max(month.shortlisted ? 4 : 2, Math.round((month.shortlisted / max) * 100));
              bars[0].className = bars[0].className.replace(/h-\[\d+%\]/, "h-[" + submitted + "%]");
              bars[1].className = bars[1].className.replace(/h-\[\d+%\]/, "h-[" + shortlisted + "%]");
              bars[0].title = month.label + ": " + month.count + " submitted";
              bars[1].title = month.label + ": " + month.shortlisted + " progressed";
            }
            var label = column.querySelector("span");
            if (label) label.textContent = month.label;
          });

          var legend = chart.querySelector("p");
          if (legend) legend.textContent = "Monthly student applications and shortlisting volume across BIIT Job Fair 2026.";

          var funnel = chart.querySelectorAll('[class*="grid-cols-2"] > div');
          var status = data.breakdowns.applicationsByStatus || {};
          var shortlistedCount = (status.Shortlisted || 0) + (status.Accepted || 0) + (status["Interview Scheduled"] || 0);
          var funnelValues = {
            Submitted: stats.applications,
            Shortlisted: shortlistedCount,
            Interviewed: stats.interviews,
            "Offers Extended": status.Accepted || 0,
          };
          funnel.forEach(function (box) {
            var labelNode = box.querySelector("p");
            var valueNode = box.querySelectorAll("p")[1];
            if (labelNode && valueNode && funnelValues[labelNode.textContent.trim()] !== undefined) {
              valueNode.textContent = String(funnelValues[labelNode.textContent.trim()]);
            }
          });
        }
        return Promise.all([api("/api/admin/companies"), api("/api/admin/students"), api("/api/admin/jobs")]);
      })
      .then(function (responses) {
        var companies = responses[0].companies || [];
        var students = responses[1].students || [];
        var jobs = responses[2].jobs || [];

        var companyBody = document.querySelector("#recent-companies tbody");
        rebuild(
          companyBody,
          companies.slice(0, 4),
          function (row, company) {
            var approved = company.status === "active";
            row.setAttribute("data-status", approved ? "approved" : "pending");
            row.setAttribute("data-search", (company.companyName + " " + company.industry).toLowerCase());
            setText(row, 0, company.companyName);
            setText(row, 1, company.industry || "—");
            setHtml(row, 2, badge(approved ? "Approved" : "Pending", approved ? "approved" : "pending"));
          },
        );

        var studentBody = document.querySelector("#recent-students tbody");
        rebuild(
          studentBody,
          students.slice(0, 4),
          function (row, student) {
            var active = student.status === "active";
            row.setAttribute("data-status", active ? "approved" : "pending");
            row.setAttribute("data-search", (student.fullName + " " + student.degreeProgram).toLowerCase());
            setText(row, 0, student.fullName);
            setText(row, 1, student.degreeProgram + " · " + shortSemester(student.currentSemester) + " Sem");
            setText(row, 2, fmtDate(student.createdAt));
            setHtml(row, 3, badge(active ? "Verified" : "Pending", active ? "approved" : "pending"));
          },
        );

        var jobBody = document.querySelector("#recent-jobs tbody");
        rebuild(
          jobBody,
          jobs.slice(0, 4),
          function (row, job) {
            var statusKey = job.status === "active" ? "approved" : job.status === "closed" ? "danger" : "pending";
            row.setAttribute("data-status", job.status === "active" ? "approved" : statusKey === "danger" ? "rejected" : "pending");
            row.setAttribute("data-search", (job.title + " " + job.companyName).toLowerCase());
            setText(row, 0, job.title);
            setText(row, 1, job.companyName || job.company);
            setText(row, 2, fmtDate(job.postedAt));
            setHtml(
              row,
              3,
              badge(
                job.status === "active" ? "Approved" : job.status === "closed" ? "Closed" : "Pending",
                statusKey,
              ),
            );
          },
        );

        var studentTotal = document.querySelector("#recent-students span.tabular-nums");
        if (studentTotal) studentTotal.textContent = payload.stats.students + " Total";
        var jobTotal = document.querySelector("#recent-jobs span.tabular-nums");
        if (jobTotal) jobTotal.textContent = payload.stats.jobs + " Total";
        var heading = document.querySelector("#recent-companies-heading");
        if (heading) heading.textContent = "Recent Company Registrations";
      });
  }

  /* ------------------------------------------------------------------ */
  /* Admin students                                                      */
  /* ------------------------------------------------------------------ */
  function adminStudents() {
    return api("/api/admin/students").then(function (data) {
      var students = data.students || [];
      var active = students.filter(function (s) { return s.status === "active"; }).length;
      updateCards('section[aria-label="Student account statistics"]', {
        "Total Students": { value: String(students.length), sub: students.length + " enrolled" },
        "Active Students": { value: String(active), sub: active + " verified" },
        "Pending Registrations": { value: String(students.length - active), sub: "Suspended accounts" },
      });

      var tbody = document.querySelector("[data-student-row]")
        ? document.querySelector("[data-student-row]").parentNode
        : null;

      function render() {
        return rebuild(tbody, students, function (row, student) {
          var isActive = student.status === "active";
          row.setAttribute("data-student-row", "");
          row.setAttribute("data-status", isActive ? "active" : "inactive");
          row.setAttribute("data-dept", student.degreeProgram || "");
          row.setAttribute(
            "data-search",
            (student.fullName + " " + student.email + " " + (student.registrationNo || "") + " " + student.degreeProgram).toLowerCase(),
          );
          row.setAttribute("data-name", student.fullName);
          row.setAttribute("data-email", student.email);
          row.setAttribute("data-reg", student.registrationNo || "");
          row.setAttribute("data-sem", student.currentSemester || "");
          setText(row, 0, student.fullName);
          setText(row, 1, student.email);
          var emailCell = cell(row, 1);
          if (emailCell) emailCell.title = student.email;
          setText(row, 2, student.registrationNo || "—");
          setText(row, 3, student.degreeProgram || "—");
          setText(row, 4, shortSemester(student.currentSemester));
          setText(row, 5, fmtDate(student.createdAt));
          setHtml(row, 6, badge(isActive ? "Active" : "Inactive", isActive ? "approved" : "danger", "data-status-badge"));
          setHtml(
            row,
            7,
            actionsWrap(
              btn("View", BTN_GHOST, "data-view-btn") +
                btn(isActive ? "Deactivate" : "Activate", isActive ? BTN_DANGER : BTN_PRIMARY, "data-toggle-status-btn"),
            ),
          );

          var viewBtn = row.querySelector("[data-view-btn]");
          if (viewBtn) {
            viewBtn.addEventListener("click", function () {
              var name = document.getElementById("detail-name");
              var reg = document.getElementById("detail-reg");
              var email = document.getElementById("detail-email");
              var dept = document.getElementById("detail-dept");
              var pill = document.getElementById("detail-status-pill");
              if (name) name.textContent = student.fullName;
              if (reg) reg.textContent = student.registrationNo || "—";
              if (email) email.textContent = student.email;
              if (dept) dept.textContent = student.degreeProgram + " · " + student.currentSemester;
              if (pill) {
                pill.textContent = isActive ? "Active" : "Inactive";
                pill.className =
                  "px-2.5 py-0.5 rounded-full " +
                  (isActive ? PILL.approved : PILL.danger) +
                  " font-label text-label-sm self-start sm:self-auto";
              }
            });
          }

          var toggleBtn = row.querySelector("[data-toggle-status-btn]");
          if (toggleBtn) {
            toggleBtn.addEventListener("click", function () {
              var next = isActive ? "suspended" : "active";
              toggleBtn.disabled = true;
              api("/api/admin/students", { method: "PATCH", body: { id: student.id, status: next } })
                .then(function () {
                  student.status = next;
                  location.reload();
                })
                .catch(function (error) {
                  toggleBtn.disabled = false;
                  showNotice(error.message, true);
                });
            });
          }
        });
      }

      render();
      repopulateSelect(
        document.querySelector("#dept-filter"),
        students.map(function (s) { return s.degreeProgram; }),
      );
      bindFilters({
        rows: function () {
          return Array.prototype.slice.call(document.querySelectorAll("[data-student-row]"));
        },
        searchInputs: ["#student-search-input"],
        selects: [{ input: "#dept-filter", attr: "data-dept" }],
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Admin companies                                                     */
  /* ------------------------------------------------------------------ */
  function adminCompanies() {
    return api("/api/admin/companies").then(function (data) {
      var companies = data.companies || [];
      var approved = companies.filter(function (c) { return c.status === "active"; }).length;
      updateCards('section[aria-label="Company approval statistics"]', {
        "Total Companies": { value: String(companies.length), sub: companies.length + " registered" },
        "Approved Companies": { value: String(approved), sub: approved + " active" },
        "Pending Companies": { value: String(companies.length - approved), sub: "Awaiting review" },
        "Rejected Companies": { value: "0", sub: "Unverified" },
      });

      var tbody = document.querySelector("[data-company-row]")
        ? document.querySelector("[data-company-row]").parentNode
        : null;

      function render() {
        return rebuild(tbody, companies, function (row, company) {
          var isActive = company.status === "active";
          row.setAttribute("data-company-row", "");
          row.setAttribute("data-status", isActive ? "approved" : "pending");
          row.setAttribute("data-industry", company.industry || "");
          row.setAttribute(
            "data-search",
            (company.companyName + " " + company.industry + " " + company.officialEmail).toLowerCase(),
          );
          row.setAttribute("data-name", company.companyName);
          row.setAttribute("data-initials", initials(company.companyName));
          row.setAttribute("data-email", company.officialEmail);
          row.setAttribute("data-phone", company.contactNumber);
          row.setAttribute("data-website", company.website);
          row.setAttribute("data-location", company.location);
          row.setAttribute("data-date", fmtDate(company.createdAt));
          row.setAttribute("data-desc", company.description || company.about || "");

          var logo = cell(row, 0);
          if (logo) {
            logo.innerHTML =
              '<div class="flex items-center gap-gutter-sm"><span class="w-8 h-8 rounded ' +
              (isActive ? "bg-light-primary text-light-on-primary" : "bg-light-secondary-container text-light-on-secondary-container") +
              ' flex items-center justify-center font-headline text-label-sm shrink-0" aria-hidden="true">' +
              esc(initials(company.companyName)) +
              '</span><span class="font-label text-label-md text-light-primary">' +
              esc(company.companyName) +
              "</span></div>";
          }
          setText(row, 1, company.industry || "—");
          setText(row, 2, company.contactNumber || "—");
          setText(row, 3, company.officialEmail);
          setText(row, 4, fmtDate(company.createdAt));
          setHtml(row, 5, badge(isActive ? "Approved" : "Pending", isActive ? "approved" : "pending", "data-status-badge"));
          setHtml(
            row,
            6,
            actionsWrap(
              btn("View", BTN_GHOST, "data-view-btn") +
                (isActive
                  ? btn("Reject", BTN_DANGER, "data-reject-btn")
                  : btn("Approve", BTN_PRIMARY, "data-approve-btn")),
            ),
          );

          var viewBtn = row.querySelector("[data-view-btn]");
          if (viewBtn) {
            viewBtn.addEventListener("click", function () {
              var heading = document.getElementById("company-details-heading");
              var logoNode = document.getElementById("detail-logo");
              var contact = document.getElementById("detail-contact");
              var email = document.getElementById("detail-email");
              var industry = document.getElementById("detail-industry");
              var location = document.getElementById("detail-location");
              var phone = document.getElementById("detail-phone");
              var website = document.getElementById("detail-website");
              var pill = document.getElementById("detail-status-pill");
              var description = document.getElementById("detail-description");
              if (heading) heading.textContent = company.companyName;
              if (logoNode) logoNode.textContent = initials(company.companyName);
              if (contact) contact.textContent = company.contactNumber || "—";
              if (email) email.textContent = company.officialEmail;
              if (industry) industry.textContent = company.industry || "—";
              if (location) location.textContent = company.location || "—";
              if (phone) phone.textContent = company.contactNumber || "—";
              if (website) website.textContent = company.website || "—";
              if (pill) {
                pill.textContent = isActive ? "Approved" : "Pending";
                pill.className =
                  "px-2.5 py-0.5 rounded-full " +
                  (isActive ? PILL.approved : PILL.pending) +
                  " font-label text-label-sm";
              }
              if (description) description.textContent = company.description || company.about || "No description provided.";
            });
          }

          var action = row.querySelector("[data-approve-btn],[data-reject-btn]");
          if (action) {
            action.addEventListener("click", function () {
              var next = isActive ? "suspended" : "active";
              action.disabled = true;
              api("/api/admin/companies", { method: "PATCH", body: { id: company.id, status: next } })
                .then(function () {
                  company.status = next;
                  location.reload();
                })
                .catch(function (error) {
                  action.disabled = false;
                  showNotice(error.message, true);
                });
            });
          }
        });
      }

      render();
      repopulateSelect(
        document.querySelector("#industry-filter"),
        companies.map(function (c) { return c.industry; }),
      );
      bindFilters({
        rows: function () {
          return Array.prototype.slice.call(document.querySelectorAll("[data-company-row]"));
        },
        searchInputs: ["#company-search-input"],
        selects: [{ input: "#industry-filter", attr: "data-industry" }],
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Admin jobs                                                          */
  /* ------------------------------------------------------------------ */
  function adminJobs() {
    return api("/api/admin/jobs").then(function (data) {
      var jobs = data.jobs || [];
      var activeCount = jobs.filter(function (j) { return j.status === "active"; }).length;
      var pendingCount = jobs.filter(function (j) { return j.status !== "active" && j.status !== "closed"; }).length;
      var closedCount = jobs.filter(function (j) { return j.status === "closed"; }).length;
      updateCards('section[aria-label="Job moderation statistics"]', {
        "Total Jobs": { value: String(jobs.length), sub: jobs.length + " posted" },
        "Active Jobs": { value: String(activeCount), sub: activeCount + " live" },
        "Pending Jobs": { value: String(pendingCount), sub: "Needs review" },
        "Closed Jobs": { value: String(closedCount), sub: "Expired / closed" },
      });

      var tbody = document.getElementById("jobs-table-body");
      if (!tbody) {
        var row = document.querySelector("[data-job-row]");
        tbody = row ? row.parentNode : null;
      }

      function render() {
        return rebuild(tbody, jobs, function (row, job) {
          var key = job.status === "active" ? "active" : job.status === "closed" ? "closed" : "pending";
          row.setAttribute("data-job-row", "");
          row.setAttribute("data-status", key);
          row.setAttribute("data-company", job.companyName || job.company);
          row.setAttribute("data-category", job.category || "");
          var search = (job.title + " " + (job.companyName || job.company) + " " + job.location + " " + (job.category || "")).toLowerCase();
          row.setAttribute("data-search", search);
          row.setAttribute("data-title", job.title);
          row.setAttribute("data-type", job.type);
          row.setAttribute("data-location", job.location);
          row.setAttribute("data-posted", fmtDate(job.postedAt));
          row.setAttribute("data-deadline", job.deadline ? fmtDate(job.deadline) : "—");
          row.setAttribute("data-desc", job.description || "");

          setText(row, 0, job.title);
          setText(row, 1, job.companyName || job.company);
          setText(row, 2, job.category || "General");
          setText(row, 3, job.type);
          setText(row, 4, job.location);
          setText(row, 5, fmtDate(job.postedAt));
          setText(row, 6, job.deadline ? fmtDate(job.deadline) : "—");
          setHtml(
            row,
            7,
            badge(
              job.status === "active" ? "Active" : job.status === "closed" ? "Closed" : "Pending",
              job.status === "active" ? "approved" : job.status === "closed" ? "danger" : "pending",
              "data-status-badge",
            ),
          );
          setHtml(
            row,
            8,
            actionsWrap(
              btn("View", BTN_GHOST, "data-view-btn") +
                (job.status === "active"
                  ? btn("Reject", BTN_DANGER, "data-reject-btn")
                  : btn("Approve", BTN_PRIMARY, "data-approve-btn")) +
                '<button type="button" data-delete-btn aria-label="Delete job" class="' +
                BTN_ICON +
                '"><span class="material-symbols-outlined text-body-md" aria-hidden="true">delete</span></button>',
            ),
          );

          var viewBtn = row.querySelector("[data-view-btn]");
          if (viewBtn) {
            viewBtn.addEventListener("click", function () {
              var heading = document.getElementById("job-details-heading");
              var category = document.getElementById("detail-category");
              var companyLine = document.getElementById("detail-company-line");
              var deadline = document.getElementById("detail-deadline");
              var description = document.getElementById("detail-description");
              var posted = document.getElementById("detail-posted");
              var pill = document.getElementById("detail-status-pill");
              var typeLoc = document.getElementById("detail-type-loc");
              if (heading) heading.textContent = job.title;
              if (category) category.textContent = job.category || "General";
              if (companyLine) companyLine.textContent = job.companyName || job.company;
              if (deadline) deadline.textContent = job.deadline ? fmtDate(job.deadline) : "—";
              if (description) description.textContent = job.description || "No description provided.";
              if (posted) posted.textContent = fmtDate(job.postedAt);
              if (typeLoc) typeLoc.textContent = job.type + " · " + job.location;
              if (pill) {
                pill.textContent = job.status === "active" ? "Active" : job.status === "closed" ? "Closed" : "Pending";
                pill.className =
                  "px-2.5 py-0.5 rounded-full " +
                  (job.status === "active" ? PILL.approved : job.status === "closed" ? PILL.danger : PILL.pending) +
                  " font-label text-label-sm";
              }
            });
          }

          var statusBtn = row.querySelector("[data-approve-btn],[data-reject-btn]");
          if (statusBtn) {
            statusBtn.addEventListener("click", function () {
              var next = job.status === "active" ? "closed" : "active";
              statusBtn.disabled = true;
              api("/api/admin/jobs", { method: "PATCH", body: { id: job.id, status: next } })
                .then(function () {
                  location.reload();
                })
                .catch(function (error) {
                  statusBtn.disabled = false;
                  showNotice(error.message, true);
                });
            });
          }

          var deleteBtn = row.querySelector("[data-delete-btn]");
          if (deleteBtn) {
            deleteBtn.addEventListener("click", function () {
              var modal = document.getElementById("confirm-modal");
              var message = document.getElementById("confirm-message");
              var proceed = document.getElementById("confirm-proceed-btn");
              if (!modal || !proceed) return;
              if (message) message.textContent = "Delete the job posting “" + job.title + "”? This cannot be undone.";
              modal.removeAttribute("hidden");
              var handler = function () {
                proceed.removeEventListener("click", handler);
                deleteBtn.disabled = true;
                api("/api/admin/jobs", { method: "DELETE", body: { id: job.id } })
                  .then(function () {
                    location.reload();
                  })
                  .catch(function (error) {
                    deleteBtn.disabled = false;
                    showNotice(error.message, true);
                  });
              };
              proceed.addEventListener("click", handler);
            });
          }
        });
      }

      render();
      repopulateSelect(
        document.querySelector("#company-filter"),
        jobs.map(function (j) { return j.companyName || j.company; }),
      );
      repopulateSelect(
        document.querySelector("#category-filter"),
        jobs.map(function (j) { return j.category; }),
      );
      bindFilters({
        rows: function () {
          return Array.prototype.slice.call(document.querySelectorAll("[data-job-row]"));
        },
        searchInputs: ["#job-search-input"],
        selects: [
          { input: "#company-filter", attr: "data-company" },
          { input: "#category-filter", attr: "data-category" },
        ],
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Admin applications                                                  */
  /* ------------------------------------------------------------------ */
  function adminApplications() {
    return api("/api/admin/applications").then(function (data) {
      var applications = data.applications || [];
      var statusCount = {};
      applications.forEach(function (app) {
        statusCount[app.status] = (statusCount[app.status] || 0) + 1;
      });
      var accepted = statusCount.Accepted || 0;
      var rejected = statusCount.Rejected || 0;
      var pending = applications.length - accepted - rejected;
      updateCards('section[aria-label="Application statistics"]', {
        "Total Applications": { value: String(applications.length), sub: applications.length + " total" },
        "Pending Applications": { value: String(pending), sub: "In review" },
        "Accepted Applications": { value: String(accepted), sub: (applications.length ? ((accepted / applications.length) * 100).toFixed(1) : "0.0") + "% rate" },
        "Rejected Applications": { value: String(rejected), sub: "Closed" },
      });

      function uiStatus(value) {
        var key = String(value).toLowerCase();
        if (key === "under review") return "pending";
        if (key === "shortlisted") return "shortlisted";
        if (key === "accepted") return "accepted";
        if (key === "rejected") return "rejected";
        if (key === "interview scheduled") return "interview";
        return "pending";
      }

      function statusLabel(value) {
        var key = uiStatus(value);
        return key === "pending"
          ? "Under Review"
          : key === "shortlisted"
            ? "Shortlisted"
            : key === "accepted"
              ? "Accepted"
              : key === "rejected"
                ? "Rejected"
                : "Interview Scheduled";
      }

      function kindFor(key) {
        if (key === "shortlisted") return "approved";
        if (key === "accepted") return "success";
        if (key === "rejected") return "danger";
        if (key === "interview") return "info";
        return "pending";
      }

      var tbody = document.getElementById("applications-table-body") || (function () {
        var row = document.querySelector("[data-app-row]");
        return row ? row.parentNode : null;
      })();

      function render() {
        return rebuild(tbody, applications, function (row, app) {
          var key = uiStatus(app.status);
          row.setAttribute("data-app-row", "");
          row.setAttribute("data-status", key);
          row.setAttribute("data-company", app.company || "");
          row.setAttribute("data-job", app.jobTitle || "");
          row.setAttribute(
            "data-search",
            (app.studentName + " " + (app.registrationNo || "") + " " + app.company + " " + app.jobTitle).toLowerCase(),
          );
          row.setAttribute("data-student", app.studentName);
          row.setAttribute("data-reg", app.registrationNo || "");
          row.setAttribute("data-dept", (app.degreeProgram || "") + " · " + (app.currentSemester || ""));
          row.setAttribute("data-email", app.email);
          row.setAttribute("data-cgpa", app.cgpa !== null && app.cgpa !== undefined ? app.cgpa.toFixed(2) + " / 4.00" : "—");
          row.setAttribute("data-jobtype", (app.jobType || "") + " · " + (app.jobLocation || ""));
          row.setAttribute("data-date", fmtDate(app.appliedAt));
          row.setAttribute("data-note", app.careerObjective || "Application under review.");

          setText(row, 0, app.studentName);
          setText(row, 1, app.registrationNo || "—");
          setText(row, 2, app.company || "—");
          setText(row, 3, app.jobTitle);
          setText(row, 4, fmtDate(app.appliedAt));
          setHtml(row, 5, badge(statusLabel(app.status), kindFor(key), "data-status-badge"));
          setHtml(
            row,
            6,
            actionsWrap(
              btn("View", BTN_GHOST, "data-view-btn") +
                '<a href="/api/admin/applications/' + encodeURIComponent(app.id) + '/cv" class="' + BTN_GHOST + '">CV</a>' +
                (key !== "accepted" ? btn("Accept", BTN_PRIMARY, "data-accept-btn") : "") +
                (key !== "rejected" ? btn("Reject", BTN_DANGER, "data-reject-btn") : ""),
            ),
          );

          var viewBtn = row.querySelector("[data-view-btn]");
          if (viewBtn) {
            viewBtn.addEventListener("click", function () {
              var map = {
                "detail-student": app.studentName,
                "detail-reg": app.registrationNo || "—",
                "detail-email": app.email,
                "detail-dept": (app.degreeProgram || "") + " · " + (app.currentSemester || ""),
                "detail-cgpa": app.cgpa !== null && app.cgpa !== undefined ? app.cgpa.toFixed(2) + " / 4.00" : "—",
                "detail-job": app.jobTitle,
                "detail-jobtype": (app.jobType || "") + " · " + (app.jobLocation || ""),
                "detail-note": app.careerObjective || "No additional notes.",
                "detail-subtitle": app.company + " · Applied " + fmtDate(app.appliedAt),
              };
              Object.keys(map).forEach(function (id) {
                var node = document.getElementById(id);
                if (node) node.textContent = map[id];
              });
              var heading = document.getElementById("app-details-heading");
              if (heading) heading.textContent = app.studentName + " · " + app.jobTitle;
              var pill = document.getElementById("detail-status-pill");
              if (pill) {
                pill.textContent = statusLabel(app.status);
                pill.className = "px-2.5 py-0.5 rounded-full " + PILL[kindFor(uiStatus(app.status))] + " font-label text-label-sm";
              }
            });
          }

          function update(nextStatus) {
            return api("/api/admin/applications", { method: "PATCH", body: { id: app.id, status: nextStatus } }).then(function () {
              app.status = nextStatus;
              location.reload();
            });
          }

          var acceptBtn = row.querySelector("[data-accept-btn]");
          if (acceptBtn) {
            acceptBtn.addEventListener("click", function () {
              acceptBtn.disabled = true;
              update("Accepted").catch(function (error) {
                acceptBtn.disabled = false;
                showNotice(error.message, true);
              });
            });
          }
          var rejectBtn = row.querySelector("[data-reject-btn]");
          if (rejectBtn) {
            rejectBtn.addEventListener("click", function () {
              rejectBtn.disabled = true;
              update("Rejected").catch(function (error) {
                rejectBtn.disabled = false;
                showNotice(error.message, true);
              });
            });
          }
        });
      }

      render();
      repopulateSelect(
        document.querySelector("#company-filter"),
        applications.map(function (a) { return a.company; }),
      );
      repopulateSelect(
        document.querySelector("#job-filter"),
        applications.map(function (a) { return a.jobTitle; }),
      );
      bindFilters({
        rows: function () {
          return Array.prototype.slice.call(document.querySelectorAll("[data-app-row]"));
        },
        searchInputs: ["#app-search-input"],
        selects: [
          { input: "#company-filter", attr: "data-company" },
          { input: "#job-filter", attr: "data-job" },
        ],
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Admin interviews                                                    */
  /* ------------------------------------------------------------------ */
  function adminInterviews() {
    return api("/api/admin/interviews").then(function (data) {
      var interviews = data.interviews || [];
      function uiStatus(value) {
        var key = String(value).toLowerCase();
        if (key === "scheduled") return "upcoming";
        if (key === "completed") return "completed";
        if (key === "cancelled") return "cancelled";
        return "upcoming";
      }
      function kindFor(key) {
        if (key === "upcoming") return "approved";
        if (key === "completed") return "success";
        return "danger";
      }
      var upcoming = interviews.filter(function (i) { return uiStatus(i.status) === "upcoming"; }).length;
      var completed = interviews.filter(function (i) { return uiStatus(i.status) === "completed"; }).length;
      var cancelled = interviews.filter(function (i) { return uiStatus(i.status) === "cancelled"; }).length;
      updateCards('section[aria-label="Interview statistics"]', {
        "Total Interviews": { value: String(interviews.length), sub: "All rounds" },
        "Upcoming Interviews": { value: String(upcoming), sub: "Next 7 days" },
        "Completed Interviews": { value: String(completed), sub: interviews.length ? ((completed / interviews.length) * 100).toFixed(1) : "0.0" + "% done" },
        "Cancelled Interviews": { value: String(cancelled), sub: "Rescheduled / void" },
      });

      var tbody = document.getElementById("interviews-table-body") || (function () {
        var row = document.querySelector("[data-interview-row]");
        return row ? row.parentNode : null;
      })();

      function render() {
        return rebuild(tbody, interviews, function (row, interview) {
          var key = uiStatus(interview.status);
          row.setAttribute("data-interview-row", "");
          row.setAttribute("data-status", key);
          row.setAttribute("data-company", interview.company || "");
          row.setAttribute("data-student", interview.studentName);
          row.setAttribute(
            "data-search",
            (interview.studentName + " " + interview.company + " " + interview.jobTitle + " " + interview.location).toLowerCase(),
          );
          row.setAttribute("data-job", interview.jobTitle);
          row.setAttribute("data-date", fmtDate(interview.scheduledAt));
          row.setAttribute("data-time", fmtTime(interview.scheduledAt));
          row.setAttribute("data-location", interview.location || "");

          setText(row, 0, interview.studentName);
          setText(row, 1, interview.company || "—");
          setText(row, 2, interview.jobTitle);
          setText(row, 3, fmtDate(interview.scheduledAt));
          setText(row, 4, fmtTime(interview.scheduledAt));
          var locationCell = cell(row, 5);
          if (locationCell) {
            locationCell.textContent = interview.location || interview.mode || "—";
            locationCell.title = interview.location || interview.mode || "";
          }
          setHtml(row, 6, badge(key === "upcoming" ? "Upcoming" : key === "completed" ? "Completed" : "Cancelled", kindFor(key), "data-status-badge"));
          setHtml(
            row,
            7,
            actionsWrap(
              btn("View", BTN_GHOST, "data-view-btn") +
                btn(key === "cancelled" ? "Restore" : "Cancel", key === "cancelled" ? BTN_PRIMARY : BTN_DANGER, "data-cancel-btn"),
            ),
          );

          function openEditor(titleText) {
            var modal = document.getElementById("interview-modal");
            var title = document.getElementById("interview-modal-title");
            var studentJob = document.getElementById("modal-student-job");
            var dateInput = document.getElementById("modal-date-input");
            var timeInput = document.getElementById("modal-time-input");
            var locationInput = document.getElementById("modal-location-input");
            if (title) title.textContent = titleText;
            if (studentJob) studentJob.value = interview.studentName + " · " + interview.jobTitle;
            if (dateInput) dateInput.value = interview.scheduledAt.slice(0, 10);
            if (timeInput) timeInput.value = interview.scheduledAt.slice(11, 16);
            if (locationInput) locationInput.value = interview.location || interview.mode || "";
            if (modal) modal.removeAttribute("hidden");
          }

          var viewBtn = row.querySelector("[data-view-btn]");
          if (viewBtn) {
            viewBtn.addEventListener("click", function () {
              openEditor("Interview · " + interview.studentName);
            });
          }

          var cancelBtn = row.querySelector("[data-cancel-btn]");
          if (cancelBtn) {
            cancelBtn.addEventListener("click", function () {
              var next = key === "cancelled" ? "Scheduled" : "Cancelled";
              cancelBtn.disabled = true;
              api("/api/admin/interviews", { method: "PATCH", body: { id: interview.id, status: next } })
                .then(function () { location.reload(); })
                .catch(function (error) {
                  cancelBtn.disabled = false;
                  showNotice(error.message, true);
                });
            });
          }
        });
      }

      render();
      repopulateSelect(
        document.querySelector("#company-filter"),
        interviews.map(function (i) { return i.company; }),
      );
      repopulateSelect(
        document.querySelector("#student-filter"),
        interviews.map(function (i) { return i.studentName; }),
      );
      bindFilters({
        rows: function () {
          return Array.prototype.slice.call(document.querySelectorAll("[data-interview-row]"));
        },
        searchInputs: ["#interview-search-input"],
        selects: [
          { input: "#company-filter", attr: "data-company" },
          { input: "#student-filter", attr: "data-student" },
        ],
      });

      var saveBtn = document.getElementById("interview-modal-save");
      var form = document.getElementById("interview-edit-form");
      if (saveBtn && form) {
        saveBtn.addEventListener("click", function (event) {
          event.preventDefault();
          var match = interviews.find(function (interview) {
            return interview.scheduledAt.slice(0, 10) === document.getElementById("modal-date-input").value &&
              interview.studentName === document.getElementById("modal-student-job").value.split(" · ")[0];
          });
          if (!match) return;
          var dateValue = document.getElementById("modal-date-input").value;
          var timeValue = document.getElementById("modal-time-input").value || "09:00";
          var scheduledAt = new Date(dateValue + "T" + timeValue + ":00");
          saveBtn.disabled = true;
          api("/api/admin/interviews", {
            method: "PATCH",
            body: {
              id: match.id,
              scheduledAt: scheduledAt.toISOString(),
              status: match.status === "Cancelled" ? "Scheduled" : match.status,
            },
          })
            .then(function () { location.reload(); })
            .catch(function (error) {
              saveBtn.disabled = false;
              showNotice(error.message, true);
            });
        });
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Admin reports                                                       */
  /* ------------------------------------------------------------------ */
  function adminReports() {
    return api("/api/admin/stats").then(function (data) {
      var stats = data.stats;
      var status = data.breakdowns.applicationsByStatus || {};
      var accepted = status.Accepted || 0;
      var rejected = status.Rejected || 0;
      var pending = stats.applications - accepted - rejected;
      updateCards('main [aria-label="Reports & Analytics"], main', {});

      var cards = document.querySelectorAll('main section[aria-label] .font-display');
      if (!cards.length) {
        cards = document.querySelectorAll("main .font-display");
      }
      var values = {
        "Total Students": stats.students,
        "Registered Companies": stats.companies,
        "Published Jobs": stats.jobs,
        "Total Applications": stats.applications,
        "Scheduled Interviews": stats.interviews,
        "Successful Placements": accepted,
      };
      Array.prototype.forEach.call(document.querySelectorAll("main section > div > div"), function (card) {
        var label = card.querySelector("span");
        if (!label) return;
        var text = label.textContent.trim();
        if (values[text] === undefined) return;
        var display = card.querySelector('[class*="font-display"]');
        if (display) display.textContent = String(values[text]);
      });

      var total = stats.applications || 1;
      var circumference = 327;
      var slices = [
        { count: accepted, color: "#0051D5" },
        { count: pending, color: "#001539" },
        { count: rejected, color: "#BA1A1A" },
      ];
      var svg = document.querySelector('section[aria-labelledby="app-status-heading"] svg');
      if (svg) {
        var circles = svg.querySelectorAll("circle");
        var offset = 0;
        slices.forEach(function (slice, index) {
          var circle = circles[index + 1];
          if (!circle) return;
          var length = Math.round((slice.count / total) * circumference);
          circle.setAttribute("stroke-dasharray", length + " " + circumference);
          circle.setAttribute("stroke-dashoffset", String(-offset));
          offset += length;
        });
        var center = svg.querySelectorAll("text");
        if (center[0]) center[0].textContent = String(stats.applications);
      }
      var subtitle = document.querySelector('section[aria-labelledby="app-status-heading"] > div p');
      if (subtitle) subtitle.textContent = "Distribution across " + stats.applications + " total applications";
      var legend = document.querySelectorAll('section[aria-labelledby="app-status-heading"] dd');
      [accepted, pending, rejected].forEach(function (count, index) {
        if (legend[index]) {
          legend[index].textContent = String(count) + " (" + (total ? ((count / total) * 100).toFixed(1) : "0.0") + "%)";
        }
      });

      var categorySection = document.querySelector('section[aria-labelledby="jobs-category-heading"]');
      if (categorySection) {
        var categories = Object.keys(data.breakdowns.jobsByCategory || {})
          .map(function (key) { return { label: key, count: data.breakdowns.jobsByCategory[key] }; })
          .sort(function (a, b) { return b.count - a.count; })
          .slice(0, 4);
        var maxCategory = Math.max.apply(null, categories.map(function (c) { return c.count; }).concat([1]));
        var rows = categorySection.querySelectorAll('[class*="gap-gutter-sm"] > div');
        rows.forEach(function (row, index) {
          var category = categories[index];
          if (!category) return;
          var labelSpan = row.querySelector("span.text-light-primary");
          var countSpan = row.querySelector("span.tabular-nums");
          var bar = row.querySelector('[class*="h-full"]');
          if (labelSpan) labelSpan.textContent = category.label;
          if (countSpan) countSpan.textContent = category.count + " job" + (category.count === 1 ? "" : "s");
          if (bar) bar.className = bar.className.replace(/w-\[\d+%\]/, "w-[" + Math.max(6, Math.round((category.count / maxCategory) * 100)) + "%]");
        });
      }

      var topBody = document.querySelector('section[aria-labelledby="top-companies-heading"] tbody');
      rebuild(topBody, (data.topCompanies || []).slice(0, 4), function (row, company) {
        setText(row, 0, company.name);
        setText(row, 1, String(company.jobs));
        setText(row, 2, String(company.applications));
        setText(row, 3, String(company.accepted || 0));
      });

      var interviewSection = document.querySelector('section[aria-labelledby="interview-stats-heading"]');
      if (interviewSection) {
        var totalLabel = interviewSection.querySelector("span.tabular-nums");
        if (totalLabel) totalLabel.textContent = stats.interviews + " Total";
        var dd = interviewSection.querySelectorAll("dd");
        var byStatus = data.breakdowns.interviewsByStatus || {};
        var completed = byStatus.Completed || 0;
        var scheduled = byStatus.Scheduled || 0;
        var cancelled = byStatus.Cancelled || 0;
        if (dd[0]) dd[0].textContent = String(completed);
        if (dd[1]) dd[1].textContent = String(scheduled);
        if (dd[2]) dd[2].textContent = String(cancelled);
        if (dd[3]) dd[3].textContent = (stats.applications ? ((accepted / stats.applications) * 100).toFixed(1) : "0.0") + "%";
      }

      var monthlyBody = document.querySelector('section[aria-labelledby="monthly-activity-heading"] tbody');
      rebuild(monthlyBody, (data.monthlyApplications || []).slice().reverse(), function (row, month) {
        var date = new Date(month.month + "-01T00:00:00Z");
        var label = date.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
        setText(row, 0, label);
        setText(row, 1, "—");
        setText(row, 2, "—");
        setText(row, 3, "+" + month.count);
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Admin profile                                                       */
  /* ------------------------------------------------------------------ */
  function showProfileBanner(message, isError) {
    var banner = document.getElementById("profile-banner");
    var text = document.getElementById("profile-banner-text");
    var icon = document.getElementById("profile-banner-icon");
    if (!banner || !text) return;
    text.textContent = message;
    banner.className =
      "rounded-md px-gutter-md py-3 border flex items-center justify-between gap-gutter-md " +
      (isError
        ? "bg-light-error-container text-light-on-error-container border-light-error/30"
        : "bg-light-secondary-container text-light-on-secondary-container border-light-secondary/30");
    if (icon) icon.textContent = isError ? "error" : "check_circle";
    banner.removeAttribute("hidden");
    banner.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function adminProfile() {
    return api("/api/admin/profile").then(function (data) {
      var profile = data.profile;
      var name = document.getElementById("input-full-name");
      var email = document.getElementById("input-email");
      var phone = document.getElementById("input-phone");
      var address = document.getElementById("input-address");
      var heading = document.getElementById("profile-overview-heading");
      var overviewEmail = document.getElementById("overview-email");
      var avatarImg = document.getElementById("overview-avatar-img");
      var avatarInitials = document.getElementById("overview-avatar-initials");
      if (name) name.value = profile.name;
      if (email) email.value = profile.email;
      if (phone) phone.value = profile.phone;
      if (address) address.value = profile.address;
      if (heading) heading.textContent = profile.name || "Portal Administrator";
      if (overviewEmail) overviewEmail.textContent = profile.email;
      if (avatarImg && avatarInitials) {
        if (profile.avatarUrl) {
          avatarImg.src = profile.avatarUrl;
          avatarImg.removeAttribute("hidden");
          avatarInitials.setAttribute("hidden", "");
        } else {
          avatarImg.setAttribute("hidden", "");
          avatarInitials.removeAttribute("hidden");
          avatarInitials.textContent = initials(profile.name || "Administrator") || "AD";
        }
      }

      document.addEventListener(
        "submit",
        function (event) {
          var form = event.target;
          if (form.id === "personal-info-form") {
            event.preventDefault();
            event.stopImmediatePropagation();
            var payload = {
              name: name.value.trim(),
              email: email.value.trim(),
              phone: phone.value.trim(),
              address: address.value.trim(),
            };
            api("/api/admin/profile", { method: "PATCH", body: payload })
              .then(function () {
                if (heading) heading.textContent = payload.name;
                if (overviewEmail) overviewEmail.textContent = payload.email;
                showProfileBanner("Personal information saved to the database.", false);
              })
              .catch(function (error) {
                showProfileBanner(error.message, true);
              });
          } else if (form.id === "security-password-form") {
            event.preventDefault();
            event.stopImmediatePropagation();
            var current = document.getElementById("pw-current").value;
            var next = document.getElementById("pw-new").value;
            var confirm = document.getElementById("pw-confirm").value;
            if (next !== confirm) {
              showProfileBanner("New password and confirmation do not match.", true);
              return;
            }
            api("/api/admin/profile", {
              method: "PATCH",
              body: { currentPassword: current, newPassword: next },
            })
              .then(function () {
                document.getElementById("security-password-form").reset();
                showProfileBanner("Password updated successfully.", false);
              })
              .catch(function (error) {
                showProfileBanner(error.message, true);
              });
          }
        },
        true,
      );

      var picInput = document.getElementById("profile-pic-input");
      if (picInput) {
        picInput.addEventListener("change", function () {
          var file = picInput.files && picInput.files[0];
          if (!file) return;
          if (file.size > 2 * 1024 * 1024) {
            showProfileBanner("Choose an image smaller than 2 MB.", true);
            return;
          }
          var reader = new FileReader();
          reader.onload = function (event) {
            api("/api/admin/profile", { method: "PATCH", body: { avatarUrl: event.target.result } })
              .then(function () {
                showProfileBanner("Profile picture saved to the database.", false);
              })
              .catch(function (error) {
                showProfileBanner(error.message, true);
              });
          };
          reader.readAsDataURL(file);
        });
      }

      var removeBtn = document.getElementById("remove-pic-btn");
      if (removeBtn) {
        removeBtn.addEventListener("click", function () {
          api("/api/admin/profile", { method: "PATCH", body: { avatarUrl: null } })
            .then(function () {
              showProfileBanner("Profile picture removed.", false);
            })
            .catch(function (error) {
              showProfileBanner(error.message, true);
            });
        });
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Admin settings                                                      */
  /* ------------------------------------------------------------------ */
  function adminSettings() {
    return api("/api/admin/profile").then(function (data) {
      var profile = data.profile;
      var name = document.getElementById("admin-name");
      var email = document.getElementById("admin-email");
      if (name) name.value = profile.name;
      if (email) email.value = profile.email;

      var form = document.getElementById("admin-settings-form");
      if (!form) return;

      var saveBtn = document.getElementById("top-save-btn");
      function save() {
        var payload = {
          name: name ? name.value.trim() : undefined,
          email: email ? email.value.trim() : undefined,
        };
        var password = document.getElementById("new-password");
        var confirm = document.getElementById("confirm-password");
        if (password && confirm && password.value) {
          showNotice("Password changes are handled on the My Profile page.", true);
          return;
        }
        api("/api/admin/profile", { method: "PATCH", body: payload })
          .then(function () {
            var banner = document.getElementById("settings-banner");
            var text = document.getElementById("settings-banner-text");
            var icon = document.getElementById("settings-banner-icon");
            if (banner && text) {
              text.textContent = "Administrator settings saved to the database.";
              if (icon) icon.textContent = "check_circle";
              banner.className =
                "rounded-md px-gutter-md py-3 border flex items-center justify-between gap-gutter-md bg-light-secondary-container text-light-on-secondary-container border-light-secondary/30";
              banner.removeAttribute("hidden");
            }
          })
          .catch(function (error) {
            showNotice(error.message, true);
          });
      }

      if (saveBtn) {
        saveBtn.addEventListener("click", function (event) {
          event.preventDefault();
          save();
        });
      }
      document.addEventListener(
        "submit",
        function (event) {
          if (event.target === form) {
            event.preventDefault();
            event.stopImmediatePropagation();
            save();
          }
        },
        true,
      );
    });
  }

  /* ------------------------------------------------------------------ */
  /* Student browse jobs                                                 */
  /* ------------------------------------------------------------------ */
  function studentBrowseJobs() {
    return api("/api/student/jobs").then(function (data) {
      var jobs = data.jobs || [];
      var featuredGrid = document.getElementById("featured-jobs-grid");
      var latestGrid = document.getElementById("latest-jobs-grid");
      var template =
        (featuredGrid && featuredGrid.querySelector("[data-job-card]")) ||
        (latestGrid && latestGrid.querySelector("[data-job-card]"));
      if (!template) return;

      var featured = jobs.slice(0, 2);
      var latest = jobs.slice(2);

      function card(job) {
        var node = template.cloneNode(true);
        node.removeAttribute("hidden");
        node.setAttribute("data-category", job.category || "General");
        node.setAttribute("data-type", job.type);
        node.setAttribute("data-location", job.location || "");
        node.setAttribute("data-education", job.minQualification || "Any");
        node.setAttribute(
          "data-search",
          (job.title + " " + job.company + " " + job.skills.join(" ") + " " + job.location).toLowerCase(),
        );

        var avatar = node.querySelector("span");
        if (avatar) avatar.textContent = job.initials || initials(job.company);
        var title = node.querySelector("h3");
        if (title) title.textContent = job.title;
        var company = node.querySelector("h3 + p, p");
        if (company) company.textContent = job.company;

        var pills = node.querySelectorAll('[class*="rounded-full"]');
        if (pills[0]) pills[0].textContent = job.type;

        var meta = node.querySelectorAll('[class*="gap-x-gutter-md"] span');
        if (meta[0]) meta[0].textContent = (job.location || "—") + " · " + (job.workMode || "On-site");
        if (meta[1]) meta[1].textContent = "Posted " + fmtDate(job.postedAt);
        if (meta[2]) meta[2].textContent = job.deadline ? "Deadline " + fmtDate(job.deadline) : "Open until filled";

        var skillWrap = node.querySelectorAll('[class*="flex-wrap"]')[1];
        if (skillWrap) {
          skillWrap.innerHTML = job.skills
            .slice(0, 3)
            .map(function (skill) {
              return '<span class="px-2.5 py-0.5 rounded-full bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm text-light-on-surface">' + esc(skill) + "</span>";
            })
            .join("");
        }

        var details = node.querySelector("[data-details-btn]");
        if (details) {
          details.setAttribute("data-job-title", job.title);
          details.setAttribute("data-company", job.company);
          details.setAttribute("data-summary", job.description || "");
          details.addEventListener("click", function () {
            var modalTitle = document.getElementById("modal-job-title");
            var modalCompany = document.getElementById("modal-job-company");
            var modalSummary = document.getElementById("modal-job-summary");
            if (modalTitle) modalTitle.textContent = job.title;
            if (modalCompany) modalCompany.textContent = job.company;
            if (modalSummary) modalSummary.textContent = job.description || "No description provided.";
            openModal("job-details-modal");
          });
        }

        var apply = node.querySelector("[data-apply-btn]");
        if (apply) {
          var span = apply.querySelector("span") || apply;
          if (job.applied) {
            apply.disabled = true;
            apply.className =
              "flex-1 inline-flex items-center justify-center px-gutter-md py-2 rounded bg-light-surface-container text-light-on-surface-variant font-label text-label-md opacity-70";
            span.textContent = "Applied";
          } else {
            apply.addEventListener("click", function () {
              apply.disabled = true;
              api("/api/student/applications", { method: "POST", body: { jobId: job.id } })
                .then(function () {
                  span.textContent = "Applied";
                  apply.className =
                    "flex-1 inline-flex items-center justify-center px-gutter-md py-2 rounded bg-light-surface-container text-light-on-surface-variant font-label text-label-md opacity-70";
                  showNotice("Application submitted for " + job.title + ".", false);
                })
                .catch(function (error) {
                  apply.disabled = false;
                  showNotice(error.message, true);
                });
            });
          }
        }
        return node;
      }

      function fill(grid, list) {
        if (!grid) return;
        grid.querySelectorAll("[data-job-card]").forEach(function (node) {
          node.remove();
        });
        if (!list.length) {
          grid.innerHTML =
            '<p class="font-body text-body-sm text-light-on-surface-variant">No open roles match this filter.</p>';
          return;
        }
        list.forEach(function (job) {
          grid.appendChild(card(job));
        });
      }

      function renderAll() {
        fill(featuredGrid, featured);
        fill(latestGrid, latest);
      }
      renderAll();

      [["#filter-category", "data-category", function (j) { return j.category; }],
        ["#filter-type", "data-type", function (j) { return j.type; }],
        ["#filter-location", "data-location", function (j) { return j.location; }]].forEach(function (entry) {
        repopulateSelect(
          document.querySelector(entry[0]),
          jobs.map(entry[2]),
        );
      });

      function applyFilters() {
        var query = (document.getElementById("job-search-input") || {}).value || "";
        query = query.trim().toLowerCase();
        var category = (document.getElementById("filter-category") || {}).value || "all";
        var type = (document.getElementById("filter-type") || {}).value || "all";
        var locationFilter = (document.getElementById("filter-location") || {}).value || "all";
        var count = 0;
        Array.prototype.forEach.call(document.querySelectorAll("[data-job-card]"), function (node) {
          var ok =
            (!query || (node.getAttribute("data-search") || "").indexOf(query) !== -1) &&
            (category === "all" || node.getAttribute("data-category") === category) &&
            (type === "all" || node.getAttribute("data-type") === type) &&
            (locationFilter === "all" || node.getAttribute("data-location") === locationFilter);
          if (ok) {
            node.removeAttribute("hidden");
            count += 1;
          } else {
            node.setAttribute("hidden", "");
          }
        });
        var results = document.getElementById("results-count");
        if (results) results.textContent = "Showing " + count + " matching opportunit" + (count === 1 ? "y" : "ies");
        var empty = document.getElementById("empty-state");
        if (empty) {
          if (count === 0) empty.removeAttribute("hidden");
          else empty.setAttribute("hidden", "");
        }
      }

      ["job-search-input"].forEach(function (id) {
        var input = document.getElementById(id);
        if (input) input.addEventListener("input", applyFilters);
      });
      ["filter-category", "filter-type", "filter-location", "filter-education"].forEach(function (id) {
        var select = document.getElementById(id);
        if (select) select.addEventListener("change", applyFilters);
      });
      var reset = document.getElementById("reset-filters-btn");
      if (reset) {
        reset.addEventListener("click", function () {
          ["filter-category", "filter-type", "filter-location", "filter-education"].forEach(function (id) {
            var select = document.getElementById(id);
            if (select) select.value = "all";
          });
          var input = document.getElementById("job-search-input");
          if (input) input.value = "";
          applyFilters();
        });
      }
      applyFilters();

      bindClose("close-modal-btn", "job-details-modal");
      bindClose("modal-close-footer-btn", "job-details-modal");
    });
  }

  /* ------------------------------------------------------------------ */
  /* Student applications                                                */
  /* ------------------------------------------------------------------ */
  function studentApplications() {
    return api("/api/student/applications").then(function (data) {
      var applications = data.applications || [];
      var pending = applications.filter(function (a) {
        return a.status === "Under Review";
      }).length;
      var shortlisted = applications.filter(function (a) {
        return a.status === "Shortlisted" || a.status === "Interview Scheduled" || a.status === "Accepted";
      }).length;
      var rejected = applications.filter(function (a) { return a.status === "Rejected"; }).length;
      var setStat = function (id, value) {
        var node = document.getElementById(id);
        if (node) node.textContent = String(value);
      };
      setStat("stat-total", applications.length);
      setStat("stat-pending", pending);
      setStat("stat-shortlisted", shortlisted);
      setStat("stat-rejected", rejected);

      function uiStatus(status) {
        if (status === "Shortlisted") return "shortlisted";
        if (status === "Accepted") return "accepted";
        if (status === "Rejected") return "rejected";
        if (status === "Interview Scheduled") return "interview";
        return "pending";
      }
      function label(status) {
        return status === "Under Review" ? "Pending" : status;
      }
      function kind(status) {
        var key = uiStatus(status);
        return key === "shortlisted"
          ? "approved"
          : key === "accepted"
            ? "success"
            : key === "interview"
              ? "info"
              : key === "rejected"
                ? "danger"
                : "pending";
      }

      var tbody = document.querySelector("[data-app-row]")
        ? document.querySelector("[data-app-row]").parentNode
        : null;
      rebuild(tbody, applications, function (row, app) {
        var key = uiStatus(app.status);
        row.setAttribute("data-app-row", "");
        row.setAttribute("data-status", key);
        row.setAttribute("data-search", (app.jobTitle + " " + app.company).toLowerCase());
        row.setAttribute("data-title", app.jobTitle);
        row.setAttribute("data-company", app.company);
        row.setAttribute("data-type", app.jobType || "—");
        row.setAttribute("data-applied", fmtDate(app.appliedAt));
        row.setAttribute("data-updated", fmtDate(app.appliedAt));
        row.setAttribute("data-note", app.status === "Under Review" ? "Your application is being reviewed by the employer." : "Status updated by the employer.");

        setText(row, 0, app.jobTitle);
        setText(row, 1, app.company);
        setText(row, 2, app.jobType || "—");
        setText(row, 3, fmtDate(app.appliedAt));
        setHtml(row, 4, badge(label(app.status), kind(app.status)));
        setText(row, 5, fmtDate(app.appliedAt));
        setHtml(
          row,
          6,
          '<div class="inline-flex items-center justify-end gap-gutter-xs">' +
            btn("View Details", BTN_GHOST, "data-view-details") +
            '<a href="/student/browse-jobs" target="_top" class="px-2.5 py-1 rounded text-light-secondary font-label text-label-sm hover:underline">View Job</a>' +
            "</div>",
        );

        var view = row.querySelector("[data-view-details]");
        if (view) {
          view.addEventListener("click", function () {
            var map = {
              "detail-job-title": app.jobTitle,
              "detail-company-name": app.company,
              "detail-applied-date": fmtDate(app.appliedAt),
              "detail-updated-date": fmtDate(app.appliedAt),
              "detail-note": app.status === "Under Review" ? "Your application is being reviewed by the employer." : "Status updated by the employer.",
            };
            Object.keys(map).forEach(function (id) {
              var node = document.getElementById(id);
              if (node) node.textContent = map[id];
            });
            var pill = document.getElementById("detail-status-badge");
            if (pill) {
              pill.textContent = label(app.status);
              pill.className = "inline-flex items-center px-2.5 py-0.5 rounded-full " + PILL[kind(app.status)] + " font-label text-label-sm";
            }
          });
        }
      });

      bindFilters({
        rows: function () {
          return Array.prototype.slice.call(document.querySelectorAll("[data-app-row]"));
        },
        searchInputs: ["#app-search-input"],
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Student interviews                                                  */
  /* ------------------------------------------------------------------ */
  function studentInterviews() {
    return api("/api/student/interviews").then(function (data) {
      var interviews = data.interviews || [];
      var list = document.querySelector('section[aria-label="Scheduled interviews"]');
      if (!list) return;
      var template = list.querySelector("[data-interview-card]");
      if (!template) return;
      list.querySelectorAll("[data-interview-card]").forEach(function (node) {
        node.remove();
      });

      function uiStatus(status) {
        if (status === "Completed") return "completed";
        if (status === "Cancelled") return "cancelled";
        return "upcoming";
      }
      function kind(status) {
        var key = uiStatus(status);
        return key === "upcoming" ? "approved" : key === "completed" ? "success" : "danger";
      }

      interviews.forEach(function (interview) {
        var node = template.cloneNode(true);
        var key = uiStatus(interview.status);
        node.setAttribute("data-status", key);
        node.setAttribute("data-search", (interview.company + " " + interview.jobTitle).toLowerCase());

        var avatar = node.querySelector("span");
        if (avatar) avatar.textContent = initials(interview.company);
        var title = node.querySelector("h2");
        if (title) title.textContent = interview.jobTitle;
        var company = node.querySelector("h2 + p, p");
        if (company) company.textContent = interview.company;

        var pills = node.querySelectorAll('[class*="rounded-full"]');
        if (pills[0]) pills[0].textContent = interview.mode || "Interview";
        if (pills[1]) {
          pills[1].textContent = key === "upcoming" ? "Upcoming" : key === "completed" ? "Completed" : "Cancelled";
          pills[1].className = "px-2.5 py-0.5 rounded-full " + PILL[kind(interview.status)] + " font-label text-label-sm";
        }

        var meta = node.querySelectorAll('[class*="grid-cols-3"] span:last-child');
        if (meta[0]) meta[0].textContent = interview.date;
        if (meta[1]) meta[1].textContent = interview.time;
        if (meta[2]) meta[2].textContent = interview.location || "—";

        var note = node.querySelector("p:not([class*=tabular])");
        var paragraphs = node.querySelectorAll("p");
        if (paragraphs.length) {
          var instruction = interview.notes || "No additional instructions were shared by the employer.";
          paragraphs[paragraphs.length - 1].innerHTML =
            '<strong class="font-label text-light-primary">Additional Instructions:</strong> ' + esc(instruction);
        }

        var detailsBtn = node.querySelector("[data-details-btn]");
        if (detailsBtn) {
          detailsBtn.setAttribute("data-company", interview.company);
          detailsBtn.setAttribute("data-role", interview.jobTitle);
          detailsBtn.setAttribute("data-date", interview.date);
          detailsBtn.setAttribute("data-time", interview.time);
          detailsBtn.setAttribute("data-type", interview.mode || "In-person");
          detailsBtn.setAttribute("data-location", interview.location || "");
          detailsBtn.setAttribute("data-status", key === "upcoming" ? "Upcoming" : key === "completed" ? "Completed" : "Cancelled");
          detailsBtn.setAttribute("data-instructions", interview.notes || "No additional instructions.");
          detailsBtn.addEventListener("click", function () {
            var map = {
              "modal-company": interview.company,
              "modal-role": interview.jobTitle,
              "modal-date": interview.date,
              "modal-time": interview.time,
              "modal-type": interview.mode || "In-person",
              "modal-location": interview.location || "—",
              "modal-status": key === "upcoming" ? "Upcoming" : key === "completed" ? "Completed" : "Cancelled",
              "modal-instructions": interview.notes || "No additional instructions.",
            };
            Object.keys(map).forEach(function (id) {
              var node = document.getElementById(id);
              if (node) node.textContent = map[id];
            });
            openModal("interview-details-modal");
          });
        }

        var join = node.querySelector('a[href*="meet"], a[target="_blank"]');
        if (join) {
          if (interview.mode && interview.mode.toLowerCase().indexOf("online") !== -1 && interview.location) {
            join.href = interview.location.indexOf("http") === 0 ? interview.location : "https://" + interview.location;
          } else {
            join.remove();
          }
        }

        var reschedule = node.querySelector("[data-reschedule-btn]");
        if (reschedule) reschedule.remove();
        var cancel = node.querySelector("[data-cancel-btn]");
        if (cancel) cancel.remove();

        list.appendChild(node);
      });

      function filter() {
        var query = (document.getElementById("interview-search-input") || {}).value || "";
        var lower = query.trim().toLowerCase();
        Array.prototype.forEach.call(list.querySelectorAll("[data-interview-card]"), function (node) {
          var haystack = (node.getAttribute("data-search") || "") + " " + node.textContent.toLowerCase();
          if (!lower || haystack.indexOf(lower) !== -1) node.removeAttribute("hidden");
          else node.setAttribute("hidden", "");
        });
      }
      var search = document.getElementById("interview-search-input");
      if (search) search.addEventListener("input", filter);

      document.querySelectorAll("[data-filter-btn]").forEach(function (button) {
        button.addEventListener("click", function () {
          var status = button.getAttribute("data-filter-btn");
          document.querySelectorAll("[data-filter-btn]").forEach(function (node) {
            node.classList.remove("bg-light-primary", "text-light-on-primary");
            node.classList.add("bg-light-surface", "border", "border-light-outline-variant", "text-light-on-surface-variant");
          });
          button.classList.remove("bg-light-surface", "border", "border-light-outline-variant", "text-light-on-surface-variant");
          button.classList.add("bg-light-primary", "text-light-on-primary");
          Array.prototype.forEach.call(list.querySelectorAll("[data-interview-card]"), function (node) {
            if (status === "all" || node.getAttribute("data-status") === status) node.removeAttribute("hidden");
            else node.setAttribute("hidden", "");
          });
        });
      });

      bindClose("close-details-modal", "interview-details-modal");
      bindClose("close-details-footer", "interview-details-modal");
      filter();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Student notifications                                               */
  /* ------------------------------------------------------------------ */
  function studentNotifications() {
    return api("/api/student/notifications").then(function (data) {
      var notifications = data.notifications || [];
      var list = document.querySelector('section[aria-label="Notification list"]');
      if (!list) return;
      var template = list.querySelector("[data-notif-card]");
      if (!template) return;
      list.querySelectorAll("[data-notif-card]").forEach(function (node) {
        node.remove();
      });

      function unreadCount() {
        return notifications.filter(function (n) { return !n.read; }).length;
      }
      function refreshBadges() {
        var count = unreadCount();
        var badge = document.getElementById("page-unread-badge");
        if (badge) badge.textContent = count + " Unread";
        var dot = document.getElementById("header-unread-dot");
        if (dot) {
          if (count) dot.removeAttribute("hidden");
          else dot.setAttribute("hidden", "");
        }
        var side = document.getElementById("sidebar-unread-count");
        if (side) {
          side.textContent = String(count);
          if (!count) side.setAttribute("hidden", "");
          else side.removeAttribute("hidden");
        }
      }

      notifications.forEach(function (notification) {
        var node = template.cloneNode(true);
        node.setAttribute("data-status", notification.read ? "read" : "unread");
        node.setAttribute("data-search", (notification.title + " " + notification.message).toLowerCase());
        node.className =
          notification.read
            ? "bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col sm:flex-row sm:items-start justify-between gap-gutter-md"
            : "bg-light-surface border border-light-secondary/40 rounded-md p-gutter-lg flex flex-col sm:flex-row sm:items-start justify-between gap-gutter-md";

        var icon = node.querySelector(".material-symbols-outlined");
        if (icon) icon.textContent = notification.icon || "notifications";
        var title = node.querySelector("h2");
        if (title) title.textContent = notification.title;
        var description = node.querySelector("p");
        if (description) description.textContent = notification.message;
        var time = node.querySelector("span.tabular-nums");
        if (time) time.textContent = fmtDateTime(notification.createdAt);

        var readBadge = node.querySelector("[data-read-badge]");
        if (readBadge) {
          if (notification.read) {
            readBadge.textContent = "Read";
            readBadge.className = "px-2 py-0.5 rounded-full " + PILL.pending + " font-label text-label-sm";
          } else {
            readBadge.textContent = "Unread";
            readBadge.className = "px-2 py-0.5 rounded-full " + PILL.approved + " font-label text-label-sm";
          }
        }

        var markRead = node.querySelector("[data-mark-read-btn]");
        if (markRead) {
          if (notification.read) {
            markRead.remove();
          } else {
            markRead.addEventListener("click", function () {
              markRead.disabled = true;
              api("/api/student/notifications", { method: "PATCH", body: { id: notification.id } })
                .then(function () {
                  notification.read = true;
                  node.setAttribute("data-status", "read");
                  node.className =
                    "bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col sm:flex-row sm:items-start justify-between gap-gutter-md";
                  markRead.remove();
                  if (readBadge) {
                    readBadge.textContent = "Read";
                    readBadge.className = "px-2 py-0.5 rounded-full " + PILL.pending + " font-label text-label-sm";
                  }
                  refreshBadges();
                })
                .catch(function (error) {
                  markRead.disabled = false;
                  showNotice(error.message, true);
                });
            });
          }
        }

        var del = node.querySelector("[data-delete-btn]");
        if (del) del.remove();

        var details = node.querySelector("[data-details-btn]");
        if (details) {
          details.addEventListener("click", function () {
            var modalTitle = document.getElementById("modal-notif-title");
            var modalTime = document.getElementById("modal-notif-time");
            var modalDesc = document.getElementById("modal-notif-desc");
            if (modalTitle) modalTitle.textContent = notification.title;
            if (modalTime) modalTime.textContent = fmtDateTime(notification.createdAt);
            if (modalDesc) modalDesc.textContent = notification.message;
            openModal("notif-details-modal");
          });
        }

        list.appendChild(node);
      });

      refreshBadges();

      function filter() {
        var query = (document.getElementById("notif-search-input") || {}).value || "";
        var lower = query.trim().toLowerCase();
        Array.prototype.forEach.call(list.querySelectorAll("[data-notif-card]"), function (node) {
          var haystack = (node.getAttribute("data-search") || "") + " " + node.textContent.toLowerCase();
          if (!lower || haystack.indexOf(lower) !== -1) node.removeAttribute("hidden");
          else node.setAttribute("hidden", "");
        });
      }
      var search = document.getElementById("notif-search-input");
      if (search) search.addEventListener("input", filter);

      document.querySelectorAll("[data-filter-btn]").forEach(function (button) {
        button.addEventListener("click", function () {
          var status = button.getAttribute("data-filter-btn");
          document.querySelectorAll("[data-filter-btn]").forEach(function (node) {
            node.classList.remove("bg-light-primary", "text-light-on-primary");
            node.classList.add("bg-light-surface", "border", "border-light-outline-variant", "text-light-on-surface-variant");
          });
          button.classList.remove("bg-light-surface", "border", "border-light-outline-variant", "text-light-on-surface-variant");
          button.classList.add("bg-light-primary", "text-light-on-primary");
          Array.prototype.forEach.call(list.querySelectorAll("[data-notif-card]"), function (node) {
            if (status === "all" || node.getAttribute("data-status") === status) node.removeAttribute("hidden");
            else node.setAttribute("hidden", "");
          });
        });
      });

      var markAll = document.getElementById("mark-all-read-btn");
      if (markAll) {
        markAll.addEventListener("click", function () {
          var unread = notifications.filter(function (n) { return !n.read; });
          if (!unread.length) {
            showNotice("You have no unread notifications.", false);
            return;
          }
          markAll.disabled = true;
          Promise.all(
            unread.map(function (notification) {
              return api("/api/student/notifications", { method: "PATCH", body: { id: notification.id } });
            }),
          )
            .then(function () {
              location.reload();
            })
            .catch(function (error) {
              markAll.disabled = false;
              showNotice(error.message, true);
            });
        });
      }

      bindClose("close-notif-modal", "notif-details-modal");
      bindClose("close-notif-footer", "notif-details-modal");
      filter();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Student settings                                                    */
  /* ------------------------------------------------------------------ */
  function studentSettings() {
    return api("/api/student/profile").then(function (data) {
      var profile = data.profile;
      var name = document.getElementById("full-name");
      var email = document.getElementById("email-address");
      var phone = document.getElementById("phone-number");
      if (name) name.value = profile.fullName;
      if (email) email.value = profile.email;
      if (phone) phone.value = profile.phone;

      function banner(message, isError) {
        var node = document.getElementById("status-banner");
        var text = document.getElementById("status-banner-text");
        if (!node || !text) return;
        text.textContent = message;
        node.className =
          "rounded-md px-gutter-md py-3 flex items-center justify-between gap-gutter-md border " +
          (isError
            ? "bg-light-error-container border-light-error/30 text-light-on-error-container"
            : "bg-light-secondary-container border-light-secondary/30 text-light-on-secondary-container");
        node.removeAttribute("hidden");
      }

      var form = document.getElementById("student-settings-form");
      if (!form) return;

      document.addEventListener(
        "submit",
        function (event) {
          if (event.target !== form) return;
          event.preventDefault();
          event.stopImmediatePropagation();

          var payload = {
            fullName: name ? name.value.trim() : undefined,
            email: email ? email.value.trim() : undefined,
            phone: phone ? phone.value.trim() : undefined,
          };
          var current = document.getElementById("current-password");
          var next = document.getElementById("change-password");
          var confirm = document.getElementById("confirm-new-password");
          if (next && next.value) {
            if (!current || !current.value) {
              banner("Enter your current password to set a new one.", true);
              return;
            }
            if (next.value !== (confirm ? confirm.value : "")) {
              banner("New password and confirmation do not match.", true);
              return;
            }
            payload.currentPassword = current.value;
            payload.newPassword = next.value;
          }

          api("/api/student/profile", { method: "PATCH", body: payload })
            .then(function () {
              if (current) current.value = "";
              if (next) next.value = "";
              if (confirm) confirm.value = "";
              banner("Your account settings were saved to the database.", false);
            })
            .catch(function (error) {
              banner(error.message, true);
            });
        },
        true,
      );

      var logoutAll = document.getElementById("logout-all-btn");
      if (logoutAll) {
        logoutAll.addEventListener("click", function () {
          api("/api/auth/logout", { method: "POST", body: {} })
            .then(function () {
              location.href = "/student/login";
            })
            .catch(function (error) {
              showNotice(error.message, true);
            });
        });
      }

      var download = document.getElementById("download-data-btn");
      if (download) {
        download.addEventListener("click", function () {
          Promise.all([api("/api/student/applications"), api("/api/student/interviews")])
            .then(function (results) {
              var payload = {
                exportedAt: new Date().toISOString(),
                profile: profile,
                applications: results[0].applications,
                interviews: results[1].interviews,
              };
              var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
              var url = URL.createObjectURL(blob);
              var link = document.createElement("a");
              link.href = url;
              link.download = "biit-job-fair-data-export.json";
              document.body.appendChild(link);
              link.click();
              link.remove();
              URL.revokeObjectURL(url);
              banner("Your data export has been downloaded.", false);
            })
            .catch(function (error) {
              showNotice(error.message, true);
            });
        });
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Dispatch                                                            */
  /* ------------------------------------------------------------------ */
  var handlers = {
    "/admin-dashboard": adminDashboard,
    "/admin-manage-students": adminStudents,
    "/admin-manage-companies": adminCompanies,
    "/admin-manage-jobs": adminJobs,
    "/admin-manage-applications": adminApplications,
    "/admin-manage-interviews": adminInterviews,
    "/admin-reports-analytics": adminReports,
    "/admin-profile": adminProfile,
    "/admin-settings": adminSettings,
    "/student-browse-jobs": studentBrowseJobs,
    "/student-my-applications": studentApplications,
    "/student-interviews": studentInterviews,
    "/student-notifications": studentNotifications,
    "/student-settings": studentSettings,
  };

  function navigateTo(route) {
    window.top && (window.top.location.href = route);
  }

  function handleNavigation(event) {
    var anchor = event.target.closest("a");
    if (!anchor) return;
    var href = anchor.getAttribute("href");
    if (!href) return;

    var mapped = false;
    if (href.match(/\.\.\/student-dashboard\/StudentDashboard\.html/)) {
      navigateTo("/student/dashboard" + (href.match(/#.+$/) || [""])[0]);
      mapped = true;
    } else if (href.match(/\.\.\/student-profile\/StudentProfile\.html/)) {
      navigateTo("/student/profile");
      mapped = true;
    } else if (href.match(/\.\.\/browse-jobs\/BrowseJobs\.html/)) {
      navigateTo("/student/browse-jobs");
      mapped = true;
    } else if (href.match(/\.\.\/my-applications\/MyApplications\.html/)) {
      navigateTo("/student/applications");
      mapped = true;
    } else if (href.match(/\.\.\/student-interviews\/StudentInterviews\.html/)) {
      navigateTo("/student/interviews");
      mapped = true;
    } else if (href.match(/\.\.\/student-notifications\/StudentNotifications\.html/)) {
      navigateTo("/student/notifications");
      mapped = true;
    }

    if (mapped) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  function start() {
    if (window[BRIDGE_FLAG]) return;
    window[BRIDGE_FLAG] = true;
    var handler = handlers[PAGE];
    if (!handler) return;
    handler().catch(function (error) {
      console.error("[portal-bridge]", error);
      if (error && error.status === 401) {
        var login = PAGE.indexOf("/admin") === 0 ? "/admin/login" : "/student/login";
        location.href = login;
      } else {
        showNotice(error.message || "Could not load live data.", true);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
