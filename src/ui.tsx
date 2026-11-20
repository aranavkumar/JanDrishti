import { useEffect, useRef, type ReactNode } from "react";
import {
  X,
  Route,
  Lightbulb,
  Droplets,
  Trash2,
  Waves,
  MapPin,
  ChevronRight,
  LocateFixed,
} from "lucide-react";
import type { Issue } from "./data";
export function Mark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 42 42"
      width="38"
      height="38"
      fill="none"
    >
      <path
        d="M2 21Q20-8 40 21Q21 50 2 21Z"
        stroke="currentColor"
        strokeWidth="3"
      />
      <circle cx="21" cy="21" r="9" stroke="currentColor" strokeWidth="3" />
      <circle cx="21" cy="21" r="4" fill="#f9a83d" />
    </svg>
  );
}
export function Category({ name }: { name: string }) {
  const Icon =
    {
      Roads: Route,
      Lighting: Lightbulb,
      Water: Droplets,
      Sanitation: Trash2,
      Drainage: Waves,
    }[name] ?? Route;
  return (
    <span className={"cat " + name}>
      <Icon size={21} />
    </span>
  );
}
export function Status({ value }: { value: string }) {
  return (
    <span className={"status s" + value.split(" ").join("")}>
      <i />
      {value}
    </span>
  );
}
export function Row({
  issue,
  onOpen,
}: {
  issue: Issue;
  onOpen: (i: Issue) => void;
}) {
  return (
    <button className="issueRow" onClick={() => onOpen(issue)}>
      <Category name={issue.category} />
      <span className="rowText">
        <strong>{issue.title}</strong>
        <small>
          <MapPin size={12} />
          {issue.area} <b>·</b> {issue.category}
        </small>
      </span>
      <Status value={issue.status} />
      <ChevronRight className="rowArrow" size={15} />
    </button>
  );
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => {
      d?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="dialogIn">
        <div className="dialogHead">
          <span className="kicker">JANDRISHTI / DEMO</span>
          <button className="iconBtn" aria-label="Close dialog" onClick={close}>
            <X size={19} />
          </button>
        </div>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
export function CityMap({
  issues,
  onOpen,
  large = false,
}: {
  issues: Issue[];
  onOpen: (i: Issue) => void;
  large?: boolean;
}) {
  return (
    <div className={"map " + (large ? "large" : "")}>
      <svg aria-hidden="true" viewBox="0 0 500 260" preserveAspectRatio="none">
        <defs>
          <pattern
            id="blocks"
            width="50"
            height="36"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-21)"
          >
            <rect width="50" height="36" fill="#e2e6da" />
            <rect x="3" y="3" width="18" height="12" rx="2" fill="#ced9ca" />
            <rect x="24" y="4" width="23" height="10" fill="#d1d9cc" />
            <path d="M0 0h50M0 18h50M0 0v36" stroke="#faf8ed" strokeWidth="4" />
          </pattern>
        </defs>
        <rect width="500" height="260" fill="url(#blocks)" />
        {/* Connaught Place's concentric circles anchor this central Delhi schematic. */}
        <g fill="none" stroke="#fffaf0" strokeWidth="7">
          <path d="M248 69L126 -12M248 69L224 -8M248 69L335 -8M248 69L509 27M248 69L412 134M248 69L369 278M248 69L217 271M248 69L-5 142M248 69L-5 72" />
          <ellipse cx="248" cy="69" rx="55" ry="36" />
          <ellipse cx="248" cy="69" rx="38" ry="24" />
          <ellipse cx="248" cy="69" rx="24" ry="14" fill="#abc49e" />
          <circle cx="90" cy="98" r="16" />
        </g>
        <path d="M45 162L348 150L357 175L51 187Z" fill="#b6cdae" />
        <path
          d="M23 175L355 162L482 219"
          fill="none"
          stroke="#fff1cb"
          strokeWidth="6"
        />
        <circle
          cx="355"
          cy="162"
          r="13"
          fill="#b7cca8"
          stroke="#fff9e9"
          strokeWidth="4"
        />
      </svg>
      <span className="mapLabel l1">GOLE MARKET</span>
      <span className="mapLabel l2">CONNAUGHT PLACE</span>
      <span className="mapLabel l3">KHAN MARKET</span>
      <span className="mapLabel" style={{ left: "64%", top: "57%" }}>
        INDIA GATE
      </span>
      {issues.filter((i) => i.point).map((i, n) => (
        <button
          key={i.id}
          aria-label={"View " + i.title}
          onClick={() => onOpen(i)}
          style={{ left: i.point![0] + "%", top: i.point![1] + "%" }}
          className={"pin pin" + (n % 3)}
        >
          <MapPin size={20} fill="currentColor" />
          <i />
        </button>
      ))}
      <span className="mapScale">
        <LocateFixed size={12} /> New Delhi · schematic
      </span>
    </div>
  );
}
