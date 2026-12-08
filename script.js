(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Куда приходят заявки. Чтобы сменить адрес, измените обе константы. */
  const FORM_ENDPOINT = "https://formsubmit.co/ajax/efremenko.workspace@gmail.com";
  const CONTACT_EMAIL = "efremenko.workspace@gmail.com";

  /* ---------- Header, progress, mobile menu ---------- */
  const header = $(".site-header");
  const progress = $("#scrollProgress");
  const burger = $("#burger");
  const nav = $("#nav");

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      const y = window.scrollY || window.pageYOffset;
      header.classList.toggle("scrolled", y > 8);
      if (progress) {
        const doc = document.documentElement;
        const max = doc.scrollHeight - window.innerHeight;
        progress.style.width = max > 0 ? `${Math.min(100, (y / max) * 100)}%` : "0%";
      }
      ticking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const closeMenu = () => {
    nav.classList.remove("is-open");
    header.classList.remove("menu-open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Открыть меню");
  };

  if (burger && nav) {
    burger.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("is-open");
      header.classList.toggle("menu-open", isOpen);
      burger.setAttribute("aria-expanded", String(isOpen));
      burger.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
    });

    $$("a", nav).forEach((link) => link.addEventListener("click", closeMenu));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    document.addEventListener("click", (event) => {
      if (!nav.classList.contains("is-open")) return;
      if (!nav.contains(event.target) && !burger.contains(event.target)) closeMenu();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 960) closeMenu();
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealItems = $$("[data-reveal]");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* ---------- Animated stats ---------- */
  const counters = $$("[data-count]");

  const animateCounter = (el) => {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    if (Number.isNaN(target)) return;
    if (reduceMotion) {
      el.textContent = target.toFixed(decimals).replace(".", ",");
      return;
    }
    const duration = 1400;
    const start = performance.now();
    const step = (now) => {
      const progressValue = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progressValue, 3);
      const value = (target * eased).toFixed(decimals).replace(".", ",");
      el.textContent = value;
      if (progressValue < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window) {
    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((counter) => counterObserver.observe(counter));
  } else {
    counters.forEach(animateCounter);
  }

  /* ---------- FAQ accordion ---------- */
  const faqItems = $$(".faq-item");
  faqItems.forEach((item) => {
    const button = $(".faq-q", item);
    const panel = $(".faq-a", item);
    panel.setAttribute("aria-hidden", "true");
    button.addEventListener("click", () => {
      const willOpen = !item.classList.contains("open");
      faqItems.forEach((other) => {
        other.classList.remove("open");
        $(".faq-q", other).setAttribute("aria-expanded", "false");
        $(".faq-a", other).setAttribute("aria-hidden", "true");
      });
      if (willOpen) {
        item.classList.add("open");
        button.setAttribute("aria-expanded", "true");
        panel.setAttribute("aria-hidden", "false");
      }
    });
  });

  /* ---------- AI chat demo ---------- */
  const thread = $("#demoThread");
  const typing = $("#typing");

  if (thread && typing) {
    const messages = $$(".msg", thread);
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const playChat = async () => {
      for (const message of messages) {
        const isAI = message.classList.contains("msg--ai");
        if (isAI) {
          typing.classList.add("is-active");
          await wait(850);
          typing.classList.remove("is-active");
        } else {
          await wait(450);
        }
        message.classList.add("is-shown");
        await wait(550);
      }
    };

    if (reduceMotion) {
      messages.forEach((message) => message.classList.add("is-shown"));
      typing.remove();
    } else if ("IntersectionObserver" in window) {
      let played = false;
      const chatObserver = new IntersectionObserver(
        (entries, observer) => {
          if (!entries.some((entry) => entry.isIntersecting) || played) return;
          played = true;
          observer.disconnect();
          setTimeout(playChat, 450);
        },
        { threshold: 0.3 }
      );
      chatObserver.observe(thread);
    } else {
      messages.forEach((message) => message.classList.add("is-shown"));
      typing.remove();
    }
  }

  /* ---------- Pricing plan → form ---------- */
  const planInput = $("#plan");
  const selectedPlan = $("#selectedPlan");
  const planName = selectedPlan ? $("strong", selectedPlan) : null;
  const clearPlan = $("#clearPlan");

  const resetPlan = () => {
    if (!planInput || !selectedPlan) return;
    planInput.value = "";
    selectedPlan.hidden = true;
    if (planName) planName.textContent = "";
  };

  $$("[data-plan]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!planInput || !selectedPlan || !planName) return;
      if (form && form.hidden && typeof window.__resetFormView === "function") {
        window.__resetFormView();
      }
      const plan = button.dataset.plan;
      planInput.value = plan;
      planName.textContent = plan;
      selectedPlan.hidden = false;
    });
  });

  if (clearPlan) clearPlan.addEventListener("click", resetPlan);

  /* ---------- Signup form ---------- */
  const form = $("#signupForm");
  const success = $("#formSuccess");
  const successEmail = $("#successEmail");
  const resetButton = $("#resetForm");

  if (form && success) {
    const submitButton = $('button[type="submit"]', form);
    const submitLabel = submitButton.innerHTML;
    const formStatus = $("#formStatus");

    const setSubmitting = (state) => {
      submitButton.disabled = state;
      submitButton.innerHTML = state ? "Отправляем…" : submitLabel;
    };

    const showFormStatus = (message) => {
      if (!formStatus) return;
      formStatus.innerHTML = message;
      formStatus.hidden = !message;
    };

    const setError = (name, message) => {
      const errorEl = $(`[data-error-for="${name}"]`, form);
      if (errorEl) errorEl.textContent = message;
      const input = $(`[name="${name}"]`, form);
      if (input) {
        const field = input.closest(".field");
        if (field) field.classList.toggle("invalid", Boolean(message));
        input.setAttribute("aria-invalid", message ? "true" : "false");
      }
    };

    const validators = {
      name: () => {
        const value = $('[name="name"]', form).value.trim();
        if (value.length < 2) return "Напишите, как к вам обращаться.";
        return "";
      },
      email: () => {
        const value = $('[name="email"]', form).value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return "Проверьте email — кажется, там опечатка.";
        return "";
      },
      goal: () => {
        const value = $('[name="goal"]', form).value;
        if (!value) return "Выберите цель — так мы подберём формат.";
        return "";
      },
      consent: () => {
        const checked = $('[name="consent"]', form).checked;
        if (!checked) return "Нужно согласие на обработку данных.";
        return "";
      }
    };

    const validateField = (name) => {
      const validator = validators[name];
      if (!validator) return true;
      const message = validator();
      setError(name, message);
      return !message;
    };

    Object.keys(validators).forEach((name) => {
      const input = $(`[name="${name}"]`, form);
      if (!input) return;
      const eventName = input.tagName === "SELECT" || input.type === "checkbox" ? "change" : "input";
      input.addEventListener(eventName, () => {
        if ($(`[data-error-for="${name}"]`, form).textContent) validateField(name);
      });
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      showFormStatus("");
      const results = Object.keys(validators).map(validateField);
      const isValid = results.every(Boolean);

      if (!isValid) {
        const firstInvalid = $(".field.invalid input, .field.invalid select, [aria-invalid='true']", form);
        if (firstInvalid) firstInvalid.focus({ preventScroll: false });
        return;
      }

      const honey = $('[name="_honey"]', form);
      if (honey && honey.value.trim()) {
        form.reset();
        return;
      }

      const email = $('[name="email"]', form).value.trim();
      const name = $('[name="name"]', form).value.trim();
      const goal = $('[name="goal"]', form).value;
      const plan = planInput ? planInput.value.trim() : "";

      setSubmitting(true);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 15000);

      try {
        const response = await fetch(FORM_ENDPOINT, {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            name,
            email,
            goal,
            plan: plan || "Не выбран",
            consent: "Да",
            source: window.location.href,
            _subject: `Новая заявка: ${name} — НОРМА`,
            _template: "table",
            _captcha: "false",
            _replyto: email,
            _honey: honey ? honey.value : "",
          }),
        });

        let data = {};
        try {
          data = await response.json();
        } catch (parseError) {
          data = {};
        }

        if (!response.ok || String(data.success).toLowerCase() === "false") {
          throw new Error(data.message || `FormSubmit: HTTP ${response.status}`);
        }

        if (successEmail) successEmail.textContent = email;
        form.hidden = true;
        success.hidden = false;
        success.focus({ preventScroll: true });
        success.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        resetPlan();
      } catch (error) {
        console.error("Не удалось отправить заявку:", error);
        showFormStatus(
          'Не удалось отправить заявку. Проверьте интернет и попробуйте ещё раз или напишите напрямую на <a href="mailto:' +
            CONTACT_EMAIL +
            '">' +
            CONTACT_EMAIL +
            "</a>."
        );
      } finally {
        window.clearTimeout(timeoutId);
        setSubmitting(false);
      }
    });

    form.addEventListener("input", () => {
      if (formStatus && !formStatus.hidden) showFormStatus("");
    });

    const resetFormView = () => {
      form.hidden = false;
      form.classList.remove("is-hidden");
      success.hidden = true;
      showFormStatus("");
      setSubmitting(false);
      form.reset();
      $$(".error", form).forEach((error) => (error.textContent = ""));
      $$(".field.invalid", form).forEach((field) => field.classList.remove("invalid"));
      $$("[aria-invalid]", form).forEach((input) => input.removeAttribute("aria-invalid"));
      resetPlan();
      const nameInput = $('[name="name"]', form);
      if (nameInput) nameInput.focus();
    };

    if (resetButton) resetButton.addEventListener("click", resetFormView);
    window.__resetFormView = resetFormView;
  }

  /* ---------- Hide mobile CTA over signup ---------- */
  const mobileCta = $("#mobileCta");
  const signupSection = $("#signup");
  if (mobileCta && signupSection && "IntersectionObserver" in window) {
    const ctaObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          mobileCta.classList.toggle("is-hidden", entry.isIntersecting);
        });
      },
      { threshold: 0.12 }
    );
    ctaObserver.observe(signupSection);
  }

  /* ---------- Misc ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
