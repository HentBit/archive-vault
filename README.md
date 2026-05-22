# Getting Started with Archive App

This project was bootstrapped with Vite, React (TypeScript), and Firebase.

## Available Scripts

In the project directory, you can run:

### `npm run dev`

Runs the app in the development mode.\
Open [http://localhost:5173](http://localhost:5173) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm run build`

Builds the app for production to the `dist` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

### `npm run preview`

Locally preview the production build to test it before deploying.

### `npm run lint`

Runs ESLint to check the code structure, find syntax problems, and maintain clean code quality according to the project rules.

## Project Structure & Features

* **Authentication:** Secured by Firebase Auth (login and registration modules).
* **Database:** Powered by Cloud Firestore with strict security rules (`firestore.rules`).
* **Document Editor:** Interactive core module allowing creation, deletion, and real-time document editing.
* **Pinning Logic:** Built-in algorithm to sort and prioritize important files.
* **Audit Logs:** Full logging system (`audit_logs`) tracking user actions for administrative safety.

## Learn More

You can learn more in the [Vite documentation](https://vitejs.dev/).\
To learn React, check out the [React documentation](https://react.dev/).
