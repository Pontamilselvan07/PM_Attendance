const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwDn_tTLCvXaKaZYxy3NZu8hw8kKZhyKSCXAg16_13WRasJvDOqEIBJSvEn4w_xVWqvaw/exec";  // e.g., https://script.google.com/macros/s/.../exec
const SECRET_KEY = "tamil007";  // same as Code.gs

// app.js
// Fetches employee names and builds UI. Submits attendance via hidden form POST to Apps Script.


document.addEventListener("DOMContentLoaded", () => {
  const info = document.getElementById("info");
  const container = document.getElementById("employeeContainer");
  const companyLeave = document.getElementById("companyLeave");
  const form = document.getElementById("attendanceForm");
  const attendanceDataField = document.getElementById("attendanceData");
  const status = document.getElementById("status");
  const hiddenIframe = document.getElementById("hidden_iframe");
  const submitBtn = document.getElementById("submitBtn");

  // 1) Load employees via CORS proxy (GET)
  // Use AllOrigins raw endpoint to fetch JSON from the Apps Script
  const proxy = "https://api.allorigins.win/raw?url=";
  const url = `${proxy}${encodeURIComponent(SCRIPT_URL + '?action=getEmployees')}`;

  fetch(url)
    .then(r => r.json())
    .then(data => {
      if (data.error) {
        info.textContent = "Error: " + data.error;
        return;
      }
      const names = data.employees || [];
      if (!names.length) {
        info.textContent = "No employees found (Employees sheet might be empty).";
        return;
      }
      info.style.display = "none";
      renderEmployees(names);
    })
    .catch(err => {
      info.textContent = "Failed to load employees: " + err.message;
    });

  function renderEmployees(names) {
    container.innerHTML = "";
    names.forEach((name, idx) => {
      const id = `emp${idx+1}`;
      const box = document.createElement("div");
      box.className = "employee-box";
      box.innerHTML = `
        <div><strong>${name}</strong></div>
        <div class="radios">
          ${["P","A","H","OT","CL"].map(s => `
            <label><input type="radio" name="${name}" value="${s}" required> ${s}</label>
          `).join(" ")}
        </div>
      `;
      container.appendChild(box);
    });

    // CL switch: mark all CL radios
    companyLeave.addEventListener("change", (e) => {
      if (e.target.checked) {
        names.forEach(name => {
          const el = document.querySelector(`input[name="${name}"][value="CL"]`);
          if (el) el.checked = true;
        });
      }
    });

    // Hook form submit
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      submitBtn.disabled = true;
      status.textContent = "Preparing...";

      const dateValue = document.getElementById("attendanceDate").value;
      if (!dateValue) {
        status.textContent = "Please select a date.";
        submitBtn.disabled = false;
        return;
      }

      const attendance = {};
      names.forEach(name => {
        const checked = document.querySelector(`input[name="${name}"]:checked`);
        attendance[name] = checked ? checked.value : "";
      });

      // Build payload and set hidden field
      const payload = { secret: SECRET_TOKEN, date: dateValue, attendance: attendance };
      attendanceDataField.value = JSON.stringify(payload);

      status.textContent = "Sending to server...";

      // Submit the form to Apps Script via hidden iframe
      form.submit();
      // The iframe load event below will handle the response display
    });
  }

  // 2) Read iframe response when loaded and show JSON result
  hiddenIframe.addEventListener("load", () => {
    try {
      // The response is JSON text; reading iframe.body.innerText is usually allowed
      const doc = hiddenIframe.contentDocument || hiddenIframe.contentWindow.document;
      const text = doc.body ? doc.body.innerText : "";
      if (!text) {
        status.textContent = "Submitted. (No server response readable)";
      } else {
        try {
          const json = JSON.parse(text);
          if (json.status === "success") {
            status.textContent = json.message || "Attendance saved successfully.";
            // optionally reset form
            setTimeout(()=> { document.getElementById("attendanceForm").reset(); }, 700);
          } else {
            status.textContent = "Error: " + (json.message || text);
          }
        } catch (err) {
          status.textContent = "Response: " + text;
        }
      }
    } catch (err) {
      // Cross-origin might prevent reading; show fallback
      status.textContent = "Submitted (server response not readable).";
    } finally {
      submitBtn.disabled = false;
    }
  });
});
