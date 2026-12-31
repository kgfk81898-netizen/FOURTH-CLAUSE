# FOURTH CLAUSE — Washington, D.C. Full-City World Expansion Addendum

This addendum extends `VISUAL-REFERENCE-PACK.md`. It is a direct requirement from the project owner: Washington, D.C. must feel like a real, open, navigable city rather than a collection of fenced story arenas.

## Core requirement: reproduce the real city, not a small set

Build the playable Washington map around the real District of Columbia geography and street network. The target is **geographic fidelity and a continuous city**, not a claim that every single building interior can be reproduced at 1:1 detail.

- Use the District's real boundary, street centerlines, street names, block shapes, diagonals, circles, bridges, waterfronts, parks, rail corridors and elevation changes as the base map.
- Do not compress distant neighborhoods into adjacent blocks, straighten diagonal avenues, invent shortcuts, or turn the city into disconnected mission hubs.
- Preserve the real relationship between the National Mall, White House, Capitol, Union Station, Georgetown, Foggy Bottom, Rock Creek Park, the Potomac, Anacostia River and the bridges.
- The player must be able to travel naturally between districts by connected streets, sidewalks, alleys where appropriate, park paths and transit entrances. Use boundaries only where they exist in the real city or where the screenplay requires a temporary story closure.
- Populate non-story streets with believable buildings, traffic, parked cars, pedestrians, shops, bus stops, street trees, signs, streetlights, construction, service alleys and ordinary city activity. Do not leave large empty gray blocks between mission locations.
- Use accurate exterior silhouettes and street-level detail for landmark buildings; use modular but locally appropriate architecture for ordinary blocks. Interior detail can be selective and driven by gameplay.

## Authoritative geographic data

Use official DC GIS / DDOT data as the geometry foundation instead of eyeballing a map:

