# Students Study Plan

A simple, responsive website that helps students organise their study. It uses only HTML, CSS and JavaScript, with no installation or build step.

## Features
- Add, complete, filter and delete study tasks
- Progress statistics and pending study hours
- Focus timer (25 minute focus, 5 and 15 minute breaks)
- Exam countdown
- Dark mode and mobile-friendly layout
- Data saved in the browser (localStorage)

## Project structure
```
website/
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    ├── images/
    │   └── hero.svg
    └── icons/
        └── logo.svg
```
File and folder names are case-sensitive on GitHub Pages.

## Run on your computer
Put the files in the folders shown above, then open `index.html` in a browser.

## Host on GitHub Pages
1. Sign in to GitHub and create a new **public** repository, for example `study-plan`.
2. Choose **Add file > Upload files**.
3. On a computer, drag in `index.html`, `style.css`, `script.js`, `README.md` and the whole `assets` folder, then commit. `index.html` must be at the top level of the repository, not inside a `website` folder.
4. Open **Settings > Pages**.
5. Under **Build and deployment**, set Source to **Deploy from a branch**.
6. Select the `main` branch and `/ (root)`, then **Save**.
7. Wait a few minutes. Your site will be at `https://YOUR-USERNAME.github.io/study-plan/`.

## Notes
- Data stays in one browser on one device. Clearing browser data removes it.
- The timer shows a message when it finishes; it does not play a sound.
