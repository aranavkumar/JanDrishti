export const stages = [
  "Recorded",
  "In review",
  "Assigned",
  "In progress",
  "Verified resolved",
] as const;
export type Status = (typeof stages)[number];
export type Issue = {
  id: string;
  title: string;
  category: string;
  area: string;
  status: Status;
  team: string;
  description: string;
  impact: string;
  supporters: number;
  point: [number, number];
  photo?: string;
};
export const areas = ["Connaught Place", "Khan Market", "Gole Market"];
export const categories = [
  "Roads",
  "Lighting",
  "Water",
  "Sanitation",
  "Drainage",
];
export const samples: Issue[] = [
  {
    id: "JD-1042",
    title: "Pothole on the Outer Circle",
    category: "Roads",
    area: "Connaught Place",
    status: "In progress",
    team: "Road maintenance",
    description:
      "A broken section of asphalt near the crossing collects water after rain.",
    impact: "Cyclists and two-wheeler riders swerve into traffic.",
    supporters: 12,
    point: [56, 27],
    photo: "/art/road.jpg",
  },
  {
    id: "JD-1041",
    title: "Streetlight out near Khan Market",
    category: "Lighting",
    area: "Khan Market",
    status: "In review",
    team: "Street lighting",
    description:
      "The lamp beside a sample bus shelter stays dark after sunset.",
    impact: "People waiting for the evening bus have limited visibility.",
    supporters: 7,
    point: [79, 85],
  },
  {
    id: "JD-1040",
    title: "Leaking water main by Gole Market",
    category: "Water",
    area: "Gole Market",
    status: "Assigned",
    team: "Water maintenance",
    description: "Water pools along the pavement beside a pipe joint.",
    impact: "Pedestrians have to step off the pavement.",
    supporters: 5,
    point: [18, 41],
  },
  {
    id: "JD-1039",
    title: "Waste cleared at market lane",
    category: "Sanitation",
    area: "Connaught Place",
    status: "Verified resolved",
    team: "Waste services",
    description:
      "A collection point that blocked the entrance was cleared in this example.",
    impact: "The market entrance is accessible again.",
    supporters: 9,
    point: [47, 38],
  },
  {
    id: "JD-1038",
    title: "Blocked storm drain",
    category: "Drainage",
    area: "Khan Market",
    status: "Recorded",
    team: "Ward intake",
    description: "Leaves and litter cover a drain inlet at the corner.",
    impact: "Rainwater spreads across the footpath.",
    supporters: 3,
    point: [89, 77],
  },
];
