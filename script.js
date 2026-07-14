/* =====================================================
   MERIDIAN HEALTH — APPLICATION SCRIPT
   Table of contents:
   1. Utilities (toast, ripple, storage)
   2. Loader
   3. Theme toggle
   4. Navbar / SPA page routing / mobile menu
   5. Scroll progress + reveal on scroll + back to top
   6. Animated counters
   7. Booking chatbot (question flow -> summary -> slots -> success)
   8. My Appointments (render, reschedule, cancel)
   9. Reschedule modal
   10. AI Assistant page chatbot (canned knowledge base)
   11. Contact / footer misc (newsletter, year)
   ===================================================== */

(function () {
  'use strict';
  /* ===============================
     Backend Configuration
  ================================= */
  const API = {

    registerPatient:
      "http://localhost:5678/webhook/appointment-manager-whatsapp",

    availableSlots:
      "http://localhost:5678/webhook/get-available-slots",

    bookAppointment:
      "http://localhost:5678/webhook/book-appointment",

    getAppointments:
      "http://localhost:5678/webhook/get-appointment",

    cancelAppointment:
      "http://localhost:5678/webhook/cancel-appointment",

    rescheduleAppointment:
      "http://localhost:5678/webhook/reschedule-appointment"

  };
  /* ---------------------------------------------------
     1. UTILITIES
  --------------------------------------------------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  async function getAvailableSlots(department, date) {

    try {

      console.log("Sending:", {
        department,
        date
      });

      const response = await fetch(API.availableSlots, {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          department,
          date
        })

      });

      console.log("HTTP Status:", response.status);

      const text = await response.text();

      console.log("Raw response:", text);

      return text ? JSON.parse(text) : null;

    }

    catch (error) {

      console.error("Fetch Error:", error);

      showToast("Unable to load slots.", "error");

      return null;

    }

  }
  async function bookAppointment(data) {

    try {

      const response = await fetch(API.bookAppointment, {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify(data)

      });

      console.log("HTTP Status:", response.status);
      console.log(data);
      const text = await response.text();

      console.log("Raw response:", text);

      return text ? JSON.parse(text) : null;

    }

    catch (error) {

      console.error(error);

      showToast("Booking Failed", "error");

      return null;

    }

  }

  // Get  Appointments

  async function getAppointments(patient_id) {

    try {

      const response = await fetch(API.getAppointments, {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          patient_id
        })

      });
      console.log("patient id : ", patient_id)
      const text = await response.text();

      console.log("Appointments:", text);

      return text ? JSON.parse(text) : null;

    }

    catch (error) {

      console.error(error);

      showToast("Unable to load appointments.", "error");

      return null;

    }

  }

  async function cancelAppointmentAPI(appointment_id) {

    try {

      const response = await fetch(API.cancelAppointment, {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          appointment_id
        })

      });
      console.log("appointment_id =", appointment_id);
      const text = await response.text();

      return text ? JSON.parse(text) : null;

    }

    catch (error) {

      console.error(error);

      showToast("Unable to cancel appointment.", "error");

      return null;

    }

  }

  async function rescheduleAppointment(appointmentId, newScheduleId) {

    const response = await fetch(API.rescheduleAppointment, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        appointment_id: appointmentId,
        new_schedule_id: newScheduleId
      })
    });

    return await response.json();
  }

  function showToast(message, type = 'info') {
    const container = $('#toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('hide');
      setTimeout(() => toast.remove(), 320);
    }, 3200);
  }

  // Ripple effect for any .ripple element
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.ripple');
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const circle = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    circle.className = 'ripple-effect';
    circle.style.width = circle.style.height = `${size}px`;
    circle.style.left = `${e.clientX - rect.left - size / 2}px`;
    circle.style.top = `${e.clientY - rect.top - size / 2}px`;
    btn.appendChild(circle);
    setTimeout(() => circle.remove(), 650);
  });

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
    }
  };

  function formatTime(date) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /* ---------------------------------------------------
     2. LOADER
  --------------------------------------------------- */
  window.addEventListener('load', () => {
    setTimeout(() => $('#loader').classList.add('hidden'), 500);
  });
  // Safety net in case load event already fired
  setTimeout(() => $('#loader') && $('#loader').classList.add('hidden'), 2500);

  /* ---------------------------------------------------
     3. THEME TOGGLE
  --------------------------------------------------- */
  const themeToggle = $('#themeToggle');
  const savedTheme = store.get('mh-theme', null) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', savedTheme);

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    store.set('mh-theme', next);
    showToast(`${next === 'dark' ? 'Dark' : 'Light'} mode enabled`, 'info');
  });

  /* ---------------------------------------------------
     4. NAVBAR / SPA ROUTING / MOBILE MENU
  --------------------------------------------------- */
  const navbar = $('#navbar');
  const hamburger = $('#hamburger');
  const navLinks = $('#navLinks');

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 10);
  }, { passive: true });

  hamburger.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    hamburger.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
  });

  function closeMobileMenu() {
    navLinks.classList.remove('open');
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
  }

  const pages = { home: $('#page-home'), appointments: $('#page-appointments'), assistant: $('#page-assistant') };

  function goToPage(target, opts = {}) {
    // "home" page contains hero/why/book/contact — those are scrolled to.
    const isHomeSection = ['home', 'why', 'book', 'contact'].includes(target);
    const pageKey = isHomeSection ? 'home' : target;

    Object.entries(pages).forEach(([key, el]) => el.classList.toggle('active', key === pageKey));

    $$('[data-nav-link]').forEach((link) => {
      link.classList.toggle('active', link.dataset.target === target);
    });

    window.scrollTo({ top: 0, behavior: opts.instant ? 'auto' : 'smooth' });

    if (isHomeSection && target !== 'home') {
      // wait a tick for the home page to be visible, then scroll to the anchor
      requestAnimationFrame(() => {
        const section = document.getElementById(target);
        if (section) section.scrollIntoView({ behavior: opts.instant ? 'auto' : 'smooth' });
      });
    }

    if (pageKey === 'appointments') renderAppointments();
    closeMobileMenu();
  }

  $$('[data-nav-link]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      goToPage(link.dataset.target);
    });
  });

  // default state
  goToPage('home', { instant: true });

  /* ---------------------------------------------------
     5. SCROLL PROGRESS + REVEAL + BACK TO TOP
  --------------------------------------------------- */
  const scrollProgress = $('#scrollProgress');
  const backToTop = $('#backToTop');

  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    scrollProgress.style.width = `${pct}%`;
    backToTop.classList.toggle('show', scrollTop > 500);
  }, { passive: true });

  backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const delay = el.dataset.revealDelay || 0;
        setTimeout(() => el.classList.add('in-view'), Number(delay));
        revealObserver.unobserve(el);
      }
    });
  }, { threshold: 0.15 });

  function observeReveals(root = document) {
    $$('.reveal', root).forEach((el) => revealObserver.observe(el));
  }
  observeReveals();

  // re-observe whenever new nodes get injected dynamically (appointments, chat, etc.)
  function refreshReveals() { observeReveals(); }

  /* ---------------------------------------------------
     6. ANIMATED COUNTERS
  --------------------------------------------------- */
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = Number(el.dataset.count);
      const duration = 1400;
      const start = performance.now();
      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(eased * target).toLocaleString();
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = target.toLocaleString();
      }
      requestAnimationFrame(tick);
      counterObserver.unobserve(el);
    });
  }, { threshold: 0.5 });
  $$('.stat-number').forEach((el) => counterObserver.observe(el));

  /* ===============================
   Backend API
================================= */

  async function registerPatient(patient) {

    try {

      const response = await fetch(API.registerPatient, {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify(patient)

      });

      if (!response.ok) {
        throw new Error("Server Error");
      }

      return await response.json();

    } catch (error) {

      console.error(error);

      showToast("Unable to connect to server.", "error");

      return null;
    }

  }
  /* ---------------------------------------------------
     7. BOOKING CHATBOT
  --------------------------------------------------- */
  const chatBody = $('#chatBody');
  const chatForm = $('#chatForm');
  const chatInput = $('#chatInput');
  const quickReplies = $('#quickReplies');
  const chatRestart = $('#chatRestart');

  const departments = {
    'chest pain': 'Cardiology', 'heart': 'Cardiology', 'palpitations': 'Cardiology',
    'skin': 'Dermatology', 'rash': 'Dermatology', 'acne': 'Dermatology',
    'child': 'Pediatrics', 'baby': 'Pediatrics',
    'bone': 'Orthopedics', 'joint': 'Orthopedics', 'fracture': 'Orthopedics', 'back pain': 'Orthopedics',
    'eye': 'Ophthalmology', 'vision': 'Ophthalmology',
    'tooth': 'Dentistry', 'teeth': 'Dentistry',
    'anxiety': 'Psychiatry', 'stress': 'Psychiatry', 'sleep': 'Psychiatry',
    'stomach': 'Gastroenterology', 'digestion': 'Gastroenterology'
  };

  const doctorsByDept = {
    Cardiology: 'Dr. Nikhil Shah', Dermatology: 'Dr. Rhea Kapoor', Pediatrics: 'Dr. Meera Iyer',
    Orthopedics: 'Dr. Sameer Joshi', Ophthalmology: 'Dr. Anjali Verma', Dentistry: 'Dr. Kabir Malhotra',
    Psychiatry: 'Dr. Tanvi Desai', Gastroenterology: 'Dr. Arjun Nair', 'General Medicine': 'Dr. Aisha Rahman'
  };

  function detectDepartment(symptomsText) {
    const text = symptomsText.toLowerCase();
    for (const key in departments) {
      if (text.includes(key)) return departments[key];
    }
    return 'General Medicine';
  }

  function detectPriority(severity, duration) {
    const s = (severity || '').toLowerCase();
    const d = (duration || '').toLowerCase();
    if (s.includes('severe') || s.includes('high')) return 'High';
    if (s.includes('moderate') || d.includes('week')) return 'Medium';
    return 'Low';
  }

  // Booking conversation state machine
  const bookingQuestions = [
    { key: 'name', text: "Hello 👋 I'm your AI Clinic Assistant. I'll help schedule your appointment. Let's begin — what's your full name?", quick: [] },
    { key: 'visitedBefore', text: (a) => `Nice to meet you, ${a.name.split(' ')[0]}! Have you visited Meridian Health before?`, quick: ['Yes', 'No'] },
    { key: 'age', text: "Got it. What's your age?", quick: [] },
    { key: 'gender', text: 'Thank you. How do you identify?', quick: ['Male', 'Female', 'Other', 'Prefer not to say'] },
    { key: 'contact', text: "What's the best contact number to reach you on?", quick: [] },
    { key: 'emergencyContact', text: 'And an emergency contact number, just in case?', quick: [] },
    { key: 'symptoms', text: "Now, tell me a little about what's going on — what symptoms are you experiencing?", quick: [] },
    { key: 'duration', text: 'How long have you been experiencing this?', quick: ['1 day', '2-3 days', '1 week', 'More than a week'] },
    { key: 'severity', text: 'On a general scale, how would you describe the severity?', quick: ['Mild', 'Moderate', 'Severe'] },
    { key: 'notes', text: "Last thing — any additional notes for the doctor? (You can type 'none' if not.)", quick: ['None'] }
  ];

  let bookingAnswers = {};
  let bookingStepIndex = 0;
  let selectedSlot = null;
  let selectedAppointmentDate = "";
  let selectedAppointment = null;

  function resetBooking() {
    bookingAnswers = {};
    bookingStepIndex = 0;
    selectedSlot = null;
    chatBody.innerHTML = '';
    quickReplies.innerHTML = '';
    chatInput.disabled = false;
    setBookingStep('chat');
    askNextQuestion(true);
  }

  function setBookingStep(step) {
    $$('.booking-step').forEach((el) => el.classList.toggle('active', el.dataset.step === step));
  }

  function appendMessage(container, { from, text, avatar }) {
    const wrap = document.createElement('div');
    wrap.className = `msg msg-${from}`;
    const time = formatTime(new Date());
    wrap.innerHTML = `
      <span class="msg-avatar">${avatar}</span>
      <div class="msg-bubble">${text}<span class="msg-time">${time}</span></div>
    `;
    container.appendChild(wrap);
    container.scrollTop = container.scrollHeight;
    return wrap;
  }

  function showTyping(container) {
    const wrap = document.createElement('div');
    wrap.className = 'msg msg-ai';
    wrap.innerHTML = `<span class="msg-avatar">🩺</span><div class="msg-bubble typing-indicator"><span></span><span></span><span></span></div>`;
    container.appendChild(wrap);
    container.scrollTop = container.scrollHeight;
    return wrap;
  }

  function askNextQuestion(isFirst = false) {
    const step = bookingQuestions[bookingStepIndex];
    if (!step) { finishBookingChat(); return; }

    const typingEl = showTyping(chatBody);
    const delay = isFirst ? 500 : 700 + Math.random() * 400;
    setTimeout(() => {
      typingEl.remove();
      const text = typeof step.text === 'function' ? step.text(bookingAnswers) : step.text;
      appendMessage(chatBody, { from: 'ai', text: escapeHTML(text).replace(/\n/g, '<br>'), avatar: '🩺' });
      renderQuickReplies(step.quick);
    }, delay);
  }


  function renderQuickReplies(options) {
    quickReplies.innerHTML = '';
    if (!options || !options.length) return;
    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-reply-btn';
      btn.textContent = opt;
      btn.addEventListener('click', () => submitAnswer(opt));
      quickReplies.appendChild(btn);
    });
  }

  function submitAnswer(rawValue) {
    const value = rawValue.trim();
    if (!value) return;
    const step = bookingQuestions[bookingStepIndex];
    if (!step) return;

    appendMessage(chatBody, { from: 'user', text: escapeHTML(value), avatar: '🙂' });
    bookingAnswers[step.key] = value;
    quickReplies.innerHTML = '';
    chatInput.value = '';
    bookingStepIndex += 1;
    askNextQuestion();
  }

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (bookingStepIndex >= bookingQuestions.length) return;
    submitAnswer(chatInput.value);
  });

  function finishBookingChat() {
    chatInput.disabled = true;
    const typingEl = showTyping(chatBody);
    setTimeout(() => {
      typingEl.remove();
      appendMessage(chatBody, { from: 'ai', text: "Perfect, that's everything I need! Let me put together a summary for you…", avatar: '🩺' });
      setTimeout(() => buildSummary(), 900);
    }, 700);
  }

  function buildSummary() {
    const a = bookingAnswers;
    const department = detectDepartment(a.symptoms || '');
    const priority = detectPriority(a.severity, a.duration);
    a.department = department;
    a.priority = priority;

    const doctorMap = {
      "General Medicine": {
        id: 1,
        name: "Dr. Aisha Rahman"
      },
      "Cardiology": {
        id: 2,
        name: "Dr. Nikhil Shah"
      },
      "Dermatology": {
        id: 3,
        name: "Dr. Rhea Kapoor"
      }
    };

    const selectedDoctor =
      doctorMap[department] ||
      doctorMap["General Medicine"];

    a.doctor = selectedDoctor.name;
    a.doctor_id = selectedDoctor.id;

    a.date = selectedAppointmentDate || "";

    const grid = $('#summaryGrid');
    grid.innerHTML = `
      <div class="summary-item"><span>Patient Name</span><strong>${escapeHTML(a.name || '—')}</strong></div>
      <div class="summary-item"><span>Age</span><strong>${escapeHTML(a.age || '—')}</strong></div>
      <div class="summary-item"><span>Gender</span><strong>${escapeHTML(a.gender || '—')}</strong></div>
      <div class="summary-item"><span>Contact Number</span><strong>${escapeHTML(a.contact || '—')}</strong></div>
      <div class="summary-item"><span>Emergency Contact</span><strong>${escapeHTML(a.emergencyContact || '—')}</strong></div>
      <div class="summary-item"><span>Visited Before</span><strong>${escapeHTML(a.visitedBefore || '—')}</strong></div>
      <div class="summary-item full"><span>Symptoms</span><strong>${escapeHTML(a.symptoms || '—')}</strong></div>
      <div class="summary-item"><span>Duration</span><strong>${escapeHTML(a.duration || '—')}</strong></div>
      <div class="summary-item"><span>Severity</span><strong>${escapeHTML(a.severity || '—')}</strong></div>
      <div class="summary-item"><span>Suggested Department</span><strong>${escapeHTML(department)}</strong></div>
      <div class="summary-item"><span>Priority</span><strong><span class="priority-badge priority-${priority}">${priority}</span></strong></div>
      ${a.notes && a.notes.toLowerCase() !== 'none' ? `<div class="summary-item full"><span>Additional Notes</span><strong>${escapeHTML(a.notes)}</strong></div>` : ''}
    `;

    renderDateSelector({

      containerId: "appointmentDateCards",

      pickerId: "appointmentDatePicker",

      selectedDate: bookingAnswers.date || "",

      onDateSelected(date) {

        bookingAnswers.date = date;

      }

    });

    setBookingStep('summary');
  }
  function renderDateSelector({

    containerId,

    pickerId,

    selectedDate = "",

    onDateSelected

  }) {

    const container = document.getElementById(containerId);

    const picker = document.getElementById(pickerId);

    if (!container || !picker)
      return;

    container.innerHTML = "";

    const today = new Date();

    for (let i = 0; i < 4; i++) {

      const date = new Date(today);

      date.setDate(today.getDate() + i);

      const isoDate =
        date.toISOString().split("T")[0];

      const card =
        document.createElement("div");

      card.className = "date-option";

      if (isoDate === selectedDate)
        card.classList.add("selected");

      let title;

      if (i === 0)
        title = "Today";

      else if (i === 1)
        title = "Tomorrow";

      else
        title = date.toLocaleDateString(
          "en-IN",
          {
            weekday: "long"
          }
        );

      const value =
        date.toLocaleDateString(
          "en-IN",
          {
            day: "numeric",
            month: "short"
          }
        );

      card.innerHTML = `
            <div class="date-option-title">${title}</div>
            <div class="date-option-date">${value}</div>
        `;

      card.onclick = () => {

        container
          .querySelectorAll(".date-option")
          .forEach(c =>
            c.classList.remove("selected"));

        card.classList.add("selected");

        onDateSelected(isoDate);

      };

      container.appendChild(card);

    }

    const more =
      document.createElement("div");

    more.className = "date-option";

    more.innerHTML = `
        <div class="date-option-title">📅</div>
        <div class="date-option-date">
            More Dates
        </div>
    `;

    more.onclick = () => {

      picker.min =
        today.toISOString().split("T")[0];

      picker.showPicker();

    };

    container.appendChild(more);

    picker.onchange = () => {

      onDateSelected(picker.value);

    };

  }





  $('#editSummaryBtn').addEventListener('click', () => {
    setBookingStep('chat');
    showToast('You can update any answer — just continue the chat.', 'info');
  });

  $('#confirmSummaryBtn').addEventListener('click', async () => {

    showToast("Registering patient...", "info");

    const patient = {

      name: bookingAnswers.name,
      age: bookingAnswers.age,
      gender: bookingAnswers.gender,
      phone: bookingAnswers.contact,
      emergency_phone: bookingAnswers.emergencyContact

    };

    const patientResponse = await registerPatient(patient);
    console.log("Patient Response:", patientResponse);
    if (!patientResponse || !patientResponse.success) {

      showToast("Registration failed.", "error");

      return;

    }

    bookingAnswers.patient_id =
      patientResponse.data.patient_id;

    // Save for future page refreshes
    store.set("patient_id", bookingAnswers.patient_id);

    showToast("Loading available slots...", "info");

    // checking Department
    console.log("Department:", bookingAnswers.department);


    const slotResponse = await getAvailableSlots(
      bookingAnswers.department,
      bookingAnswers.date
    );

    if (!slotResponse || !slotResponse.success) {
      showToast("Unable to load slots.", "error");
      return;
    }

    // Save the doctor selected by the backend
    bookingAnswers.doctor_id = slotResponse.doctor.doctor_id;
    bookingAnswers.doctor = slotResponse.doctor.doctor_name;

    // Render available slots
    renderSlots(slotResponse.slots);

    $('#slotDoctorName').textContent =
      bookingAnswers.doctor;

    $('#slotDeptName').textContent =
      bookingAnswers.department;

    setBookingStep('slots');

  });

  // Slot selection (booking flow)
  const slotConfirmBtn = $('#slotConfirmBtn');
  $$('#step-slots .slot-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('#step-slots .slot-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedSlot = btn.dataset.slot;
      slotConfirmBtn.disabled = false;
    });
  });

  slotConfirmBtn.addEventListener('click', async () => {
    if (!selectedSlot) return;

    const bookingPayload = {
      patient_id: bookingAnswers.patient_id,
      doctor_id: bookingAnswers.doctor_id,
      schedule_id: bookingAnswers.schedule_id,
      symptoms: bookingAnswers.symptoms,
      severity: bookingAnswers.severity,
      priority: bookingAnswers.priority,
      duration: bookingAnswers.duration,
      notes: bookingAnswers.notes
    };


    showToast("Booking appointment...", "info");

    const bookingResponse = await bookAppointment(bookingPayload);

    if (!bookingResponse || !bookingResponse.success) {
      showToast("Booking failed.", "error");
      return;
    }

    bookingAnswers.appointment_id = bookingResponse.appointment_id;


    const appointment = {
      id: 'APT-' + bookingResponse.appointment_id,
      appointment_id: bookingResponse.appointment_id,
      patientName: bookingAnswers.name,
      doctor: bookingAnswers.doctor,
      department: bookingAnswers.department,
      date: upcomingWeekdayLabel(),
      time: selectedSlot,
      status: 'Confirmed',
      priority: bookingAnswers.priority,
      token: 'T-' + Math.floor(10 + Math.random() * 89)
    };
    const response = await getAppointments(bookingAnswers.patient_id);

    if (response && response.success) {

      renderAppointments(response.appointments);

    }

    $('#successDetails').innerHTML = `
      <div><span>Doctor</span><strong>${escapeHTML(appointment.doctor)}</strong></div>
      <div><span>Appointment Time</span><strong>${escapeHTML(appointment.date)}, ${escapeHTML(appointment.time)}</strong></div>
      <div><span>Patient Name</span><strong>${escapeHTML(appointment.patientName)}</strong></div>
      <div><span>Token Number</span><strong>${escapeHTML(appointment.token)}</strong></div>
    `;
    window.__lastAppointment = appointment;
    setBookingStep('success');
    showToast('Appointment booked successfully!', 'success');
  });

  function upcomingWeekdayLabel() {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }

  $('#downloadReceiptBtn').addEventListener('click', () => {
    const appt = window.__lastAppointment;
    if (!appt) return;
    const content = `MERIDIAN HEALTH CLINIC
Appointment Receipt
--------------------------------
Token Number : ${appt.token}
Patient Name : ${appt.patientName}
Doctor       : ${appt.doctor}
Department   : ${appt.department}
Date         : ${appt.date}
Time         : ${appt.time}
Status       : ${appt.status}
--------------------------------
Please arrive 10 minutes early. Bring a valid ID.
`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${appt.appointment_id}-receipt.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Receipt downloaded.', 'success');
  });

  $('#bookAnotherBtn').addEventListener('click', () => {
    $$('#step-slots .slot-btn').forEach((b) => b.classList.remove('selected'));
    slotConfirmBtn.disabled = true;
    resetBooking();
  });

  chatRestart.addEventListener('click', () => {
    resetBooking();
    showToast('Conversation restarted.', 'info');
  });

  // Initialize booking chat on first load
  resetBooking();

  async function loadAppointments() {

    const patientId = store.get("patient_id", null);

    if (!patientId) return;

    const response = await getAppointments(patientId);

    if (response && response.success) {

      appointments = response.appointments;

      renderAppointments(appointments);

    }

  }
  // Load previous appointments if patient is already registered
  (async () => {
    await loadAppointments();
  })();
  /* ---------------------------------------------------
     8. MY APPOINTMENTS
  --------------------------------------------------- */
  function renderSlots(slots) {

    const container =
      document.querySelector('#slotGrid');

    container.innerHTML = '';

    slots.forEach(slot => {

      const card =
        document.createElement('button');

      card.className = "slot-btn";

      card.dataset.schedule =
        slot.schedule_id;

      card.textContent =
        slot.start_time;

      card.addEventListener('click', () => {

        document
          .querySelectorAll('.slot-btn')
          .forEach(btn => btn.classList.remove('selected'));

        card.classList.add('selected');

        bookingAnswers.schedule_id =
          slot.schedule_id;

        bookingAnswers.slot =
          slot.start_time;

        selectedSlot =
          slot.start_time;

        $('#slotConfirmBtn').disabled = false;

      });

      container.appendChild(card);

    });

  }

  const appointmentsGrid = $('#appointmentsGrid');
  const appointmentsEmpty = $('#appointmentsEmpty');

  const doctorIcons = ['🩺', '👨‍⚕️', '👩‍⚕️', '🫀', '🦴', '🧠'];

  function renderAppointments(appointments = []) {
    appointmentsGrid.innerHTML = '';
    appointmentsEmpty.hidden = appointments.length > 0;

    appointments.forEach((appt, idx) => {
      const card = document.createElement('div');
      card.className = 'appt-card reveal';
      card.innerHTML = `
        <div class="appt-card-top">
          <div class="appt-doctor">
            <span class="appt-avatar">${doctorIcons[idx % doctorIcons.length]}</span>
            <div>
              <strong>${escapeHTML(appt.doctor)}</strong>
              <small>${escapeHTML(appt.department)}</small>
            </div>
          </div>
          <span class="status-badge status-${appt.status}">${escapeHTML(appt.status)}</span>
        </div>
        <div class="appt-meta">
          <div><span>Date</span><strong>${escapeHTML(appt.date)}</strong></div>
          <div><span>Time</span><strong>${escapeHTML(appt.time)}</strong></div>
          <div><span>Token</span><strong>${escapeHTML(appt.token)}</strong></div>
        </div>
        <div class="appt-actions">
  <button class="btn btn-outline btn-view" data-id="${appt.appointment_id}">View</button>

  ${appt.status.toLowerCase() !== "cancelled"
          ? `<button class="btn btn-outline btn-reschedule" data-id="${appt.appointment_id}">Reschedule</button>`
          : ""}

  ${appt.status.toLowerCase() !== "cancelled"
          ? `<button class="btn btn-outline btn-cancel" data-id="${appt.appointment_id}">Cancel</button>`
          : ""}
</div>
      `;
      appointmentsGrid.appendChild(card);
    });

    refreshReveals();
    setTimeout(() => $$('.appt-card').forEach((c) => c.classList.add('in-view')), 30);

    $$('.btn-view', appointmentsGrid).forEach((btn) => btn.addEventListener('click', () => viewAppointment(btn.dataset.id)));
    $$('.btn-reschedule', appointmentsGrid).forEach((btn) => btn.addEventListener('click', () => openRescheduleModal(btn.dataset.id)));
    $$('.btn-cancel', appointmentsGrid).forEach((btn) => btn.addEventListener('click', () => cancelAppointment(btn.dataset.id)));
  }

  function viewAppointment(id) {
    const appointments = store.get('mh-appointments', []);
    const appt = appointments.find((a) => a.id === id);
    if (!appt) return;
    showToast(`${appt.doctor} · ${appt.date} at ${appt.time} · Token ${appt.token}`, 'info');
  }

  async function cancelAppointment(appointment_id) {

    console.log("Cancelling:", appointment_id);

    const response = await cancelAppointmentAPI(appointment_id);

    if (!response || !response.success) {
      showToast("Cancellation failed.", "error");
      return;
    }

    const patientId = store.get("patient_id");

    const appointments = await getAppointments(patientId);

    if (appointments?.success) {
      renderAppointments(appointments.appointments);
    }

    showToast("Appointment cancelled.", "success");
  }

  /* ---------------------------------------------------
     9. RESCHEDULE MODAL
  --------------------------------------------------- */
  const rescheduleModal = $('#rescheduleModal');
  const modalClose = $('#modalClose');
  const modalCancelBtn = $('#modalCancelBtn');
  const modalSaveBtn = $('#modalSaveBtn');
  const rescheduleDoctor = $('#rescheduleDoctor');
  let rescheduleTargetId = null;
  let rescheduleSelectedSlot = null;
  let appointments = [];


  async function openRescheduleModal(appointmentId) {

    appointmentId = Number(appointmentId);

    const selectedAppointment = appointments.find(
      appt => Number(appt.appointment_id) === appointmentId
    );

    if (!selectedAppointment) {

      console.log("Clicked Appointment ID :", appointmentId);
      console.log("Appointments Array :", appointments);

      alert("Appointment not found.");

      return;
    }
    rescheduleTargetId = appointmentId;
    rescheduleSelectedSlot = null;
    modalSaveBtn.disabled = true;

    rescheduleDoctor.textContent = selectedAppointment.doctor;

    rescheduleModal.classList.add("open");
    rescheduleModal.setAttribute("aria-hidden", "false");

    const slotList = document.getElementById("rescheduleSlotList");

    slotList.innerHTML = `
        <div class="loading-slots">
            Loading available slots...
        </div>
    `;

    try {

      const response = await fetch(API.availableSlots, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          department: selectedAppointment.department,
          date: selectedAppointment.date
        })
      });

      console.log("Status:", response.status);
      console.log("URL:", API.availableSlots);

      const text = await response.text();
      console.log("Response:", text);

      const data = JSON.parse(text);

      slotList.innerHTML = "";

      if (!data.success || data.slots.length === 0) {

        slotList.innerHTML =
          `<div class="loading-slots">No slots available.</div>`;

        return;

      }

      data.slots.forEach(slot => {

        if (slot.schedule_id === selectedAppointment.schedule_id)
          return;

        const button = document.createElement("button");

        button.type = "button";

        button.className = "slot-btn";

        button.textContent = slot.start_time;

        button.dataset.scheduleId = slot.schedule_id;

        button.addEventListener("click", () => {

          document.querySelectorAll("#rescheduleSlotList .slot-btn")
            .forEach(btn => btn.classList.remove("selected"));

          button.classList.add("selected");

          rescheduleSelectedSlot = slot.schedule_id;

          modalSaveBtn.disabled = false;

        });

        slotList.appendChild(button);

      });

    }
    catch (error) {

      console.error(error);

      slotList.innerHTML =
        `<div class="loading-slots">Unable to load slots.</div>`;

    }

  }

  function closeReschedule() {
    rescheduleModal.classList.remove('open');
    rescheduleModal.setAttribute('aria-hidden', 'true');
  }

  // $$('#rescheduleModal .slot-btn').forEach((btn) => {
  //   btn.addEventListener('click', () => {
  //     $$('#rescheduleModal .slot-btn').forEach((b) => b.classList.remove('selected'));
  //     btn.classList.add('selected');
  //     rescheduleSelectedSlot = btn.dataset.slot;
  //     modalSaveBtn.disabled = false;
  //   });
  // });

  modalClose.addEventListener('click', closeReschedule);
  modalCancelBtn.addEventListener('click', closeReschedule);
  rescheduleModal.addEventListener('click', (e) => { if (e.target === rescheduleModal) closeReschedule(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && rescheduleModal.classList.contains('open')) closeReschedule(); });

  modalSaveBtn.addEventListener('click', async () => {

    const scheduleId = rescheduleSelectedSlot;
    

    if (!scheduleId) {
        alert("Please select a new slot.");
        return;
    }

    try {

        const result = await rescheduleAppointment(
            rescheduleTargetId,
            scheduleId
        );

        if (!result.success) {
            alert(result.message || "Unable to reschedule appointment.");
            return;
        }

        closeReschedule();

        await loadAppointments();

        showToast(
            "Appointment rescheduled successfully.",
            "success"
        );

    }
    catch (error) {

        console.error(error);

        alert("Unable to reschedule appointment.");

    }

});
  /* ---------------------------------------------------
     10. AI ASSISTANT PAGE CHATBOT
  --------------------------------------------------- */
  const assistantBody = $('#assistantBody');
  const assistantForm = $('#assistantForm');
  const assistantInput = $('#assistantInput');
  const voiceBtn = $('#voiceBtn');

  const knowledgeBase = [
    { keys: ['hour', 'open', 'timing'], reply: 'Our clinic is open Mon–Sat from 8:00 AM to 9:00 PM, and Sunday from 9:00 AM to 2:00 PM. The emergency line runs 24/7.' },
    { keys: ['medicine', 'reminder', 'pill'], reply: "I can't set live reminders in this demo, but a good habit is pairing your medicine with an existing routine — like brushing your teeth — so it's harder to forget." },
    { keys: ['diet', 'blood pressure', 'hypertension'], reply: 'For blood pressure, a lower-sodium diet rich in vegetables, whole grains, and potassium-rich foods (like bananas and leafy greens) is generally recommended. Please confirm specifics with your doctor.' },
    { keys: ['headache', 'fever'], reply: 'Mild headache with fever can come from many common causes. Rest, fluids, and monitoring your temperature help — but if it persists beyond 2 days or worsens, please book an appointment so a doctor can take a look.' },
    { keys: ['doctor', 'available', 'availability'], reply: 'We have doctors available across Cardiology, Dermatology, Pediatrics, Orthopedics, Ophthalmology, Dentistry, Psychiatry, and General Medicine today. Head to "Book Appointment" and the assistant will match you automatically.' },
    { keys: ['reschedule'], reply: 'Go to "My Appointments", find the booking, and tap "Reschedule" — you\'ll be able to pick a new slot right away.' },
    { keys: ['cancel'], reply: 'You can cancel any upcoming appointment from the "My Appointments" page using the Cancel button on that card.' },
    { keys: ['contact', 'phone', 'address', 'email'], reply: 'You can reach the front desk at +91 22 4567 8899, or email care@meridianhealth.example. Our address is 48 Harbourview Road, Andheri East, Mumbai.' },
    { keys: ['emergency'], reply: 'For emergencies, please call our 24/7 line at +91 22 4567 8811 or head to the nearest emergency room immediately.' },
    { keys: ['thank'], reply: "You're always welcome! Let me know if there's anything else I can help with." },
    { keys: ['hi', 'hello', 'hey'], reply: "Hello! I'm here for general health guidance, clinic info, and reminders. What's on your mind?" }
  ];

  function getAssistantReply(userText) {
    const text = userText.toLowerCase();
    const match = knowledgeBase.find((entry) => entry.keys.some((k) => text.includes(k)));
    if (match) return match.reply;
    return "That's a good question — for anything specific to your symptoms or history, it's best to book a quick appointment so a doctor can advise you properly. Meanwhile, is there something general I can help with, like clinic hours or diet tips?";
  }

  function appendAssistantMessage(from, text) {
    const wrap = document.createElement('div');
    wrap.className = `msg msg-${from}`;
    const time = formatTime(new Date());
    wrap.innerHTML = `
      <span class="msg-avatar">${from === 'ai' ? '🤖' : '🙂'}</span>
      <div class="msg-bubble">${text}<span class="msg-time">${time}</span></div>
    `;
    assistantBody.appendChild(wrap);
    assistantBody.scrollTop = assistantBody.scrollHeight;
  }

  function initAssistantGreeting() {
    assistantBody.innerHTML = '';
    appendAssistantMessage('ai', "Hi! I'm your AI Health Assistant 🤖 — ask me about symptoms, medicines, diet, or clinic info anytime.");
  }
  initAssistantGreeting();

  function sendAssistantMessage(text) {
    const value = text.trim();
    if (!value) return;
    appendAssistantMessage('user', escapeHTML(value));
    assistantInput.value = '';

    const typingWrap = document.createElement('div');
    typingWrap.className = 'msg msg-ai';
    typingWrap.innerHTML = `<span class="msg-avatar">🤖</span><div class="msg-bubble typing-indicator"><span></span><span></span><span></span></div>`;
    assistantBody.appendChild(typingWrap);
    assistantBody.scrollTop = assistantBody.scrollHeight;

    setTimeout(() => {
      typingWrap.remove();
      appendAssistantMessage('ai', getAssistantReply(value));
    }, 700 + Math.random() * 500);
  }

  assistantForm.addEventListener('submit', (e) => {
    e.preventDefault();
    sendAssistantMessage(assistantInput.value);
  });

  $$('.suggestion-chip').forEach((chip) => {
    chip.addEventListener('click', () => sendAssistantMessage(chip.dataset.suggestion));
  });

  voiceBtn.addEventListener('click', () => {
    showToast('Voice input is a visual demo in this build.', 'info');
  });

  $('#assistantEmojiBtn').addEventListener('click', () => {
    assistantInput.value += ' 🙂';
    assistantInput.focus();
  });
  $('#emojiBtn').addEventListener('click', () => {
    chatInput.value += ' 🙂';
    chatInput.focus();
  });

  /* ---------------------------------------------------
     11. CONTACT / FOOTER MISC
  --------------------------------------------------- */
  $('#year').textContent = new Date().getFullYear();

  $('#newsletterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    e.target.reset();
    showToast('Subscribed! Watch your inbox for health tips.', 'success');
  });

  ['privacyLink', 'termsLink'].forEach((id) => {
    $('#' + id).addEventListener('click', (e) => {
      e.preventDefault();
      showToast('This is a demo project — no legal pages here yet.', 'info');
    });
  });

})();