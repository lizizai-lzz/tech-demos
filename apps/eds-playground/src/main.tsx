import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@epicgames/epic-typeface-inter/index.css";
import "@epicgames/epic-typeface-recursive/index.css";
import "./index.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);