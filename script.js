
const endpoint = "https://script.google.com/macros/s/AKfycbyhKAz4lprmMpnzrPa2A6TpkMJ7YIHq8aw8d3M0-00jWK75W-JuyhhnwDZQlVsR4pjLPw/exec";



// Fetch employee names and render UI
fetch(endpoint)
  .then(res => res.json())
  .then(names => {
    const container = document.getElementById("employeeContainer");
    names.forEach((name, index) => {
      const id = `emp${index + 1}`;
      container.innerHTML += `
        <div class="employee-box">
          <div class="employee-name">${id} - ${name}</div>
          <label class="status-label">Status:</label>
          ${["P", "A", "H", "OT", "CL"].map(status => `
            <div class="form-check form-check-inline">
              <input class="form-check-input" type="radio" name="status_${id}" value="${status}" required>
              <label class="form-check-label">${status}</label>
            </div>
          `).join("")}
        </div>
      `;
    });

    // Add CL checkbox logic
    const clSwitch = document.getElementById("companyLeave");
    clSwitch.addEventListener("change", () => {
      if (clSwitch.checked) {
        // Mark all employees as CL
        document.querySelectorAll(".employee-box").forEach((box, index) => {
          const id = `emp${index + 1}`;
          const clRadio = box.querySelector(`input[name="status_${id}"][value="CL"]`);
          if (clRadio) clRadio.checked = true;
        });
      }
    });
  });

// Handle attendance form submission
document.getElementById("attendanceForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const date = document.getElementById("attendanceDate").value;
  if (!date) {
    alert("Please select a date.");
    return;
  }

  const attendance = {};
  document.querySelectorAll(".employee-box").forEach((box, index) => {
    const name = box.querySelector(".employee-name").textContent.split(" - ")[1];
    const id = `emp${index + 1}`;
    const status = box.querySelector(`input[name="status_${id}"]:checked`)?.value || "";
    attendance[id] = { name, status };

    
  });
  console.log(attendance);

  fetch(endpoint, {
    method: "POST",
    body: JSON.stringify({ date, attendance }),
    headers: { "Content-Type": "application/json" }
  })
  .then(res => res.text())
  .then(msg => {
    alert(msg);
    document.getElementById("attendanceForm").reset();
  })
  .catch(err => {
    console.error("Error submitting attendance:", err);
    alert("Something went wrong. Please try again.");
  });
});