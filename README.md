# Rezwana Tasnin — Portfolio

Personal portfolio site for **Rezwana Tasnin**, Full Stack Developer based in Dhaka.

![Portfolio hero](./docs/screenshots/00-hero.png)

## Features

- Clean single-page layout: About, Skills, Projects, Education, Contact
- Light / dark theme with system preference and saved choice
- Smooth scroll, hover states, and scroll-in motion
- Live GitHub projects loaded from the API
- README image preview on project hover — the first image in each repo’s README expands smoothly

![Projects hover preview](./docs/screenshots/01-projects-hover.png)

## Tech stack

- React 19 + Vite
- Tailwind CSS 4
- Framer Motion
- GitHub REST API

## Run locally

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually `http://localhost:5173`).

```bash
npm run build    # production build
npm run preview  # preview the build
```

## Project structure

```
src/
  components/   Hero, Skills, Projects, Education, Contact, Navbar
  hooks/        useTheme
  assets/       portrait and static images
docs/
  screenshots/  README previews
```

## Contact

- Email: [rezwanatasnin@gmail.com](mailto:rezwanatasnin@gmail.com)
- GitHub: [rezwana-tasnin](https://github.com/rezwana-tasnin)
- LinkedIn: [rezwanatasnin](https://linkedin.com/in/rezwanatasnin)
