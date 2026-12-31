Beating Messenger on colour, composition and detail
Jan 1, 2027 · @Maddoc
The mohalla can beat Messenger by being cleaner first, then quieter around its best things. Tidy the lines, ground and clutter before adding anything. Then give each district one palette, open the market’s shutters, and put something worth looking at in every view.
Copying Messenger’s teal and grey would only make a second Messenger. The sunset, the violet shade and the dashed ink stay as they are. The tapri keeps its look and sets the standard for the other five districts, but most of its hip-hop references move out to them.
Purpose and characters are out of scope here.
Tidy up first: clean lines, calm ground, clear space
Our world looks messy next to Messenger, and new detail would make that worse. Messenger actually draws more lines than we do. It looks cleaner because its lines are thin and exact, and the areas between them are calm.
Messenger is on the left and ours is on the right:

What makes ours look messy
Cause What you see Fix
Thick, wobbling outlines On a 900-pixel-high screen, our lines are about 1.2 pixels wide and Messenger’s about 0.7. Ours also wander off the edges they should follow. Make lines about 40% thinner and remove the wobble in ink.ts
Ragged gaps in the lines Short scraps of line look like smudges Keep the dashed style, with longer strokes and fewer, cleaner gaps
Blotchy ground Grass and earth mix like camouflage Use one calm green, and bare earth only where people walk
Random wall stains Walls look dirty rather than old Remove them, and draw one deliberate patch where a wall needs it
Soft, broken shadows Leaf shadows cover walls and shutters in blobs Use harder edges and larger, simpler shadow shapes
Paper grain and dark corners A slightly dirty film over everything Remove the grain and halve the corner darkening
Things overlapping Trees, creepers, carts, posters and awnings cover each other and the signs Give each shopfront one group of objects and a clear sign
Large, bright buttons Three labelled buttons are always on screen Shrink them to small icons after the first few seconds
Rules for keeping it tidy

1.  Remove before adding. Each new object in a crowded view replaces an old one.
2.  Leave a gap around each group. About 1 m of empty wall or pavement is enough.
3.  Line things up. Signs, awnings and shop tops in a row should share a height unless there’s a reason to break it.
4.  Let nothing cross a shop sign or a face in the first view of a district.
    Colour: quiet walls, loud objects
    Messenger wins on colour because most of its frame is near-grey, so one orange door or yellow bag pulls the eye. In our market, wall, shutter, awning, sign and flowers are all coloured, so nothing stands out.
    Messenger is on the left and our market is on the right:

The cause is in home() in districts.ts. It cycles every house through 9 wall colours, 3 trims, 4 shutters and 4 awnings, whichever district it stands in.
What to change

1.  Give each district its own palette. Pass a palette to home() in place of the shared lists.
2.  Make about two walls in three neutral. Use limewash, bare cement and faded plaster. The sunset will still warm them.
3.  Allow one loud colour per building. Choose the door, the awning or the sign, never all three.
4.  Bring in real lights and darks. In greyscale, most of the market is the same mid-grey. Add pale walls in the sun and dark shop interiors.
5.  Keep orange-red for things that matter. The hat ribbon already uses it. Save it for people you can talk to and places you can enter.
    Suggested palettes
    District Walls Loud colour Keep
    Tapri As now As now Its look, with fewer references
    Market Limewash, grey cement Mustard Maroon sign boards
    Old Town Pale pink sandstone, cream Marigold orange Clay pots, rangoli
    Hill Side Bare rock, weathered wood Teal water Greens
    Park Sandstone, cream Gulmohar red Greens
    Sea Side Cream and pale mint art deco Striped umbrellas Golden path on the water
    Composition: something near, something to look at, something far
    Messenger’s streets climb, bend and pass under stairs, so most views come ready framed. Our market is flat, and its 12 main shops stand in two straight rows, each with its front exactly 4 m from the centre line.
    Old Town is the exception. Its raised terrace, clock tower and rooftop water tank are the model for the rest.
    Messenger is on the left. Our Sea Side (top) and market (bottom) are on the right:

What to change

