document.addEventListener("DOMContentLoaded", function () {
    const revealItems = document.querySelectorAll(".reveal");
    if (revealItems.length) {
        revealItems.forEach((item, idx) => {
            item.style.transitionDelay = `${Math.min((idx % 8) * 50, 280)}ms`;
        });
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("in-view");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.2 }
        );
        revealItems.forEach((item) => observer.observe(item));
    }

    const clickable = document.querySelectorAll("button, .btn, .nav-link, .btn-full-detail");
    clickable.forEach((el) => {
        el.addEventListener("click", () => {
            el.classList.add("clicked");
            setTimeout(() => el.classList.remove("clicked"), 220);
        });
    });

    // Top scroll progress indicator for reading/navigation feedback
    const progress = document.createElement("div");
    progress.className = "top-progress";
    progress.innerHTML = '<div class="top-progress-fill" id="top-progress-fill"></div>';
    document.body.appendChild(progress);

    const progressFill = document.getElementById("top-progress-fill");
    function updateProgress() {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = scrollHeight > 0 ? Math.min(100, Math.round((scrollTop / scrollHeight) * 100)) : 0;
        progressFill.style.width = `${pct}%`;
    }
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });

    // Back to top utility
    const backTop = document.createElement("button");
    backTop.className = "back-top-btn";
    backTop.setAttribute("aria-label", "Back to top");
    backTop.innerHTML = '<i class="fas fa-arrow-up"></i>';
    document.body.appendChild(backTop);

    function toggleBackTop() {
        if (window.scrollY > 280) {
            backTop.classList.add("visible");
        } else {
            backTop.classList.remove("visible");
        }
    }
    toggleBackTop();
    window.addEventListener("scroll", toggleBackTop, { passive: true });
    backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
});
