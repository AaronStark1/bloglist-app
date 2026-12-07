# My BlogList App
## 🌐 Live Application: [bloglist-app-op8x.onrender.com](https://bloglist-app-op8x.onrender.com)
[![View Live App on Render](https://img.shields.io/badge/Live%20App-Render-46E3B7?style=for-the-badge&logo=render)](https://bloglist-app-op8x.onrender.com)

## ✨ Features
- User authentication (login/signup)
- Add and delete blogs
- View, like and comment on blogs by different users
- View all user and blog details 
- Responsive design
- Built using MERN stack

## 🛠️ Tech Stack

### 💻 Frontend
[![React](https://img.shields.io/badge/-React-61DAFB?logo=react&logoColor=white&style=for-the-badge)](https://reactjs.org/)
[![React Router](https://img.shields.io/badge/-React_Router-CA4245?logo=reactrouter&logoColor=white&style=for-the-badge)](https://reactrouter.com/)
[![Vite](https://img.shields.io/badge/-Vite-646CFF?logo=vite&logoColor=white&style=for-the-badge)](https://vitejs.dev/)

The client lives in `client/` and builds into `dist/`, which Express serves. It uses plain CSS (no UI framework) in a "Geometric Dark" design language: Unbounded and Manrope, self-hosted; square corners; no CSS shadows or gradients; light is drawn on `<canvas>`. One accent, ember `#e44b3c`, is reserved for figures, progress and the single primary action per view.

The landing page opens with an interactive 3D blog orbit (`client/src/orbit/`). Twelve featured essays from the seed catalog are rendered as pure-CSS 3D folios and moved by spring physics on the page's single animation loop. It supports drag-to-throw, an orbit/grid switch, `/` search, category filters, a focus view and a reading list. Cover art is in `client/public/blog-covers/`; `CREDITS.md` there lists the source of every image taken from an essay.


### 🔧 Backend
[![Node.js](https://img.shields.io/badge/-Node.js-339933?logo=node.js&logoColor=white&style=for-the-badge)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/-Express.js-000000?logo=express&logoColor=white&style=for-the-badge)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/-MongoDB-47A248?logo=mongodb&logoColor=white&style=for-the-badge)](https://mongodb.com/)
[![Mongoose](https://img.shields.io/badge/-Mongoose-880000?logo=mongoose&logoColor=white&style=for-the-badge)](https://mongoosejs.com/)
[![JWT](https://img.shields.io/badge/-JWT-000000?logo=jsonwebtokens&logoColor=white&style=for-the-badge)](https://jwt.io/)

### 🧪 Dev Tools
[![Node test runner](https://img.shields.io/badge/-node:test-339933?logo=node.js&logoColor=white&style=for-the-badge)](https://nodejs.org/api/test.html)
[![Supertest](https://img.shields.io/badge/-Supertest-000000?style=for-the-badge)](https://github.com/ladjs/supertest)
[![MongoDB Memory Server](https://img.shields.io/badge/-mongodb--memory--server-47A248?logo=mongodb&logoColor=white&style=for-the-badge)](https://github.com/typegoose/mongodb-memory-server)
[![Dotenv](https://img.shields.io/badge/-Dotenv-8DD6F9?logo=dotenv&logoColor=black&style=for-the-badge)](https://www.npmjs.com/package/dotenv)
[![Git](https://img.shields.io/badge/-Git-F05032?logo=git&logoColor=white&style=for-the-badge)](https://git-scm.com/)


## 🔐 Environment Variables

To run this project, you will need to add the following environment variables to your .env file

`MONGODB_URI` : 'your MONGO_DB uri'

`SECRET` : 'your_jwt_secret'

`PORT` : 3001

Optional:

`TEST_MONGODB_URI` : a separate database for `npm test`. If it is unset, the tests start an in-memory MongoDB. They refuse to run against the database in `MONGODB_URI`, because they delete every blog and user.

`SEED_PASSWORD` : the password `npm run seed` gives the contributors it creates (a random one is printed otherwise)

### Prerequisites
 [![Node.js](https://skillicons.dev/icons?i=nodejs&theme=light)](https://nodejs.org/)
[![MongoDB](https://skillicons.dev/icons?i=mongodb&theme=light)](https://www.mongodb.com/)


## 🧩 Run Locally

Clone the project

```bash
  git clone https://github.com/AaronStark1/bloglist-app.git
```

Go to the project directory

```bash
  cd bloglist-app
```

Install dependencies

```bash
  npm install
```

Start the API (port 3001) and the Vite dev server (port 5173, proxying `/api`) together

```bash
  npm run dev
```

Build the client into `dist/`, then serve it with the API on port 3001

```bash
  npm run build:ui
  npm start
```

Seed the index with the starter catalog of engineering essays (`utils/seed-data.json`). This inserts only into a database without blogs; `--force` adds whichever catalog entries are missing next to existing ones; `--dry-run` writes nothing. Existing records are never deleted or changed.

```bash
  npm run seed
  npm run seed -- --force
  npm run seed -- --dry-run --force
```

Run the backend tests

```bash
  npm test
```



## Screenshots
### Detailed Blog View
![detailed_blog_view](https://github.com/user-attachments/assets/53eb980e-6c50-4b0f-a842-4141039f12f4)

### Blog Creation Form
![blog_creation_form](https://github.com/user-attachments/assets/08626cdf-814f-44a1-8e83-55622e7a6e3a)

### New Blog Added
![blog_added](https://github.com/user-attachments/assets/f8359eeb-5473-4250-809f-d46be04795a0)

### User Details View
![user_detail_view](https://github.com/user-attachments/assets/b3b96f0e-5eeb-4a9e-847e-7e5710699b1c)
