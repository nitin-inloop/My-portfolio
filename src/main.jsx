import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

const root = document.getElementById("root");
/* The build writes the finished page into #root; in development it is empty. */
if (root.firstElementChild) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);
