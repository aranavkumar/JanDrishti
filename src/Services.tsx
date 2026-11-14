import { useState } from "react";
import {
  Search,
  ChevronDown,
  ArrowUpRight,
  Route,
  Lightbulb,
  Trash2,
  Waves,
  Droplets,
  Trees,
  Footprints,
  Bug,
  Bath,
  type LucideIcon,
} from "lucide-react";

import {
  CouncilRepresentation,
  GovernmentRoute,
  otherAuthorities,
} from "./Accountability";

const ndmc = "https://www.ndmc.gov.in/";
const departments = {
  civil: {
    name: "Civil Engineering I",
    role: "Chief Engineer, Civil I",
    head: "Purnesh Kumar",
    source: "departments/civil_i.aspx",
  },
  lighting: {
    name: "Electricity I",
    role: "Chief Engineer, Electrical I",
    head: "Deepak Sachdeva",
    source: "departments/electricity_i.aspx",
  },
  health: {
    name: "Public Health",
    role: "Medical Officer of Health",
    head: "Dr. Shakuntala Srivastava",
    source: "departments/public_health.aspx",
  },
  parks: {
    name: "Horticulture",
    role: "Director, Horticulture (North)",
    head: "Jitender Singh",
    source: "departments/horticulture.aspx",
  },
} as const;

type Service = {
  name: string;
  unit: string;
  department: keyof typeof departments;
  scope: string;
  otherAuthority?: keyof typeof otherAuthorities;
  icon: LucideIcon;
};
const services: Service[] = [
  {
    name: "Roads and potholes",
    otherAuthority: "roads",
    unit: "Road divisions",
    department: "civil",
    scope:
      "Repairing damaged surfaces and resurfacing roads maintained by NDMC. The road division depends on the street.",
    icon: Route,
  },
  {
    name: "Streetlights",
    unit: "Road Lighting Division",
    department: "lighting",
    scope:
      "Maintaining lamps and lighting equipment on NDMC roads, including dark stretches and faulty street lights.",
    icon: Lightbulb,
  },
  {
    name: "Garbage collection",
    unit: "Sanitation Wing",
    department: "health",
    scope:
      "Collecting municipal solid waste through neighbourhood sanitation circles and collection routes.",
    icon: Trash2,
  },
  {
    name: "Sewers and open manholes",
    unit: "Sewer Maintenance Division",
    department: "civil",
    scope:
      "Looking after public sewers, blockages, overflows and covers on NDMC sewer chambers. A chamber belonging to another utility should be identified by its owner’s marking.",
    icon: Waves,
  },
  {
    name: "Water supply and leaks",
    otherAuthority: "water",
    unit: "Water Supply Division",
    department: "civil",
    scope:
      "Distributing water supplied by Delhi Jal Board through NDMC’s local network and maintaining its pipes and valves.",
    icon: Droplets,
  },
  {
    name: "Footpaths and road signs",
    otherAuthority: "roads",
    unit: "Road divisions",
    department: "civil",
    scope:
      "Maintaining pavements, signs and street furniture on municipal roads.",
    icon: Footprints,
  },
  {
    name: "Drains and waterlogging",
    unit: "Road divisions",
    department: "civil",
    scope:
      "Maintaining roadside stormwater drains and clearing silt so rainwater can flow away.",
    icon: Waves,
  },
  {
    name: "Public toilets and sanitation",
    unit: "Sanitation Wing",
    department: "health",
    scope:
      "Organising cleaning and upkeep of NDMC public and community toilet facilities.",
    icon: Bath,
  },
  {
    name: "Mosquito control",
    unit: "Anti-larval and surveillance wing",
    department: "health",
    scope:
      "Monitoring mosquito breeding and organising local anti-larval work.",
    icon: Bug,
  },
  {
    name: "Parks and gardens",
    otherAuthority: "parks",
    unit: "Horticulture divisions",
    department: "parks",
    scope:
      "Caring for planting and green spaces in NDMC gardens. The organisation chart names a North director and leaves the South director entry blank.",
    icon: Trees,
  },
];
function Source({ path, children }: { path: string; children: string }) {
  return (
    <a
      className="directorySource"
      href={ndmc + path}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <ArrowUpRight size={14} aria-hidden="true" />
    </a>
  );
}
export default function Services() {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const results = services.filter((s) =>
    [
      s.name,
      s.scope,
      s.unit,
      departments[s.department].name,
      departments[s.department].head,
      ...(s.otherAuthority
        ? Object.values(otherAuthorities[s.otherAuthority])
        : []),
    ]
      .join(" ")
      .toLowerCase()
      .includes(term),
  );
  return (
    <section className="directory">
      <div className="pageHeading">
        <span className="kicker">NEW DELHI · CIVIC ACCOUNTABILITY</span>
        <h1>Who looks after what?</h1>
        <p>
          Choose a service to see who does the work, which elected leaders
          represent residents, and where a minister’s portfolio applies. For
          roads, water and gardens, the answer depends on who maintains the
          asset.
        </p>
      </div>
      <div className="directoryTools">
        <label className="search">
          <Search size={18} />
          <input
            aria-label="Search the service directory"
            placeholder="Search potholes, garbage, streetlights…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <small>Sources checked 14 November 2026</small>
      </div>
      <div className="panel">
        <div className="panelHead">
          <h2>Service directory</h2>
          <small aria-live="polite">
            {results.length} {results.length === 1 ? "service" : "services"}
          </small>
        </div>
        {results.map(
          ({ name, department, scope, unit, otherAuthority, icon: Icon }) => {
            const d = departments[department];
            return (
              <details className="directoryItem" key={name}>
                <summary>
                  <span className="cat">
                    <Icon size={19} />
                  </span>
                  <strong>{name}</strong>
                  <span className="deptName">
                    {otherAuthority
                      ? "Compare authorities"
                      : "Council and department"}
                    <ChevronDown size={16} />
                  </span>
                </summary>
                <div className="directoryDetail">
                  <span className="kicker">MUNICIPAL GOVERNMENT</span>
                  <h3>When NDMC maintains the asset</h3>
                  <p>
                    <b>New Delhi Municipal Council · {d.name}</b>
                    <br />
                    {unit}
                  </p>
                  <p>{scope}</p>
                  <dl>
                    <dt>Council chairperson</dt>
                    <dd>Manoj Kumar Dwivedi, IAS</dd>
                    <dt>{d.role}</dt>
                    <dd>{d.head}</dd>
                  </dl>
                  <div className="directorySources">
                    <Source path={d.source}>Department responsibilities</Source>
                    <Source path="org_chart/default.aspx">
                      NDMC leadership chart
                    </Source>
                    <Source path="contact_us/contact_us.aspx">
                      Official contact directory
                    </Source>
                  </div>
                  {otherAuthority && <GovernmentRoute route={otherAuthority} />}
                  <CouncilRepresentation />
                </div>
              </details>
            );
          },
        )}
        {!results.length && (
          <div className="empty">
            <p>No services match “{query}”.</p>
            <button className="secondary" onClick={() => setQuery("")}>
              Show all services
            </button>
          </div>
        )}
      </div>
      <p className="directoryNote">
        Party labels identify elected officeholders. The service department
        organises repairs. The named departmental head oversees a division, and
        the engineer assigned to an individual repair depends on its location
        and work order.
      </p>
    </section>
  );
}
