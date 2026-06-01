yes# Open Impact

A static website prototype for making government spending more transparent and actionable. Open Impact presents public project data through interactive maps, filters, and detailed project analytics so citizens, analysts, and institutions can explore budget, progress, and impact information in one place.

## 🚀 Project Overview

Open Impact is a client-side website built with:
- HTML5
- CSS3
- Vanilla JavaScript
- Leaflet.js for map visualization
- Chart.js for data charts
- Font Awesome icons
- Google Fonts (Roboto)

The site includes:
- `index.html` — home landing page, mission, workflow, and calls to action
- `dashboard.html` — interactive project dashboard with map filtering and a chatbot assistant
- `project-details.html` — detail page with charts and project analytics
- `services.html` — services overview
- `about.html` — project story, values, and impact
- `data.js` — static sample dataset for project visualization
- `script.js` — dashboard map, filtering, details, and chatbot interaction logic
- `ui.js` — UI animation, scroll progress, and back-to-top behavior
- `styles.css` — global styling and layout

## ✨ Key Features

- Interactive project map with category and status filters
- Search projects by ward, department, or keyword
- Filter by budget range
- Project detail cards with completion, spending utilization, and impact score
- Dedicated project analytics dashboard page
- Smooth reveal animations and UI enhancements

## 📁 File Structure

```
about.html
dashboard.html
data.js
index.html
project-details.html
script.js
services.html
styles.css
ui.js
assets/
```

## ▶️ Run Locally

This is a static site, so no build step is required.

### Option 1: Open directly

Open `index.html` in your browser.

### Option 2: Use a local server (recommended)

From the project folder, run one of these commands:

```bash
# Python 3
python -m http.server 8000
```

Then open:

```
http://localhost:8000/index.html
```

## 🛠️ Customize Data

The sample project dataset is stored in `data.js`. Update or add projects inside the arrays:
- `roadProjects`
- `parkProjects`
- `educationProjects`
- `healthcareProjects`

Each project includes keys such as `id`, `name`, `budget`, `actualSpending`, `location`, `ward`, `department`, `status`, `completionPercentage`, `startDate`, `endDate`, and `description`.

## 💡 Notes for GitHub

- This repository is ready to be published as a static website.
- No backend is required for the current version.
- Keep the `assets/` folder and linked files in place for correct styling and visuals.

## 📌 Contributions

To improve the project, consider:
- adding real data or JSON import support
- improving dashboard charts and filters
- migrating to a framework or static site generator
- adding accessibility enhancements