1.  Break the market’s straight rows. Set some shops back by 0.5 to 1.2 m and vary their widths. The gaps become places for steps, carts and plants.
2.  Raise one side of the market. Put three shops on a 0.6 to 1 m plinth with steps. house() already accepts a height, and Old Town’s terrace shows that steps work with the current collision.
3.  Put something overhead. Build a narrow wood and iron walkway across the market road, about 1.2 m wide and 3.6 m up, level with the existing balconies. People can climb it by an outside staircase. Hang washing and bulbs from it so it looks like something the neighbours built, not a flyover. It will frame the road the way Messenger’s green bridge does.
4.  Add a landmark to the market. Its tallest house is 7.2 m. A 12 m painted cinema tower would give people something to run towards.
5.  Place landmarks near district borders. The planet’s curve hides even a 12 m tower beyond about 30 m, and district centres are about 38 m apart. A landmark in the middle of a district can’t be seen from the middle of the next.
6.  Design the first view of each district. Sea Side opens on empty sky with dark poles across the frame. Turn it along the curve of the bay, so the art deco flats, sea wall and umbrellas lead the eye.
7.  Dissolve anything touching the camera. Thin poles can cover the view because the camera only avoids wide objects. Messenger fades near objects out with a dot pattern, and a small shader change would do the same here.
    Detail: small groups with calm space between them
    Our biggest gap is the closed shutter. All 14 shopfronts in the market have one, because house() in parts.ts gives every shop the same blank sheet. Fixing that one function improves every shop street at once.
    Messenger is on the left. Our market (top) and the backs of our houses from the sea (bottom) are on the right:

Open the shops
Aim for 7 open, 3 half-open and 4 closed. Each open shop needs a dark interior about 1 m deep, a counter, one lit bulb and one thing you recognise from across the road.
Shop State What you see
कैसेट घर Open Walls of cassettes, a tape deck, a listening stool
स्वादानुसार मसाले Open Spice cones, brass scales, hanging packets
स्टार गैरेज Open Hanging tyres, an upside-down cycle, tools drawn on the wall
रसोड़े में कौन था Open Stacked steel pots and one missing cooker
मोये मोये RADIO Open Old radios, with one glowing dial
प्रशांत CROISSANT Open Glass counter, trays, warm light
₹10 वाला बिस्कुट Open Glass jars, strips of sachets
LOOKING LIKE A WOW Half-open Mannequin legs below the shutter
SIDE SMILE STUDIO Half-open Backdrop and a tripod
अपना टाइम आएगा Half-open Clocks, all showing different times
The other four Closed Hand-painted lettering, a padlock, rust at the bottom edge
Make walls look lived in

1.  Build one set of small wall parts. Include an AC unit with a drip stain, electricity meters, loose conduit, a vent, a brick patch, a name plate, a switchboard and a letterbox. Place them as one neat group per wall, never scattered.
2.  Let the shader draw cracks and patches. Plaster stains only change colour today, so they get no ink line. Messenger writes its rock lines into the surface ID, and the outline pass inks them with no extra geometry. We can do the same, with one patch per wall at most.
3.  Finish the backs. From the sea you see plain walls with one window per floor. Add drainpipes, washing, kitchen vents and rear stairs.
4.  Add small stories on the ground. Try slippers by a door, a chalk cricket stump, a bucket under a tap or spilled marigolds. One per view is enough.
    Know where to stop
    Keep the detail between the ground and about 2.5 m, and leave upper walls calm. At least half of every wall should stay empty. Limit each view to one joke sign, so that people notice it.
    Hip-hop: two to four references in every district
    Seven references crowd the tapri district today, while Hill Side and the Park have none. Five of the seven move out, and four new ones fill the gaps.
    District Reference For Change
    Tapri LUNCH BREAK shutter Seedhe Maut Stays
    Tapri SPE$IAL on the menu board	KR$NA Stays
    Market व्यंजन school chart, beside the exam-book shop KR$NA Moves from the tapri
    Market Cypher circle in the gully Hip-hop culture Stays
    Market Two radios facing each other Biggie and 2Pac Stays
    Market अपना टाइम आएगा watch shop Gully Boy Stays
    Old Town Rose growing through the paving, near the flower seller 2Pac Moves from the tapri
    Old Town One pot on its own shelf, labelled नायाब Seedhe Maut, Nayaab New
    Old Town Bus to 1973 The birth of hip-hop Stays
    Old Town Clock stopped at 3:20 (15:20) 1520, the building where hip-hop began Stays
    Hill Side रफ़्तार speed sign, just before the humped bridge Raftaar Moves from the tapri
    Hill Side 8 MILE milestone, where the road arrives from Old Town Eminem Moves from the tapri
    Park Caterpillar, cocoon and butterfly on one banyan branch Kendrick, To Pimp a Butterfly New
    Park Teddy in a graduation cap, left on a swing Kanye, Graduation New
    Sea Side JUICY kiosk with its crown, in the snack lane Biggie Moves from the tapri
    Sea Side One sagging heart balloon at the balloon stall Kanye, 808s & Heartbreak New
    Sea Side Open mic stage Hip-hop culture Stays
    Rules for references
