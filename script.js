(() => {
    const mapElement = document.getElementById("map");
    if (!mapElement || typeof L === "undefined" || typeof governmentSpendingData === "undefined") {
        return;
    }

    const map = L.map("map").setView([22.9734, 78.6569], 5);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18
    }).addTo(map);

    const projectIndex = {
        roads: governmentSpendingData.roadProjects || [],
        parks: governmentSpendingData.parkProjects || [],
        education: governmentSpendingData.educationProjects || [],
        healthcare: governmentSpendingData.healthcareProjects || []
    };

    const categories = Object.keys(projectIndex);
    let allMarkers = [];
    let activeFilters = [...categories];
    let activeStatusFilters = ["completed", "in-progress", "delayed"];
    let budgetRange = { min: 0, max: Infinity };

    const flattenProjects = () => categories.flatMap((key) => projectIndex[key].map((p) => ({ ...p, category: key })));
    const allProjects = flattenProjects();

    function initApp() {
        loadProjects();
        setupEventListeners();
        updateSummaryStats();
        updateVisibleProjectCount(allMarkers.length);
    }

    function loadProjects() {
        allMarkers.forEach((marker) => map.removeLayer(marker));
        allMarkers = [];
        categories.forEach((category) => {
            projectIndex[category].forEach((project) => addProjectMarker(project, category));
        });
    }

    function addProjectMarker(project, category) {
        const markerColor = getStatusColor(project.status);
        const icon = L.divIcon({
            className: "custom-marker",
            html: `<div style="background-color:${markerColor};width:14px;height:14px;border-radius:50%;border:2px solid #fff;"></div>`,
            iconSize: [18, 18],
            iconAnchor: [9, 9]
        });

        const marker = L.marker([project.location.lat, project.location.lng], {
            icon,
            category,
            projectId: project.id
        }).addTo(map);

        marker.bindPopup(`<strong>${project.name}</strong><br>Budget: ${formatCurrency(project.budget)}<br>Status: ${capitalize(project.status)}`);
        marker.on("click", () => showProjectDetails(project, category));
        allMarkers.push(marker);
    }

    function showProjectDetails(project, category) {
        const panel = document.getElementById("project-details");
        const impact = parseFloat(project.impactScore || 0);
        const impactClass = impact >= 0.8 ? "high" : impact >= 0.5 ? "medium" : "low";
        const startDate = new Date(project.startDate).toLocaleDateString();
        const endDate = new Date(project.endDate).toLocaleDateString();
        const spendingRatio = Math.round((project.actualSpending / project.budget) * 100);

        panel.innerHTML = `
            <div class="project-card project-card-premium ${project.status}">
                <div class="project-topline">
                    <h4>${project.name}</h4>
                    <span class="project-status-pill ${project.status}">${capitalize(project.status)}</span>
                </div>
                <div class="project-info-grid">
                    <div class="info-item"><span class="label">Ward</span><strong>${project.ward}</strong></div>
                    <div class="info-item"><span class="label">Department</span><strong>${project.department}</strong></div>
                    <div class="info-item"><span class="label">Budget</span><strong>${formatCurrency(project.budget)}</strong></div>
                    <div class="info-item"><span class="label">Actual Spending</span><strong>${formatCurrency(project.actualSpending)}</strong></div>
                    <div class="info-item"><span class="label">Start Date</span><strong>${startDate}</strong></div>
                    <div class="info-item"><span class="label">End Date</span><strong>${endDate}</strong></div>
                </div>
                <div class="project-kpi-strip">
                    <span>Completion <strong>${project.completionPercentage}%</strong></span>
                    <span>Spending Utilization <strong>${spendingRatio}%</strong></span>
                    <span>Impact Score <strong>${impact.toFixed(2)}</strong></span>
                </div>
                <p class="project-description">${project.description}</p>
                <div class="impact-score">
                    <span class="label">Impact Progress</span>
                    <div class="progress-bar"><div class="fill ${impactClass}" style="width:${Math.min(impact * 100, 100)}%"></div></div>
                </div>
                <div class="project-actions">
                    <a href="project-details.html?id=${encodeURIComponent(project.id)}&category=${encodeURIComponent(category)}" class="btn-full-detail">Full Detail</a>
                </div>
            </div>
        `;
    }

    function setupEventListeners() {
        document.querySelectorAll(".filter-options input[type='checkbox']").forEach((checkbox) => {
            checkbox.addEventListener("change", function () {
                const value = this.value;
                const sectionTitle = this.closest(".filter-section").querySelector("h3").textContent.toLowerCase();
                if (sectionTitle.includes("category")) {
                    activeFilters = this.checked ? [...new Set([...activeFilters, value])] : activeFilters.filter((f) => f !== value);
                } else {
                    activeStatusFilters = this.checked ? [...new Set([...activeStatusFilters, value])] : activeStatusFilters.filter((f) => f !== value);
                }
                filterMarkers();
            });
        });

        const applyBudgetButton = document.getElementById("apply-budget-filter");
        if (applyBudgetButton) {
            applyBudgetButton.addEventListener("click", () => {
                const minBudget = document.getElementById("min-budget").value;
                const maxBudget = document.getElementById("max-budget").value;
                budgetRange = {
                    min: minBudget ? parseInt(minBudget, 10) : 0,
                    max: maxBudget ? parseInt(maxBudget, 10) : Infinity
                };
                filterMarkers();
            });
        }

        const resetFiltersButton = document.getElementById("reset-filters");
        if (resetFiltersButton) {
            resetFiltersButton.addEventListener("click", resetFilters);
        }

        const searchButton = document.getElementById("search-btn");
        const searchInput = document.getElementById("search");
        if (searchButton && searchInput) {
            searchButton.addEventListener("click", performSearch);
            searchInput.addEventListener("keypress", (event) => {
                if (event.key === "Enter") {
                    performSearch();
                }
            });
        }
    }

    function filterMarkers(searchTerm = "") {
        const cleanSearchTerm = searchTerm.trim().toLowerCase();
        allMarkers.forEach((marker) => map.removeLayer(marker));

        let anyVisible = false;
        let visibleCount = 0;
        allMarkers.forEach((marker) => {
            const project = getProject(marker.options.category, marker.options.projectId);
            if (!project) {
                return;
            }

            const matchesCategory = activeFilters.includes(marker.options.category);
            const matchesStatus = activeStatusFilters.includes(project.status);
            const matchesBudget = project.budget >= budgetRange.min && project.budget <= budgetRange.max;
            const matchesSearch =
                cleanSearchTerm === "" ||
                project.name.toLowerCase().includes(cleanSearchTerm) ||
                project.ward.toLowerCase().includes(cleanSearchTerm) ||
                project.department.toLowerCase().includes(cleanSearchTerm) ||
                project.description.toLowerCase().includes(cleanSearchTerm);

            if (matchesCategory && matchesStatus && matchesBudget && matchesSearch) {
                marker.addTo(map);
                anyVisible = true;
                visibleCount += 1;
            }
        });

        if (!anyVisible) {
            document.getElementById("project-details").innerHTML = `
                <div class="project-card project-card-premium no-result-card">
                    <h4>No Results Found</h4>
                    <p>No projects match your current search or filter combination.</p>
                    <p>Try enabling more categories/statuses or widening your budget range.</p>
                </div>
            `;
        }
        updateVisibleProjectCount(visibleCount);
        updateSummaryStats();
    }

    function performSearch() {
        const search = document.getElementById("search").value || "";
        filterMarkers(search);
    }

    function updateSummaryStats() {
        let totalBudget = 0;
        let totalSpending = 0;
        allProjects.forEach((project) => {
            totalBudget += Number(project.budget || 0);
            totalSpending += Number(project.actualSpending || 0);
        });

        window.governmentSpendingTotals = { totalBudget, totalSpending };

        const budgetEl = document.querySelector(".summary-card:nth-child(1) .amount");
        const spendingEl = document.querySelector(".summary-card:nth-child(2) .amount");
        if (budgetEl) {
            budgetEl.textContent = formatCurrency(totalBudget);
        }
        if (spendingEl) {
            spendingEl.textContent = formatCurrency(totalSpending);
        }
    }

    function updateVisibleProjectCount(count) {
        const countEl = document.getElementById("filter-result-count");
        if (!countEl) {
            return;
        }
        countEl.textContent = count === allMarkers.length
            ? `Showing all ${count} projects`
            : `Showing ${count} of ${allMarkers.length} projects`;
    }

    function resetFilters() {
        activeFilters = [...categories];
        activeStatusFilters = ["completed", "in-progress", "delayed"];
        budgetRange = { min: 0, max: Infinity };

        const searchInput = document.getElementById("search");
        const minBudgetInput = document.getElementById("min-budget");
        const maxBudgetInput = document.getElementById("max-budget");
        if (searchInput) searchInput.value = "";
        if (minBudgetInput) minBudgetInput.value = "";
        if (maxBudgetInput) maxBudgetInput.value = "";

        document.querySelectorAll(".filter-options input[type='checkbox']").forEach((checkbox) => {
            checkbox.checked = true;
        });

        document.getElementById("project-details").innerHTML = `
            <h3>Project Details</h3>
            <p>Select a project marker to view full details.</p>
            <ul class="bullet-list">
                <li>Use filters on the left to narrow results quickly</li>
                <li>Click <strong>Full Detail</strong> inside a project card for deep analytics</li>
                <li>Use journey controls and back-to-top for smooth navigation</li>
            </ul>
        `;

        filterMarkers();
    }

    function initChatbot() {
        const chatbotButton = document.getElementById("chatbot-button");
        const chatbotWindow = document.getElementById("chatbot-window");
        const closeButton = document.getElementById("close-chatbot");
        const sendButton = document.getElementById("send-message");
        const chatInput = document.getElementById("chatbot-input");
        const chatMessages = document.getElementById("chatbot-messages");

        if (!chatbotButton || !chatbotWindow || !closeButton || !sendButton || !chatInput || !chatMessages) {
            return;
        }

        chatbotButton.addEventListener("click", () => chatbotWindow.classList.toggle("active"));
        closeButton.addEventListener("click", () => chatbotWindow.classList.remove("active"));

        function addMessage(text, sender) {
            const wrapper = document.createElement("div");
            wrapper.className = `${sender}-message`;
            wrapper.innerHTML = `<p>${text}</p>`;
            chatMessages.appendChild(wrapper);
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }

        function findProjectsByQuery(query) {
            const q = query.toLowerCase();
            return allProjects.filter((p) => p.ward.toLowerCase().includes(q) || p.name.toLowerCase().includes(q));
        }

        function sendMessage() {
            const text = chatInput.value.trim();
            if (!text) {
                return;
            }
            addMessage(text, "user");
            const results = findProjectsByQuery(text);
            if (!results.length) {
                addMessage("I could not find matching projects. Try an area name like central, west, or a project keyword.", "bot");
            } else {
                const top = results.slice(0, 3);
                addMessage(`I found ${results.length} matching projects:\n${top.map((p) => `- ${p.name} (${capitalize(p.status)})`).join("\n")}`, "bot");
                const first = top[0];
                const marker = allMarkers.find((m) => m.options.projectId === first.id);
                if (marker) {
                    map.setView([first.location.lat, first.location.lng], 7);
                    marker.openPopup();
                }
            }
            chatInput.value = "";
        }

        sendButton.addEventListener("click", sendMessage);
        chatInput.addEventListener("keypress", (event) => {
            if (event.key === "Enter") {
                sendMessage();
            }
        });
    }

    function getProject(category, projectId) {
        return (projectIndex[category] || []).find((project) => project.id === projectId);
    }

    function getStatusColor(status) {
        if (status === "completed") return "#2ecc71";
        if (status === "in-progress") return "#f39c12";
        if (status === "delayed") return "#e74c3c";
        return "#3498db";
    }

    function capitalize(value) {
        return value
            .split("-")
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(" ");
    }

    function formatCurrency(amount) {
        if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
        if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} Lakh`;
        return `₹${Number(amount).toLocaleString("en-IN")}`;
    }

    document.addEventListener("DOMContentLoaded", () => {
        initApp();
        initChatbot();
    });
})();