# Reading the plots

`plot.py` draws what `design.mjs` or `verify.mjs` measured last. Seen from above, north (-Z) at the top, +X to the right, the road at its true width.

| You see | It means |
| --- | --- |
| Road, dark blue to yellow-green | height, dark is low. Higher road is drawn on top. |
| Bright blue road | under water |
| White, see-through | air: the glide and any gaps |
| Olive edge | rough ground you can cut across |
| Pink, violet | branch on every lap, branch on some laps |
| Orange, yellow lens | island on every lap, on some laps |
| Thin white line | the model driver's line on lap 1 |
| Green triangle, pink diamond | boost pad, ramp |
| Red cross, pale cross | cone on every lap, on some laps |
| Dark red bar | how far a mover travels |
| Orange line across | row of item boxes |
| Thick red line | start and finish |
| Small grey numbers | lap metres |

Below it: height in blue (left scale), branch heights in pink, the model driver's speed in orange (right scale).

## What to look for

1. **The outline.** Cover the labels. Is it one of ours, or could it be any circuit?
2. **The white line.** Does it swing from edge to edge? If it stays in the middle for long, nothing is being asked there.
3. **The orange speed line.** A few honest dips are good. A flat line all round means no corner bites. Dips one after another without a rest are tiring.
4. **The blue height line.** You want a shape with a peak and a dive, not a plain.
5. **Empty road.** The report names the longest wait for something to do. Three seconds is the aim. So far Tokyo and Rooftop manage about seven, and Metro ten.
6. **Branches.** Do they look different from each other, and from the last map's?
7. **After every drop**, about 45 m of straight road.
8. **Where the road crosses itself**, the two heights in the lower plot, 9 m apart.

For one part at a time, use `--from` and `--to`. It draws a marker every 10 or 20 m, which makes it easy to talk about.
