document.addEventListener("DOMContentLoaded", () => {
  // ---------------------------------------------
  // 1) Smooth anchor scrolling + active nav state
  // ---------------------------------------------
  const navLinks = Array.from(document.querySelectorAll(".nav-anchor"));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  const navbar = document.getElementById("topNav");
  const collapseEl = document.getElementById("cvNavbar");
  const bsCollapse = collapseEl ? new bootstrap.Collapse(collapseEl, { toggle: false }) : null;
  const backToTopBtn = document.getElementById("backToTopBtn");
  const sidebar = document.querySelector("aside");

  const setActiveLink = (id) => {
    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("active", isActive);
    });
  };

  const getCurrentSection = () => {
    const offset = (navbar ? navbar.offsetHeight : 0) + 45;
    let currentSection = sections[0];
    sections.forEach((section) => {
      if (window.scrollY + offset >= section.offsetTop) {
        currentSection = section;
      }
    });
    return currentSection;
  };

  const updateBackToTopVisibility = () => {
    if (!backToTopBtn) return;
    const pageScrolled = window.scrollY > 280;
    const sidebarScrolled = sidebar ? sidebar.scrollTop > 180 : false;
    backToTopBtn.classList.toggle("is-visible", pageScrolled || sidebarScrolled);
  };

  navLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      const target = document.querySelector(href);
      if (!target) return;

      event.preventDefault();
      // Smoothly align target sections under the fixed navbar.
      target.scrollIntoView({ behavior: "smooth", block: "start", inline: "nearest" });
      setActiveLink(target.id);

      if (window.innerWidth < 992 && bsCollapse) {
        bsCollapse.hide();
      }
    });
  });

  let ticking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const activeSection = getCurrentSection();
        if (activeSection) setActiveLink(activeSection.id);
        updateBackToTopVisibility();
        ticking = false;
      });
    },
    { passive: true }
  );

  const initialSection = getCurrentSection();
  if (initialSection) setActiveLink(initialSection.id);
  updateBackToTopVisibility();

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      if (sidebar) {
        sidebar.scrollTo({ top: 0, behavior: "smooth" });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Keep left sidebar scrolling isolated on desktop so it does not
  // push the main/right column while using wheel/trackpad inside it.
  if (sidebar) {
    sidebar.addEventListener("scroll", updateBackToTopVisibility, { passive: true });

    sidebar.addEventListener(
      "wheel",
      (event) => {
        if (window.innerWidth < 992) return;

        const maxScrollTop = sidebar.scrollHeight - sidebar.clientHeight;
        if (maxScrollTop <= 0) return;

        event.preventDefault();
        const nextScrollTop = sidebar.scrollTop + event.deltaY;
        sidebar.scrollTop = Math.max(0, Math.min(nextScrollTop, maxScrollTop));
      },
      { passive: false }
    );
  }

  // -----------------------------------------------------
  // 2) Contact button: toast feedback + open mailto link
  // -----------------------------------------------------
  const contactBtn = document.getElementById("contactBtn");
  const copyEmailBtn = document.getElementById("copyEmailBtn");
  const toastElement = document.getElementById("contactToast");
  const toastBody = toastElement ? toastElement.querySelector(".toast-body") : null;
  const contactToast = toastElement ? new bootstrap.Toast(toastElement, { delay: 1600 }) : null;

  const copyTextToClipboard = async (text) => {
    if (!text) return false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        // Fallback below.
      }
    }

    try {
      const tempInput = document.createElement("textarea");
      tempInput.value = text;
      tempInput.setAttribute("readonly", "");
      tempInput.style.position = "fixed";
      tempInput.style.opacity = "0";
      tempInput.style.pointerEvents = "none";
      document.body.appendChild(tempInput);
      tempInput.focus();
      tempInput.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(tempInput);
      return copied;
    } catch (error) {
      return false;
    }
  };

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      const email = copyEmailBtn.dataset.email || copyEmailBtn.textContent.trim();
      const copied = await copyTextToClipboard(email);

      if (toastBody) {
        toastBody.textContent = copied
          ? `Copied ${email} to clipboard.`
          : "Could not copy automatically. Please copy manually.";
      }
      if (contactToast) {
        contactToast.show();
      } else {
        alert(copied ? `Copied ${email} to clipboard.` : "Could not copy automatically.");
      }
    });
  }

  if (contactBtn) {
    contactBtn.addEventListener("click", async () => {
      const email = contactBtn.dataset.email || "your.email@example.com";

      if (toastBody) {
        toastBody.textContent = `Preparing an email to ${email}...`;
      }
      if (contactToast) {
        contactToast.show();
      } else {
        alert(`Preparing an email to ${email}...`);
      }

      // Optional clipboard convenience before opening mail client.
      await copyTextToClipboard(email);

      window.setTimeout(() => {
        window.location.href = `mailto:${email}`;
      }, 700);
    });
  }

  // ------------------------------------------------------
  // 3) Animate skill bars when Skills enters the viewport
  // ------------------------------------------------------
  const skillsSection = document.getElementById("skills");
  const skillBars = Array.from(document.querySelectorAll(".skill-bar"));
  let skillsAnimated = false;

  const animateSkills = () => {
    if (skillsAnimated) return;
    skillBars.forEach((bar) => {
      const targetProgress = Number(bar.dataset.progress) || 0;
      bar.style.width = `${targetProgress}%`;
      bar.setAttribute("aria-valuenow", String(targetProgress));
    });
    skillsAnimated = true;
  };

  if (skillsSection && skillBars.length) {
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateSkills();
              obs.disconnect();
            }
          });
        },
        { threshold: 0.35 }
      );
      observer.observe(skillsSection);
    } else {
      animateSkills();
    }
  }

  // ----------------------------------------------------------------
  // 4) Update project text area when Bootstrap carousel slide changes
  // ----------------------------------------------------------------
  const carouselEl = document.getElementById("portfolioCarousel");
  const portfolioTitle = document.getElementById("portfolioTitle");
  const portfolioDescription = document.getElementById("portfolioDescription");
  let carouselToneRequestId = 0;

  const updateProjectDetail = (item) => {
    if (!item || !portfolioTitle || !portfolioDescription) return;
    portfolioTitle.textContent = item.dataset.projectTitle || "[Project Title]";
    portfolioDescription.textContent = item.dataset.projectDescription || "[Project description]";
  };

  const detectLightImage = (img) =>
    new Promise((resolve) => {
      if (!img) {
        resolve(false);
        return;
      }

      const runDetection = () => {
        try {
          const sampleSize = 22;
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d", { willReadFrequently: true });
          if (!context) {
            resolve(false);
            return;
          }

          canvas.width = sampleSize;
          canvas.height = sampleSize;
          context.drawImage(img, 0, 0, sampleSize, sampleSize);
          const imageData = context.getImageData(0, 0, sampleSize, sampleSize).data;

          let luminanceSum = 0;
          let countedPixels = 0;
          for (let i = 0; i < imageData.length; i += 4) {
            const alpha = imageData[i + 3];
            if (alpha < 20) continue;
            const red = imageData[i];
            const green = imageData[i + 1];
            const blue = imageData[i + 2];
            luminanceSum += 0.2126 * red + 0.7152 * green + 0.0722 * blue;
            countedPixels += 1;
          }

          const averageLuminance = countedPixels ? luminanceSum / countedPixels : 0;
          resolve(averageLuminance >= 168);
        } catch (error) {
          resolve(false);
        }
      };

      if (img.complete && img.naturalWidth > 0) {
        runDetection();
      } else {
        img.addEventListener("load", runDetection, { once: true });
        img.addEventListener("error", () => resolve(false), { once: true });
      }
    });

  const resolveSlideTone = async (slide) => {
    if (!slide) return false;

    const forcedTone = slide.dataset.uiTone;
    if (forcedTone === "light") return true;
    if (forcedTone === "dark") return false;

    const img = slide.querySelector("img");
    return detectLightImage(img);
  };

  const updateCarouselContrast = (slide) => {
    if (!carouselEl) return;
    const requestId = ++carouselToneRequestId;

    resolveSlideTone(slide).then((isLightTone) => {
      if (requestId !== carouselToneRequestId) return;
      carouselEl.classList.toggle("carousel-light-ui", isLightTone);
    });
  };

  if (carouselEl) {
    const firstSlide = carouselEl.querySelector(".carousel-item.active");
    updateProjectDetail(firstSlide);
    updateCarouselContrast(firstSlide);

    carouselEl.addEventListener("slid.bs.carousel", (event) => {
      const activeSlide = event.relatedTarget || carouselEl.querySelector(".carousel-item.active");
      updateProjectDetail(activeSlide);
      updateCarouselContrast(activeSlide);
    });
  }

  // --------------------------------------------------
  // 5) Theme toggle with localStorage persistence
  // --------------------------------------------------
  const themeToggle = document.getElementById("themeToggle");
  const moonIcon = themeToggle ? themeToggle.querySelector(".theme-icon-moon") : null;
  const sunIcon = themeToggle ? themeToggle.querySelector(".theme-icon-sun") : null;
  const storageKey = "cv-theme";
  let themeAnimationTimeoutId = null;

  const applyTheme = (theme) => {
    document.body.setAttribute("data-theme", theme);
    if (themeToggle) {
      const darkMode = theme === "dark";
      if (moonIcon) moonIcon.classList.toggle("d-none", darkMode);
      if (sunIcon) sunIcon.classList.toggle("d-none", !darkMode);
      const nextAction = darkMode ? "Switch to light mode" : "Switch to dark mode";
      themeToggle.setAttribute("aria-label", nextAction);
      themeToggle.setAttribute("title", nextAction);
    }
  };

  const savedTheme = localStorage.getItem(storageKey);
  if (savedTheme === "light" || savedTheme === "dark") {
    applyTheme(savedTheme);
  } else {
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  }

  const triggerThemeAnimation = () => {
    document.body.classList.remove("theme-switching");
    if (themeToggle) themeToggle.classList.remove("is-toggling");
    // Reflow so class re-add restarts the animation each click.
    void document.body.offsetWidth;
    document.body.classList.add("theme-switching");
    if (themeToggle) themeToggle.classList.add("is-toggling");

    if (themeAnimationTimeoutId) {
      window.clearTimeout(themeAnimationTimeoutId);
    }

    themeAnimationTimeoutId = window.setTimeout(() => {
      document.body.classList.remove("theme-switching");
      if (themeToggle) themeToggle.classList.remove("is-toggling");
      themeAnimationTimeoutId = null;
    }, 760);
  };

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const current = document.body.getAttribute("data-theme");
      const nextTheme = current === "dark" ? "light" : "dark";
      triggerThemeAnimation();
      applyTheme(nextTheme);
      localStorage.setItem(storageKey, nextTheme);
    });
  }
});
