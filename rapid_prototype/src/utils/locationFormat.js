const STATE_ABBR = {
  Alabama: "AL", Alaska: "AK", Arizona: "AZ", Arkansas: "AR",
  California: "CA", Colorado: "CO", Connecticut: "CT", Delaware: "DE",
  Florida: "FL", Georgia: "GA", Hawaii: "HI", Idaho: "ID",
  Illinois: "IL", Indiana: "IN", Iowa: "IA", Kansas: "KS",
  Kentucky: "KY", Louisiana: "LA", Maine: "ME", Maryland: "MD",
  Massachusetts: "MA", Michigan: "MI", Minnesota: "MN", Mississippi: "MS",
  Missouri: "MO", Montana: "MT", Nebraska: "NE", Nevada: "NV",
  "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY",
  "North Carolina": "NC", "North Dakota": "ND", Ohio: "OH", Oklahoma: "OK",
  Oregon: "OR", Pennsylvania: "PA", "Rhode Island": "RI", "South Carolina": "SC",
  "South Dakota": "SD", Tennessee: "TN", Texas: "TX", Utah: "UT",
  Vermont: "VT", Virginia: "VA", Washington: "WA", "West Virginia": "WV",
  Wisconsin: "WI", Wyoming: "WY", "District of Columbia": "DC",
};

const STREET_REPLACEMENTS = [
  [/\bAvenue\b/gi, "Ave"],
  [/\bBoulevard\b/gi, "Blvd"],
  [/\bStreet\b/gi, "St"],
  [/\bDrive\b/gi, "Dr"],
  [/\bCourt\b/gi, "Ct"],
  [/\bCircle\b/gi, "Cir"],
  [/\bLane\b/gi, "Ln"],
  [/\bPlace\b/gi, "Pl"],
  [/\bRoad\b/gi, "Rd"],
  [/\bHighway\b/gi, "Hwy"],
  [/\bParkway\b/gi, "Pkwy"],
  [/\bTerrace\b/gi, "Ter"],
  [/\bTrail\b/gi, "Trl"],
  [/\bSquare\b/gi, "Sq"],
  [/\bNorth\b/gi, "N"],
  [/\bSouth\b/gi, "S"],
  [/\bEast\b/gi, "E"],
  [/\bWest\b/gi, "W"],
];

function abbreviateRoad(road) {
  return STREET_REPLACEMENTS.reduce((s, [pattern, abbr]) => s.replace(pattern, abbr), road);
}

export function formatNominatimAddress(address) {
  const road = address.road || address.pedestrian || address.footway || address.path || "";
  const city = address.city || address.town || address.village || address.hamlet || address.suburb || "";
  const state = STATE_ABBR[address.state] || address.state || "";

  const parts = [];
  const streetParts = [];
  if (address.house_number) streetParts.push(address.house_number);
  if (road) streetParts.push(abbreviateRoad(road));
  if (streetParts.length) parts.push(streetParts.join(" "));
  if (city) parts.push(city);

  const stateZip = [state, address.postcode].filter(Boolean).join(" ");
  if (stateZip) parts.push(stateZip);

  return parts.join(", ");
}