- [DDOT Roadway Centerlines dataset](https://opendata.dc.gov/pages/375c05f26cda408ca87447e82b49e518) — current official roadway-centerline source, covering roads and alleys open to traffic.
- [DDOT Street Centerline live GIS layer](https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_APPS/DDOT_TOPS/MapServer/5) — near-full street-centerline network, including streets, alleys, ramps, service roads and trails (driveways excluded).
- [Official DC functional-classification map (PDF)](https://ocp.dc.gov/sites/default/files/dc/sites/ddot/publication/attachments/functional_classification_map_0.pdf) — distinguishes interstate, freeway/expressway, arterial, collector and local streets.
- [DC Open Data portal](https://opendata.dc.gov/) — source for additional buildings, parks, trees, transit, addresses and public-space layers.

Use the correct coordinate reference system and preserve source metadata. Validate imported roads against aerial imagery and current street-level references; the centerline layer is a road-network guide, not a complete representation of lane markings, curb geometry, sidewalks or building footprints.

## World layout: connected districts

The city should include these districts as a connected world, even when some are initially lower-detail or have fewer missions:

### Central / core Washington
- **National Mall & Federal Triangle:** broad ceremonial lawns, Smithsonian buildings, museums, monuments, Constitution Avenue and Independence Avenue.
- **Downtown / Penn Quarter / Chinatown:** dense office and hotel blocks, retail streets, Capital One Arena area, restaurants and Metro access.
- **White House / Lafayette Square / President's Park:** exact landmark placement, park geometry and surrounding street network.
- **Foggy Bottom / West End:** mixed institutional, residential and commercial blocks; George Washington University context; Watergate and Kennedy Center edges.
- **Georgetown:** distinct historic street scale, brick townhouses, waterfront, C&O Canal and Key Bridge connection.
- **Dupont Circle:** recognizable circular intersection, radial streets, embassies, rowhouses, cafés and small parks.
- **Logan Circle / Shaw / U Street:** historic rowhouse fabric, neighborhood commercial strips, nightlife streets and changing building heights.
- **Capitol Hill / Eastern Market:** residential grid, brick rowhouses, Eastern Market, parks and the Capitol approach.
- **NoMa / Union Station / H Street NE:** rail infrastructure, station approaches, newer office/residential buildings, older commercial corridors and H Street activity.
- **Southwest Waterfront / The Wharf / Navy Yard:** riverfront promenades, marinas, stadium district context, modern development and industrial/service edges.

### Wider city and natural edges
- **Rock Creek Park and surrounding neighborhoods:** a large green corridor with real park roads, trails, bridges, wooded slopes and transitions into the urban grid.
- **Adams Morgan / Mount Pleasant / Columbia Heights:** dense neighborhood streets, varied façades, retail corridors and steep local topography.
- **Brookland / Catholic University area:** quieter residential blocks, institutional campus character and rail connections.
- **Anacostia / Historic Anacostia:** river crossings, neighborhood commercial streets, historic residential fabric and parkland.
- **Kingman Island / Anacostia Riverwalk / parks:** open waterfront, trails, wetlands and broad skyline views.

### Connected regional approaches outside the District
The screenplay also uses nearby Virginia and Maryland locations. Represent them as coherent adjoining regions rather than pretending they are inside Washington:
- **Rosslyn and Arlington:** Key Bridge approach, Rosslyn skyline, Arlington National Cemetery and the Pentagon-area context.
- **Mount Weather / Bluemont, Virginia:** a separate mountain-region mission environment, not a Washington suburb.
- **Annapolis / Chesapeake Bay:** separate pre-dawn waterfront environment.
- **Fort Meade and Walter Reed:** distinct institutional destinations with their own surrounding road context.

## Start area and secondary areas

Do not begin the game inside a sealed compound, a tiny street box, or a mission-only corridor. The opening playable area should be a believable, freely explorable slice of the real city with several streets in every direction, visible distant landmarks, normal civilian life and multiple routes out.

Recommended production sequence:
1. **Opening playable district:** build a contiguous central-city slice connecting Downtown/Penn Quarter, the White House/Lafayette Square edge, Foggy Bottom and the National Mall approaches. This gives the player recognizable Washington immediately and multiple directions to explore.
2. **Early secondary districts:** expand into Georgetown/Key Bridge, Dupont Circle/West End, Capitol Hill/Eastern Market and Union Station/NoMa. Connect every expansion physically to the first area.
3. **Later city expansion:** add Shaw/U Street/Adams Morgan, Navy Yard/Southwest Waterfront, Anacostia and Rock Creek Park. These areas should not be mere menu-selectable levels; they belong to the same continuous world.
4. **Regional story maps:** add Arlington/Rosslyn, Mount Weather, Annapolis/Chesapeake Bay, Fort Meade and Walter Reed as adjoining or separately streamed regions according to real travel distance and story transitions.

The starting point is a production recommendation, not a change to the screenplay's chronological opening. The first playable tutorial may occur in a free-roam slice before the first scripted mission, but it must not rewrite the film's story sequence.

## Density, scale and streaming

- Build a continuous road graph first; then add blocks, building masses, sidewalks, traffic systems and pedestrian zones.
- Keep actual relative distances and travel times plausible. Do not shrink the National Mall or place Georgetown beside Capitol Hill.
- Use large-world streaming / additive scene loading by district so the player can travel without visible hard map walls or long artificial corridors. Hide streaming transitions with natural urban occlusion, bends, bridges or district thresholds—not invisible barriers.
- Maintain a distant skyline and recognizable landmark sightlines where geography allows. Use terrain, building heights and tree cover to occlude views naturally.
- Create high-detail hero zones around screenplay locations and lower-cost but convincing background zones elsewhere. Secondary areas still need authentic street layouts, building variety and civilian life.
- Do not model every building interior. Prioritize accurate exterior footprints, heights, façade styles and street frontage; create interiors only for mission spaces, shops or buildings the player can enter.
- Do not make the whole city uniformly pristine or uniformly ruined. Match neighborhood character, maintenance, lighting, traffic and time-of-day.

## Acceptance criteria — do not call Washington complete until

1. The playable road network follows official DC street-centerline geometry and preserves major diagonals, circles, bridges and waterfront relationships.
2. The player can move continuously between at least the opening core and its adjoining secondary districts without artificial map walls.
3. The White House, Capitol, National Mall, Union Station, Georgetown, Key Bridge, Watergate, Rock Creek corridor and Eastern Market occupy geographically correct relative positions.
4. Ordinary blocks between landmarks are populated and visually plausible; no large blank terrain gaps.
5. Each district has distinct architecture, street furniture, vegetation, signage, traffic and ambient activity.
6. The team supplies an in-engine top-down map comparison against the official DC GIS map plus street-level screenshots from multiple districts.
7. Performance is measured on the actual target platform; use LODs, occlusion, instancing and streaming rather than shrinking the city into an inaccurate miniature.

**Important honesty rule:** a full-city, geographically faithful Washington environment is a major production scope. A single generated image or AI report is not implementation. The team must deliver the map geometry, environment assets, working district streaming and in-engine evidence in incremental commits.
