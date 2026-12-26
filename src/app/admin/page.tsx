import Brand from "@/Brand";
import { ArrowLeft } from "lucide-react";
import Dashboard from "./Dashboard";
import "./admin.css";

export const metadata = { title: "Panel zamówień · obraz od serca", robots: { index: false } };

export default function AdminPage() {
  return (
    <>
      <header>
        <div className="container header-content">
          <Brand />
          <a className="link" href="/">
            <ArrowLeft size={18} /> Do sklepu
          </a>
        </div>
      </header>
      <main className="container admin section">
        <Dashboard />
      </main>
    </>
  );
}
