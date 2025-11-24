/* =========================
   Course class (rubric)
   ========================= */
class Course {
  constructor({ id, title, department, level, credits, instructor, description, semester }) {
    this.id = id ?? "N/A";
    this.title = title ?? "Untitled";
    this.department = department ?? "Unknown";
    this.level = level ?? "N/A";
    this.credits = credits ?? "N/A";
    this.instructor = instructor ?? "TBA";
    this.description = description ?? "No description provided.";
    this.semester = semester ?? "Unknown";
  }

  // required details format (matches screenshot)
  detailsHTML() {
    return `
      <h2>${this.id}</h2>
      <p><strong>Title:</strong> ${this.title}</p>
      <p><strong>Department:</strong> ${this.department}</p>
      <p><strong>Level:</strong> ${this.level}</p>
      <p><strong>Credits:</strong> ${this.credits}</p>
      <p><strong>Instructor:</strong> ${this.instructor ?? "TBA"}</p>
      <p><strong>Semester:</strong> ${this.semester}</p>
      <p class="details-desc">${this.description}</p>
    `;
  }

  semesterKey() {
    const order = { Winter: 1, Spring: 2, Summer: 3, Fall: 4 };
    const parts = String(this.semester).trim().split(/\s+/);
    const season = parts[0];
    const year = parseInt(parts[1], 10);
    if (!order[season] || Number.isNaN(year)) return Number.MAX_SAFE_INTEGER;
    return year * 10 + order[season];
  }
}

/* =========================
   State
   ========================= */
let allCourses = [];
let filteredCourses = [];
let activeId = null;

/* =========================
   DOM refs
   ========================= */
const fileInput = document.getElementById("file-input");
const fileNameSpan = document.getElementById("file-name");
const errorBox = document.getElementById("error-box");
const listMeta = document.getElementById("list-meta");
const courseList = document.getElementById("course-list");
const detailsBox = document.getElementById("course-details");

const filterDept = document.getElementById("filter-dept");
const filterLevel = document.getElementById("filter-level");
const filterCredits = document.getElementById("filter-credits");
const filterInstructor = document.getElementById("filter-instructor");
const sortBy = document.getElementById("sort-by");
const resetBtn = document.getElementById("reset-btn");

/* =========================
   Error helpers
   ========================= */
function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove("hidden");
}
function clearError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

/* =========================
   Load JSON via FileReader
   ========================= */
fileInput.addEventListener("change", (e) => {
  clearError();
  const file = e.target.files[0];
  if (!file) {
    showError("No file selected.");
    fileNameSpan.textContent = "No file loaded";
    return;
  }
  fileNameSpan.textContent = file.name;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const raw = JSON.parse(reader.result);
      if (!Array.isArray(raw)) {
        showError("Invalid JSON file format.");
        return;
      }
      allCourses = raw.map(obj => new Course(obj));
      filteredCourses = [...allCourses];
      activeId = null;

      populateFilterOptions(allCourses);
      applyFiltersAndSort();
      detailsBox.innerHTML = "<p>Select a course on the left.</p>";
    } catch {
      showError("Invalid JSON file format.");
    }
  };
  reader.onerror = () => showError("File could not be read.");
  reader.readAsText(file);
});

/* =========================
   Populate filters using Set
   ========================= */
function populateFilterOptions(courses) {
  const deptSet = new Set();
  const levelSet = new Set();
  const creditSet = new Set();
  const instructorSet = new Set();

  courses.forEach(c => {
    if (c.department) deptSet.add(c.department);
    if (c.level !== "N/A") levelSet.add(String(c.level));
    if (c.credits !== "N/A") creditSet.add(String(c.credits));
    if (c.instructor) instructorSet.add(c.instructor);
  });

  const fill = (select, values, sorter = null) => {
    select.querySelectorAll("option:not(:first-child)").forEach(o => o.remove());
    let arr = [...values];
    if (sorter) arr.sort(sorter); else arr.sort();
    arr.forEach(v => {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = v;
      select.appendChild(opt);
    });
  };

  fill(filterDept, deptSet);
  fill(filterLevel, levelSet, (a,b)=>Number(a)-Number(b));
  fill(filterCredits, creditSet, (a,b)=>Number(a)-Number(b));
  fill(filterInstructor, instructorSet);
}

/* =========================
   Filtering with filter()
   ========================= */
function applyFilters() {
  const d = filterDept.value;
  const l = filterLevel.value;
  const c = filterCredits.value;
  const i = filterInstructor.value;

  filteredCourses = allCourses.filter(course => {
    const okD = !d || course.department === d;
    const okL = !l || String(course.level) === l;
    const okC = !c || String(course.credits) === c;
    const okI = !i || course.instructor === i;
    return okD && okL && okC && okI;
  });
}

/* =========================
   Sorting with sort()
   ========================= */
function applySort() {
  const mode = sortBy.value;
  if (mode === "none") return;

  filteredCourses.sort((a, b) => {
    switch (mode) {
      case "id-asc": return a.id.localeCompare(b.id);
      case "id-desc": return b.id.localeCompare(a.id);
      case "title-asc": return a.title.localeCompare(b.title);
      case "title-desc": return b.title.localeCompare(a.title);
      case "semester-asc": return a.semesterKey() - b.semesterKey();
      case "semester-desc": return b.semesterKey() - a.semesterKey();
      default: return 0;
    }
  });
}

/* =========================
   Render list and details
   ========================= */
function renderList() {
  courseList.innerHTML = "";

  if (allCourses.length === 0) {
    listMeta.textContent = "No data loaded.";
    return;
  }

  listMeta.textContent = `${filteredCourses.length} / ${allCourses.length} courses shown.`;

  if (filteredCourses.length === 0) return;

  filteredCourses.forEach(course => {
    const li = document.createElement("li");
    li.className = "course-item" + (course.id === activeId ? " active" : "");
    li.textContent = course.id;

    li.addEventListener("click", () => {
      activeId = course.id;
      detailsBox.innerHTML = course.detailsHTML();
      renderList(); // refresh highlight
    });

    courseList.appendChild(li);
  });
}

/* =========================
   Master update
   ========================= */
function applyFiltersAndSort() {
  applyFilters();
  applySort();
  renderList();
}

/* =========================
   Events
   ========================= */
[filterDept, filterLevel, filterCredits, filterInstructor]
  .forEach(sel => sel.addEventListener("change", applyFiltersAndSort));
sortBy.addEventListener("change", applyFiltersAndSort);

resetBtn.addEventListener("click", () => {
  filterDept.value = "";
  filterLevel.value = "";
  filterCredits.value = "";
  filterInstructor.value = "";
  sortBy.value = "none";
  activeId = null;
  applyFiltersAndSort();
  detailsBox.innerHTML = "<p>Select a course on the left.</p>";
});
