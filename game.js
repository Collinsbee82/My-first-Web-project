const form = document.querySelector("#signup-form");
const formPanel = document.querySelector(".form-panel");
const formView = document.querySelector("#form-view");
const successView = document.querySelector("#success-view");
const submitButton = document.querySelector("#submit-button");
const announcement = document.querySelector("#form-announcement");
const password = document.querySelector("#password");
const confirmPassword = document.querySelector("#confirm");
const terms = document.querySelector("#terms");
const strengthMeter = document.querySelector(".strength-meter");
const strengthLabel = document.querySelector("#strength-label");
const operatorPreview = document.querySelector("#operator-preview");
const operatorCount = document.querySelector("#operator-count");

const EYE_OPEN_SRC = "assets/icon-eye.svg";
const EYE_OFF_SRC = "assets/icon-eye-off.svg";

const statusEls = {
  callsign: document.querySelector("#status-callsign"),
  email: document.querySelector("#status-email"),
  password: document.querySelector("#status-password"),
  confirm: document.querySelector("#status-confirm"),
  terms: document.querySelector("#status-terms")
};

const fields = {
  callsign: document.querySelector("#callsign"),
  email: document.querySelector("#email"),
  password,
  confirm: confirmPassword
};

const checked = new Set();
let submitting = false;

const messages = {
  callsign: {
    required: "Enter a callsign.",
    format: "Use at least 3 characters (3–20 letters, numbers, _ or -)."
  },
  email: {
    required: "Enter your email address.",
    format: "Enter a valid email, like you@example.com"
  },
  password: {
    required: "Enter a password.",
    length: "Use at least 8 characters"
  },
  confirm: {
    required: "Confirm your password.",
    match: "Passwords don't match"
  },
  terms: {
    required: "Accept the terms to continue"
  }
};

function getFieldState(name) {
  const input = fields[name];
  const value = name === "callsign" ? input.value.trim() : input.value;

  if (!value) {
    return { valid: false, error: messages[name].required, code: "Pending" };
  }

  if (name === "callsign") {
    if (value.length < 3) {
      return { valid: false, error: "Use at least 3 characters", code: "Too short" };
    }
    if (!/^[A-Za-z0-9_-]{3,20}$/.test(value)) {
      return { valid: false, error: messages.callsign.format, code: "Invalid" };
    }
  }

  if (name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return { valid: false, error: messages.email.format, code: "Malformed" };
  }

  if (name === "password" && value.length < 8) {
    return { valid: false, error: messages.password.length, code: "Too short" };
  }

  if (name === "confirm" && value !== password.value) {
    return { valid: false, error: messages.confirm.match, code: "Mismatch" };
  }

  return { valid: true, error: "", code: "Ok" };
}

function renderField(name) {
  const input = fields[name];
  const field = input.closest(".field");
  const wrap = input.closest(".input-wrap");
  const errorEl = document.querySelector(`#${name}-error`);
  const { valid, error } = getFieldState(name);

  field.classList.toggle("invalid", !valid);
  field.classList.toggle("valid", valid);
  wrap.classList.toggle("invalid", !valid);
  wrap.classList.toggle("valid", valid);
  errorEl.textContent = error;
  input.setAttribute("aria-invalid", valid ? "false" : "true");

  updateReadout();
  return valid;
}

function updateReadout() {
  const callsignValue = fields.callsign.value.trim();
  if (callsignValue) {
    operatorPreview.textContent = callsignValue;
    operatorPreview.classList.remove("unassigned");
  } else {
    operatorPreview.textContent = "Unassigned";
    operatorPreview.classList.add("unassigned");
  }

  let readyCount = 0;

  Object.keys(fields).forEach(name => {
    const state = getFieldState(name);
    const hasValue = (name === "callsign" ? fields[name].value.trim() : fields[name].value).length > 0;
    const statusEl = statusEls[name];

    statusEl.classList.remove("ok", "error", "required");

    if (state.valid) {
      readyCount++;
      statusEl.textContent = "Ok";
      statusEl.classList.add("ok");
    } else if (checked.has(name) || hasValue) {
      statusEl.textContent = state.code;
      statusEl.classList.add("error");
    } else {
      statusEl.textContent = "Pending";
    }
  });

  const termsStatus = statusEls.terms;
  termsStatus.classList.remove("ok", "error", "required");
  if (terms.checked) {
    readyCount++;
    termsStatus.textContent = "Ok";
    termsStatus.classList.add("ok");
  } else if (checked.has("terms")) {
    termsStatus.textContent = "Required";
    termsStatus.classList.add("error");
  } else {
    termsStatus.textContent = "Required";
    termsStatus.classList.add("required");
  }

  operatorCount.textContent = `${readyCount}/5 Ready`;
}

