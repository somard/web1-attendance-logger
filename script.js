
/*
  Attendance Logger (Beginner-Friendly Version)
  ---------------------------------------------
  What it does:
  - Lets a student press a button to log today's time.
  - Only logs on the allowed dates: Sept 29, 2025 → Oct 29, 2025 (inclusive).
  - Each student can log at most once per day.
  - Saves data in the browser using localStorage (so it stays after refresh).

  How to use:
  - Your HTML must have elements with IDs:
    nameSelect, logBtn, status, historyBody
  - Include this file with: <script src="attendance.simple.js" defer></script>
*/

// ===== 1) Date helpers (LOCAL time only) =====

// Make a YYYY-MM-DD string from a Date using LOCAL time (no timezones/UTC).
function toISODateLocal(date) {
  // Force to local midnight to avoid time-of-day surprises
  var d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  var y = d.getFullYear();
  var m = String(d.getMonth() + 1).padStart(2, "0");
  var day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day; // e.g., "2025-09-29"
}

// Return today's date in YYYY-MM-DD (LOCAL).
function todayISO() {
  return toISODateLocal(new Date());
}

// Turn "YYYY-MM-DD" into something like "9/29/2025" for display.
function prettyDate(iso) {
  var parts = iso.split("-");
  var y = parseInt(parts[0], 10);
  var m = parseInt(parts[1], 10) - 1; // JS months start at 0
  var d = parseInt(parts[2], 10);
  var dt = new Date(y, m, d);
  return dt.toLocaleDateString(); // uses your computer's locale
}

// Build an array of ISO date strings from start to end (inclusive) in LOCAL time.
function buildDateList(startYear, startMonthIndex, startDay, endYear, endMonthIndex, endDay) {
  var list = [];
  var cur = new Date(startYear, startMonthIndex, startDay);
  var end = new Date(endYear, endMonthIndex, endDay);

  // Normalize both to local midnight
  cur.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  while (cur <= end) {
    list.push(toISODateLocal(cur));
    cur.setDate(cur.getDate() + 1); // move to next day
  }
  return list;
}

// Our fixed window: Sept 29, 2025 (month 8) → Oct 29, 2025 (month 9)
var ALLOWED_DATES = buildDateList(2025, 8, 29, 2025, 9, 29);

// ===== 2) Small DOM helpers =====

function $(id) {
  return document.getElementById(id);
}

function setStatus(msg) {
  var box = $("status");
  if (!box) return;
  box.textContent = msg || "";
  if (msg) {
    setTimeout(function () {
      if (box.textContent === msg) box.textContent = "";
    }, 3000);
  }
}

// ===== 3) localStorage helpers =====

function keyFor(name) {
  return "attendance_" + name;
}

function loadData(name) {
  try {
    var raw = localStorage.getItem("attendance_" + name)
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function saveData(name, obj) {
  localStorage.setItem(keyFor(name), JSON.stringify(obj));
}

// ===== 4) Render the table =====

function renderHistory(name) {
  var tbody = $("historyBody");
  if (!tbody) return;
  tbody.innerHTML = "";
  if (!name) return;

  var data = loadData(name);

  for (var i = 0; i < ALLOWED_DATES.length; i++) {
    var day = ALLOWED_DATES[i];

    var tr = document.createElement("tr");

    var tdDate = document.createElement("td");
    tdDate.textContent = prettyDate(day);

    var tdStatus = document.createElement("td");
    if (data[day]) {
      // Already logged
      tdStatus.innerHTML = '<span class="present">Present</span> — ' + data[day];
    } else {
      tdStatus.innerHTML = '<span class="absent">Absent</span>';
    }

    tr.appendChild(tdDate);
    tr.appendChild(tdStatus);
    tbody.appendChild(tr);
  }
}

// ===== 5) Hook up the page after it loads =====

window.addEventListener("DOMContentLoaded", function () {
  var nameSelect = $("nameSelect");
  var logBtn = $("logBtn");

  if (!nameSelect || !logBtn) return;

  // Start state
  logBtn.disabled = !nameSelect.value;

  // If a name is chosen, show their history
  renderHistory(nameSelect.value || "");

  // When the student is changed in the menu
  nameSelect.addEventListener("change", function () {
    logBtn.disabled = !nameSelect.value;
    if (nameSelect.value) {
      setStatus('Viewing history for "' + nameSelect.value + '".');
    }
    renderHistory(nameSelect.value || "");
  });

  // When the "Log My Time" button is pressed
  logBtn.addEventListener("click", function () {
    var name = nameSelect.value;
    if (!name) return;

    var dateKey = todayISO(); // e.g., "2025-09-29"

    // Only allow logging if today is in the allowed window
    var isAllowed = ALLOWED_DATES.indexOf(dateKey) !== -1;
    if (!isAllowed) {
      setStatus("Today (" + prettyDate(dateKey) + ") is not within the scheduled 9/29/2025–10/29/2025 range.");
      return;
    }

    // Load existing data for this student
    var data = loadData(name);

    // Allow only one log per day per student
    if (data[dateKey]) {
      setStatus('Already logged for "' + name + '" on ' + prettyDate(dateKey) + ": " + data[dateKey] + ".");
      return;
    }

    // Save the current local date/time as the log value
    var stamp = new Date().toLocaleString();
    data[dateKey] = stamp;
    saveData(name, data);

    setStatus('Logged ' + stamp + ' for "' + name + '" on ' + prettyDate(dateKey) + ".");
    renderHistory(name);
  });
});
