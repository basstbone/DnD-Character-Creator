# D&D Character Creator – Project Handoff

## Table of Contents

1. [What It Does](#1-what-it-does)
2. [Users](#2-users)
3. [Architecture](#3-architecture)
4. [Major Dependencies](#4-major-dependencies)
5. [Required Environment Variables](#5-required-environment-variables)
6. [Local Setup](#6-local-setup)
7. [Database and Data](#7-database-and-data)
8. [Deployment](#8-deployment)
9. [Integrations](#9-integrations)
10. [Known Limitations](#10-known-limitations)
11. [Next Moves](#11-next-moves)

---

## 1. What It Does

The D&D Character Creator (DCC) is a web application designed to help 
users create Dungeons & Dragons characters. It is based on the 2024 
rules using the System Reference Document (SRD) 5.2.1.

The application currently supports:

- Guided character creation for levels 1–5.
- Random character generation.
- Standard array, point buy, and rolled ability scores.
- Automatic ability modifiers, background bonuses, proficiency 
  bonuses, and basic health calculations.
- Saving, viewing, editing, and deleting characters.
- Browsing spells, feats, feat benefits, and equipment through Open5e.

---

## 2. Users

The primary users are new D&D players who may not understand how to 
create a character or calculate character statistics. Experienced 
players and Dungeon Masters can also use the application to quickly 
generate and manage characters.

The main goal is to simplify character creation without overwhelming 
users with information or requiring paid content.

---

## 3. Architecture

The application uses a client-server architecture. The frontend 
handles character creation, calculations, and character management. 
The Express server hosts the website.

### Project Structure

```text
DnD-Character-Creator/
├── public/
│   ├── data/
│   │   ├── backgrounds.json
│   │   ├── classes.json
│   │   ├── rules.json
│   │   └── species.json
│   ├── scripts/
│   │   ├── scripts.js
│   │   ├── random.js
│   │   ├── characters.js
│   │   ├── character-storage.js
│   │   ├── open5e.js
│   │   └── rules.js
│   ├── styles/
│   │   └── styles.css
│   ├── index.html
│   ├── create.html
│   ├── random.html
│   ├── characters.html
│   ├── rules.html
│   └── open5e-test.html
├── server/
│   ├── app.js
│   ├── mongo.js
│   ├── package.json
│   └── package-lock.json
├── docs/
└── .github/workflows/
```

### Important Files

| File | Purpose |
| --- | --- |
| `scripts.js` | Manual character creation and calculations |
| `random.js` | Random character generation |
| `characters.js` | Viewing, editing, and deleting characters |
| `character-storage.js` | Saving characters to browser storage |
| `open5e.js` | Retrieving and filtering API data |
| `rules.js` | Initializes the SRD Rules Explorer |
| `app.js` | Express web server |
| `mongo.js` | Existing MongoDB example backend |
| `styles.css` | Website appearance and layout |

---

## 4. Major Dependencies

| Dependency | Purpose |
| --- | --- |
| HTML | Website structure |
| CSS | Website styling |
| JavaScript | Application functionality |
| Node.js | Server runtime |
| Express | Website hosting |
| MongoDB Driver | Future database integration |
| dotenv | Environment variables |
| Nodemon | Automatic server restarts |
| Open5e | D&D reference information |
| PM2 | Production process management |

---

## 5. Required Environment Variables

| Variable | Purpose | Required |
| --- | --- | --- |
| `MONGO_URI` | MongoDB connection string | Only when running mongo.js |
| `SSH_TEMP_KEY` | GitHub Actions deployment SSH key | Automated deployment |

The deployment workflow also uses the following configuration 
variables:

| Variable | Purpose |
| --- | --- |
| `SSH_USER` | Username used to connect to the server |
| `SSH_HOST` | Address of the deployment server |
| `APP_DIR` | Directory containing the application |
| `PM2_NAME` | Name of the PM2 application process |

These are currently configured directly in the deployment workflow. 
They should eventually be moved into GitHub repository secrets 
or variables.

The frontend and standard Express server do not require environment 
variables. Open5e does not require an API key for the requests 
currently used.

> [!IMPORTANT]
> Never commit the `.env` file, passwords, database connection 
> strings, or private SSH keys to GitHub.

---

## 6. Local Setup

### Prerequisites

Install the following software:

- [Git](https://git-scm.com/)
- [Node.js and npm](https://nodejs.org/)
- [Visual Studio Code](https://code.visualstudio.com/)

### Clone the Repository

Open a terminal and run:

```bash
git clone https://github.com/basstbone/DnD-Character-Creator.git
cd DnD-Character-Creator
```

Switch to the development branch if continuing development:

```bash
git checkout dev
```

### Run Using Node.js

Navigate to the server folder and install dependencies:

```bash
cd server
npm ci
```

Start the development server:

```bash
npm run dev
```

Open the following address in a browser:

[http://localhost:3000](http://localhost:3000)

Alternatively, the server can be started using:

```bash
node app.js
```

The main character creation and management features work without 
MongoDB. Internet access is required to retrieve additional 
information from Open5e.

> [!NOTE]
> Do not open the HTML files directly from the file explorer. 
> The application uses fetch requests to load JSON data, which 
> requires a local web server.

---

## 7. Database and Data

### Local JSON Data

The application stores its core D&D rules and character options 
inside the `public/data` folder.

| File | Stored Information |
| --- | --- |
| `species.json` | Species and species information |
| `classes.json` | Classes, hit dice, and class progression |
| `backgrounds.json` | Backgrounds, ability increases, skills, and origin feats |
| `rules.json` | Ability score methods, proficiency bonuses, and supported levels |

These files provide the core information used for character 
calculations and allow basic character creation to continue 
if Open5e is unavailable.

### Character Storage

Characters are currently saved using the browser's `localStorage`.

The storage key is:

```javascript
dcc.characters.v1
```

Saved character records include information such as:

- Character name
- Species
- Class
- Background
- Level
- Ability scores
- Health
- Proficiency bonus
- Alignment
- Description

Characters remain saved after refreshing or closing the browser. 
However, they are not shared between different browsers, devices, 
or website origins.

The `character-storage.js` file manages the storage of character 
records. The `characters.js` file handles displaying, editing, 
and deleting those records.

### MongoDB

The project includes a MongoDB example backend in `server/mongo.js`. 
It currently uses a sample `hotel` database and an `items` collection.

MongoDB has not yet been connected to the D&D character management 
system. A future developer should replace the sample database 
structure with a character-specific database and collection.

---

## 8. Deployment

The project is configured to deploy to Google Cloud Platform (GCP) 
using GitHub Actions, SSH, and PM2.

The deployment workflow is located at:

```text
.github/workflows/re-deploy-main-to-gcp.yml
```

When changes are pushed to the `main` branch, the workflow:

1. Establishes an SSH connection to the GCP server.
2. Navigates to the application directory.
3. Pulls the latest repository changes.
4. Installs dependencies using `npm ci`.
5. Restarts the application using PM2.
6. Saves the PM2 process configuration.

The workflow can also be started manually through the GitHub 
Actions tab.

### Project Links

| Resource | Link |
| --- | --- |
| Live Application | [GCP Website](https://soliver.barrycumbie.com/index.html) |
| Demo Application | [Render Website](https://fullstack-slider.onrender.com/index.html) |
| GitHub Repository | [Repository](https://github.com/basstbone/DnD-Character-Creator) |
| Development Branch | [Dev Branch](https://github.com/basstbone/DnD-Character-Creator/tree/dev) |
| Issues | [GitHub Issues](https://github.com/basstbone/DnD-Character-Creator/issues) |
| Milestones | [GitHub Milestones](https://github.com/basstbone/DnD-Character-Creator/milestones) |

---

## 9. Integrations

### Open5e API

Open5e provides additional D&D information, including species, 
classes, backgrounds, spells, feats, and equipment.

**Base URL:**

```text
https://api.open5e.com/v2/
```

The application uses the following source filter to limit results 
to the 2024 SRD dataset:

```text
?document__key__in=srd-2024
```

### API Endpoints

| Information | API Endpoint |
| --- | --- |
| Species | `/v2/species/` |
| Classes | `/v2/classes/` |
| Backgrounds | `/v2/backgrounds/` |
| Spells | `/v2/spells/` |
| Feats | `/v2/feats/` |
| Equipment | `/v2/items/` |

The `open5e.js` file handles:

- API requests.
- Pagination.
- Caching.
- Source filtering.
- Fallback behavior.
- Displaying reference information.

### SRD Licensing

The project uses SRD 5.2.1, which is available under the Creative 
Commons Attribution 4.0 International License.

Future developers must preserve the existing attribution and 
verify that new D&D content complies with the SRD license.

> [!IMPORTANT]
> Open5e's 2024 source filter alone does not guarantee exact 
> SRD 5.2.1 compatibility. New content and calculations should 
> be checked against the official SRD.

---

## 10. Known Limitations

### Character Creation

- Character creation is limited to levels 1–5.
- Feat benefits are displayed but are not automatically applied 
  to character statistics.
- Spellcasting, subclass selection, and equipment selection 
  are not fully implemented.

### Character Management

- Character editing is limited to basic information such as name, 
  alignment, and description.
- Characters cannot be accessed across different devices.
- Character sheet printing and exporting are not implemented.

### Authentication

- User accounts and authentication are not implemented.

### Integrations

- Open5e may become unavailable or change its API structure.

---

## 11. Next Moves

The following improvements are recommended for the next developer.

| Priority | Task |
| --- | --- |
| High | Complete feat benefits and automatic stat adjustments |
| High | Complete class progression, subclass selection, and level-up choices |
| High | Implement spellcasting and equipment selection |
| Medium | Add user accounts and authentication |
| Medium | Allow complete editing of saved characters |
| Medium | Add printable and downloadable character sheets |
| Low | Expand character creation to levels 1–20 |
| Low | Improve mobile responsiveness and accessibility |

## [Individual Reports]()
