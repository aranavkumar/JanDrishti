import { ArrowUpRight, MapPin } from "lucide-react";
import type { Issue } from "./data";

export default function MapLink({location, area}: Pick<Issue, "location" | "area">) {
  const gps = location?.source === "gps" && Number.isFinite(location.latitude) && Number.isFinite(location.longitude);
  const query = gps ? `${location.latitude},${location.longitude}` : area.trim();
  if (!query) return null;
  return <a className="mapLink" href={"https://www.google.com/maps/search/?" + new URLSearchParams({api:"1",query})}
    target="_blank" rel="noopener noreferrer">
    <MapPin size={15}/>{gps ? "Open pin in Google Maps" : "Search address in Google Maps"}<ArrowUpRight size={14}/>
  </a>;
}
