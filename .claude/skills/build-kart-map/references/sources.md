# Sources

**Please read this first.** The session that built the kit could not open web pages, because its network rules blocked them. Everything below was read as search extracts, on 29 December 2026. Treat the notes as pointers, open the original before you quote it, and correct us where we got it wrong.

## Building roads and road kits

- [Procedural Race Tracks for Mobile Games](https://vimeo.com/325761499), Stoyan Dimitrov, Houdini HIVE at GDC 2019. A track tool that places markings, apexes and walls from the curvature. The kit works on the same idea.
- [Creating a Race Track Generator in Houdini and Unreal](https://80.lv/articles/creating-a-race-track-generator-in-houdini-unreal-engine-5), 80 Level. Road, banking and two kinds of barrier from one curve.
- [Where We're Going, We Need Roads: The Tech Art of Rocket Racing](https://forums.unrealengine.com/t/talks-and-demos-where-we-re-going-we-need-roads-the-tech-art-of-rocket-racing-unreal-fest-gold-coast-2024/2110311), Unreal Fest 2024. Only the announcement was found.
- [FIA requirements for circuit drawings](https://www.fia.com/sites/default/files/regulation/file/List%20of%20Requirements%20for%20the%20Circuit%20Drawing%20-%20published%20on%2018.12.2012_0.pdf). Raised kerbs belong at the apex, sunken ones at the exit. We kept the places and dropped the realism.
- [three.js BatchedMesh](https://threejs.org/docs/pages/BatchedMesh.html). Fewer draw calls through batching. We merge static pieces instead.

## Reading the road at speed

- [A Rational Approach to Racing Game Track Design](https://gamedeveloper.com/design/a-rational-approach-to-racing-game-track-design) and [The Fundamentals of Arcade-Style Racing Track Design](https://www.gamedeveloper.com/design/feature-the-fundamentals-of-arcade-style-racing-track-design), Luke McMillan. Wider corners forgive. Race line, clipping points, width, camber and height as the five things to measure.
- [Racing Level Design: The Rally Case](https://www.gamedeveloper.com/design/racing-level-design-the-rally-case). Landmarks linked by roads. Plants and rocks near the edge can ruin the view of the corner.
- [Ask the Developer: Mario Kart World](https://www.nintendo.com/us/whatsnew/ask-the-developer-vol-18-mario-kart-world-part-2/), Nintendo. Landmarks pull the eye to where you are going, so that arrows are not needed everywhere. At crossroads the ground itself, such as a banked part, shows the way.

## Speed

- [Vrrroom, whoosh](https://www.shawnhargreaves.com/blog/vrrroom-whoosh.html), Shawn Hargreaves. Near things rush, far things crawl, and low overhead clutter helps.
- [How Formula Fusion nailed the feeling of fast](https://www.unrealengine.com/developer-interviews/how-formula-fusion-nailed-the-feeling-of-fast), Unreal Engine. Lamp posts and fences near the track, less detail where it blurs past.

## Story and staging

- [What Happened Here? Environmental Storytelling](http://www.worch.com/files/gdc/What_Happened_Here_Web_Notes_Small.pdf), Matthias Worch and Harvey Smith, GDC 2010. Players join up the traces, mostly through cause and effect.
- [Everything I Learned About Level Design I Learned from Disneyland](https://www.gamedeveloper.com/design/video-everything-i-learned-about-level-design-i-learned-from-disneyland), Scott Rogers, GDC 2009. Tall landmarks that draw people on, and emotional peaks spread over the whole visit.
- [Mount Wario](https://www.mariowiki.com/Mount_Wario), Super Mario Wiki. One journey in three sections instead of three equal laps.
- [Micro Machines](https://en.wikipedia.org/wiki/Micro_Machines_(video_game_series)). Household things as the world and as the edge of the road.

The four moments of a beat, the distance bands and most numbers in `dressing.md` are our own working values. They come from building and looking, not from these sources. More on Mario Kart itself is in `docs/mario-kart-study.md` and in the skill `design-kart-track`.
