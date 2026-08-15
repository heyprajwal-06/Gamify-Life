import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./lib/localStorageShim.js";
import "./index.css";
import LifeAuditApp from "./LifeAuditApp.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LifeAuditApp />
  </StrictMode>
);
