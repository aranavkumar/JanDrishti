import { createRoot } from "react-dom/client";
import "./style.css";
import Officer from "./Officer";
import { useReports } from "./reportService";

function OfficerPortal() {
  const store = useReports(true);
  return <Officer store={store} />;
}

createRoot(document.getElementById("root")!).render(<OfficerPortal />);
