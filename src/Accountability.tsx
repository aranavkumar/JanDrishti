const ministerProfile = "https://delhi.gov.in/profile/shri-pravesh-sahib-singh";

export function RecordLink({
  href,
  children,
}: {
  href: string;
  children: string;
}) {
  return (
    <a
      className="directorySource"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children} ↗
    </a>
  );
}

export const otherAuthorities = {
  roads: {
    authority: "Delhi Public Works Department (PWD)",
    level: "Delhi government",
    condition: "If PWD maintains the road",
    work: "Look up the road and stretch in PWD’s road register. Its road division handles maintenance on listed stretches.",
    portfolio: "Public Works",
    minister: "Parvesh Sahib Singh Verma",
    party: "Bharatiya Janata Party (BJP)",
    record: ministerProfile,
    serviceRecord: "https://pwd.delhi.gov.in/pwd/roads-pwd",
    linkLabel: "Find a PWD road",
  },
  water: {
    authority: "Delhi Jal Board",
    level: "Delhi government",
    condition: "If the problem is with the incoming bulk supply",
    work: "Delhi Jal Board supplies water in bulk to NDMC. NDMC’s Water Supply Division distributes it locally and handles leaks in its own pipes.",
    portfolio: "Water",
    minister: "Parvesh Sahib Singh Verma",
    party: "Bharatiya Janata Party (BJP)",
    record: ministerProfile,
    serviceRecord:
      "https://www.ndmc.gov.in/departments/civil_i_water_division.aspx",
    linkLabel: "Water supply responsibilities",
  },
  parks: {
    authority: "Central Public Works Department (CPWD)",
    level: "Union government",
    condition: "If CPWD maintains the garden",
    work: "CPWD’s Horticulture Directorate lists the Central Vista and Shanti Path among its New Delhi sites.",
    portfolio: "Housing and Urban Affairs",
    minister: "Manohar Lal",
    party: "Bharatiya Janata Party (BJP)",
    record: "https://sansad.in/ls/members/biography/5792?from=members",
    serviceRecord:
      "https://www.cpwd.gov.in/Publication/ManualVolume1-merged.pdf",
    linkLabel: "CPWD horticulture remit",
  },
} as const;

export function GovernmentRoute({
  route,
}: {
  route: keyof typeof otherAuthorities;
}) {
  const item = otherAuthorities[route];
  return (
    <section className="authorityBranch">
      <span className="kicker">{item.level}</span>
      <h3>{item.condition}</h3>
      <p>
        <b>{item.authority}.</b> {item.work}
      </p>
      <dl>
        <dt>Minister for {item.portfolio}</dt>
        <dd>{item.minister}</dd>
        <dd className="partyName">{item.party}</dd>
      </dl>
      <div className="directorySources">
        <RecordLink href={item.record}>Minister and party</RecordLink>
        <RecordLink href={item.serviceRecord}>{item.linkLabel}</RecordLink>
      </div>
    </section>
  );
}

export function CouncilRepresentation() {
  return (
    <section className="councilRepresentation">
      <h3>Who represents residents on the council?</h3>
      <p>
        These representatives sit on NDMC because of the offices they hold.
        Assembly voters elect MLAs in their constituencies. Lok Sabha voters
        elect their MP.
      </p>
      <ul className="repList">
        <li>
          <b>Parvesh Sahib Singh Verma</b>
          <span>New Delhi MLA · Bharatiya Janata Party (BJP)</span>
        </li>
        <li>
          <b>Virender Singh Kadian</b>
          <span>Delhi Cantt MLA · Aam Aadmi Party (AAP)</span>
        </li>
        <li>
          <b>Bansuri Swaraj</b>
          <span>New Delhi MP · Bharatiya Janata Party (BJP)</span>
        </li>
      </ul>
      <div className="directorySources">
        <RecordLink href="https://ndmc.gov.in/council_members.aspx">
          Council membership
        </RecordLink>
        <RecordLink href="https://delhiassembly.delhi.gov.in/sites/default/files/2025-07/list_of_members.pdf">
          Assembly affiliations
        </RecordLink>
        <RecordLink href="https://sansad.in/ls/members/biographyM/5588?from=members">
          Lok Sabha profile
        </RecordLink>
      </div>
    </section>
  );
}
