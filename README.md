# Abdallah Abdalrhman — Portfolio

My personal portfolio site: who I am, my experience, my projects (loaded live from GitHub), skills, and a contact form.

**Live:** https://abd232.github.io/Portfolio/

<!-- Add a screenshot: save it as assets/images/screenshot.png and uncomment the line below -->
<!-- ![Portfolio screenshot](assets/images/screenshot.png) -->

## Features

- Projects section with selected repos, loaded live from GitHub (cached to respect API limits)
- Live GitHub stats and contribution graph
- Dark / light mode (remembers your choice, follows system default)
- English / Arabic toggle with full RTL layout
- Working contact form via [Formspree](https://formspree.io)
- Responsive layout with a mobile menu, scroll animations, and active-section nav highlighting
- Downloadable CV

## Tech

HTML, CSS, vanilla JavaScript, Bootstrap 5, Font Awesome, Bootstrap Icons. No build step.

## Run locally

Any static server works, for example:

```bash
npx serve .
```

Then open http://localhost:3000.

## Configuration

| What | Where |
| --- | --- |
| Formspree form ID | `index.html` → `action="https://formspree.io/f/..."` |
| CV file | put your PDF at `assets/cv.pdf` |
| Projects shown | `assets/js/script.js` → `FEATURED_REPOS` |
| GitHub username | `assets/js/script.js` → `GITHUB_USER` |
| Text / translations | `assets/js/i18n.js` |