5.  It must belong there anyway. A speed sign before a humped bridge makes sense to everyone, and fans get the second meaning.
6.  One per view. Finding the next one should feel like a small win.
7.  Prefer objects to signs. This also keeps the walls quiet.
8.  Never explain it. Use no artist names, faces, logos, lyrics or real tracks. Draw the teddy as our own design.
    What moves with them
    • Badshah, who runs JUICY, goes to Sea Side with the kiosk.
    • Gulabo’s line about the rose behind the tapri changes to point at the paving nearby.
    • The gaps left at the tapri get ordinary things, such as an electricity meter where the chart hung and a stack of crates where the kiosk stood.
    Order of work
    Start with the tidy-up, because most of it improves every district at once. Then finish the market and judge it before moving on. It is the weakest area and needs all three kinds of fix.
    [x] Tidy up lines, ground, stains, shadows and grain across the whole world
    [x] Clear overlapping objects and shrink the buttons
    [x] Market palette: neutral walls, one loud colour per building
    [x] Open, half-open and painted shopfronts
    [x] Wall parts, inked cracks and finished backs
    [x] Uneven shop rows, raised side and steps
    [x] Market landmark and walkway
    [x] Dissolve for objects touching the camera
    [x] Move the five tapri references and add the four new ones
    [x] Compare the market with Messenger again, then adjust
    [x] Palettes and first views for Old Town, Sea Side, Park and Hill Side
    How we know it worked
    Take the same views again and compare these numbers. The targets are my judgement and have not been tested in the scene.
    Check Messenger Ours now Target
    Small scraps of colour in one view 767 1,286 800 or fewer
    Share of the frame in large, calm areas 67% 55% 65% or more
    Near-grey share of the frame 47% 11% 30% or more
    Colour families in one view 1.8 5.4 3 or fewer
    Brightness of the lightest areas (0 to 1) 0.82 0.72 0.80 or more
    Market shops with a blank shutter Not applicable 14 of 14 0
    Hip-hop references around the tapri Not applicable 7 2
    Districts with no hip-hop reference Not applicable 2 of 6 0
    Frame rate on this Mac 60 fps 60 fps 60 fps
    The tidiness and colour figures are averages from 10 screenshots of each game, with most of the interface cropped out. The views were picked by hand, so treat them as a guide.
    Then do one test by eye: turn a screenshot grey and shrink it to a thumbnail. If you can still tell where to look, the view works.

    Results, Jan 1, 2027
    Measured with a new script on 12 views, so compare "before" with "after" here, not with the table above.
    Check Before After Target
    Small scraps of colour in one view 1,370 1,141 800 or fewer (missed)
    Large, calm areas 63% 66% 65% or more (met)
    Near-grey share 25% 33% 30% or more (met)
    Colour families in one view 4.6 3.7 3 or fewer (missed)
    Brightness of the lightest areas 0.78 0.81 0.80 or more (met)
    Blank market shutters 14 0 0 (met)
    Hip-hop references around the tapri 7 2 2 (met)
    Districts with no reference 2 0 0 (met)
    Frame rate on this Mac 60 fps 60 fps 60 fps (met)
    The tapri itself is the busiest view (1,628 scraps). It was left alone on purpose.
    Cracks are drawn as thin shapes on the wall, not through the shader as first planned.

    Since this plan, Jan 1, 2027
    This plan covers the look of the world and is finished. Some of what it says about signs has changed:
    • These shops have new names. LOOKING LIKE A WOW is कल पक्का TAILORS, ₹10 वाला बिस्कुट is छुट्टे की टॉफ़ी STORE, प्रशांत CROISSANT is कल की ताज़ी BAKERY, SIDE SMILE STUDIO is हँसना मना है STUDIO, स्टार गैरेज is चलेगी, भाई GARAGE, रसोड़े में कौन था is तीन सीटी बर्तन भंडार, and मोये मोये RADIO is दो थप्पड़ RADIO REPAIR.
    • Ten more hip-hop signs were added, so the reference counts above are out of date. The rule against artist names is looser: a sign may use a name or title if it also works as an ordinary sign.
    • The current rules for signs, posters and dialogue are in docs/writing-the-mohalla.md.