Object.entries(fields).forEach(([name, input]) => {
  input.addEventListener("blur", () => {
    const hasContent = (name === "callsign" ? input.value.trim() : input.value).length > 0;
    if (hasContent || checked.has(name)) {
      checked.add(name);
      renderField(name);
    }
  });

  input.addEventListener("input", () => {
    if (checked.has(name)) {
      renderField(name);
    } else {
      updateReadout();
    }

    if (name === "password" && checked.has("confirm")) {
      renderField("confirm");
    }

    if (name === "password") {
      updateStrength();
    }
  });
});

function updateStrength() {
  const value = password.value;
  if (!value) {
    strengthMeter.removeAttribute("data-score");
    strengthLabel.textContent = "";
    strengthLabel.style.color = "";
    return;
  }

  let score = 0;
  if (value.length >= 8) score++;
  if (value.length >= 12) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;

  score = Math.min(score, 4);
  if (value.length < 8) {
    score = 1;
  }

  strengthMeter.dataset.score = String(score);
  strengthLabel.textContent = ["", "Weak", "Fair", "Good", "Strong"][score];
  strengthLabel.style.color = ["", "var(--red)", "var(--amber)", "var(--lime-dark)", "var(--lime)"][score];
}

function setToggleState(button, show) {
  const input = document.getElementById(button.dataset.toggle);
  const img = button.querySelector(".eye-icon");
  input.type = show ? "text" : "password";
  button.setAttribute("aria-pressed", String(show));
  button.setAttribute(
    "aria-label",
    `${show ? "Hide" : "Show"} ${button.dataset.toggle === "confirm" ? "confirm password" : "password"}`
  );
  if (img) {
    img.src = show ? EYE_OFF_SRC : EYE_OPEN_SRC;
  }
}

function resetPasswordToggles() {
  document.querySelectorAll("[data-toggle]").forEach(button => {
    setToggleState(button, false);
  });
}

document.querySelectorAll("[data-toggle]").forEach(button => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.toggle);
    const show = input.type === "password";
    setToggleState(button, show);
    input.focus();
  });
});

terms.addEventListener("change", () => {
  document.querySelector("#terms-error").textContent = "";
  terms.setAttribute("aria-invalid", "false");
  updateReadout();
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (submitting) return;

  Object.keys(fields).forEach(name => checked.add(name));
  checked.add("terms");

  const results = Object.keys(fields).map(name => ({
    name,
    valid: renderField(name)
  }));

  const termsValid = terms.checked;
  const termsErrorEl = document.querySelector("#terms-error");
  termsErrorEl.textContent = termsValid ? "" : messages.terms.required;
  terms.setAttribute("aria-invalid", termsValid ? "false" : "true");
  updateReadout();

  const invalidNames = results.filter(item => !item.valid).map(item => item.name);
  if (!termsValid) invalidNames.push("terms");

  if (invalidNames.length) {
    const count = invalidNames.length;
    announcement.textContent = `${count} ${count === 1 ? "field needs" : "fields need"} attention.`;
    formPanel.classList.remove("shake");
    void formPanel.offsetWidth;
    formPanel.classList.add("shake");

    const firstInvalid = invalidNames[0] === "terms" ? terms : fields[invalidNames[0]];
    firstInvalid.focus();
    return;
  }

  submitting = true;
  resetPasswordToggles();
  document.querySelectorAll("#signup-form input, #signup-form button").forEach(control => {
    control.disabled = true;
  });

  submitButton.classList.add("loading");
  submitButton.querySelector(".button-text").textContent = "Transmitting_";
  announcement.textContent = "Transmitting your registration.";

  await new Promise(resolve => window.setTimeout(resolve, 1400));

  document.querySelector("#success-callsign").textContent = fields.callsign.value.trim();
  formView.hidden = true;
  successView.hidden = false;
  document.querySelector("#success-title").focus();
});

updateReadout();