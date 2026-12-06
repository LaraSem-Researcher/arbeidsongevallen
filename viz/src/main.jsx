import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Adds .transition() to D3 selections. The d3 bundle is marked side-effect free, so the
// production build drops this unless it is imported directly.
import "d3-transition";
import App from "./App.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
