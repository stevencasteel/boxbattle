import { createRoot } from "react-dom/client";
import "@fontsource-variable/jost";
import "./ui/styles.css";
import { App } from "./ui/App";

createRoot(document.getElementById("root")!).render(<App />);
