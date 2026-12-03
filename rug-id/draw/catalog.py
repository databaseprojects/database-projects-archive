"""Which drawing goes on which rug, and why a slot is empty.

Captions name the object the line was traced from. A type with no such object
gets a labelled empty slot instead of a borrowed motif.
"""


def va(oid, title):
    return {"title": title, "href": f"https://collections.vam.ac.uk/item/{oid}/"}


def src_wiki_navajo():
    return {"title": "Wikipedia, “Navajo weaving”", "href": "https://en.wikipedia.org/wiki/Navajo_weaving"}


def src_wiki_hook():
    return {"title": "Wikipedia, “Rug hooking”", "href": "https://en.wikipedia.org/wiki/Rug_hooking"}


def src_hereke():
    return {"title": "Wikipedia, “Hereke carpet”", "href": "https://en.wikipedia.org/wiki/Hereke_carpet"}


def src_peabody():
    return {
        "title": "Peabody Museum 981-20-10/58637",
        "href": "https://collections.peabody.harvard.edu/objects/details/66454",
    }


def P(symbol, title, desc, caption, source):
    return {
        "symbol": symbol,
        "title": title,
        "desc": desc,
        "caption": caption,
        "source": source,
    }


def G(label, why, source=None):
    item = {"label": label, "why": why}
    if source:
        item["source"] = source
    return item


def catalog():
    """Motif plates and structure plates for every rug that is not the Baluch plate."""
    return {
        "yomut": {
            "motifs": [
                P("yomut-niche", "Yomut mihrab", "A rectangular field closed by a stepped arch, with a small rosette at the crown.", "Mihrab on the Yomud prayer carpet. The museum says the weaving began at the bottom of the mihrab, on a camel ground.", va("O65869", "V&A T.312-1920")),
                P("yomut-spandrel", "Yomut floral spandrels", "Two stems curl into the corners above a niche line.", "Floral spandrels above the camel mihrab.", va("O65869", "V&A T.312-1920")),
                P("yomut-boteh", "Yomut border boteh", "A boteh with a small diamond and two bars inside.", "Main border, red ground, geometrically filled botehs.", va("O65869", "V&A T.312-1920")),
                P("yomut-chequer", "Yomut chequer border", "Alternating squares, the filled squares barred.", "Inner and outer borders, a multi-coloured chequer.", va("O65869", "V&A T.312-1920")),
            ],
            "gaps": [
                G("Dyrnak gul", "The traced carpet is a prayer rug. It does not carry the dyrnak gul the guide names for Yomut main carpets, and no second Yomut carpet with that gul was opened."),
                G("Kepse gul", "The same prayer carpet does not show a kepse gul."),
            ],
            "structure": [
                P("knot-symmetric", "Yomut symmetrical knot", "The working yarn, stippled, wraps both warps. The cut ends rise between them. Steps 1, 2 and 3.", "Symmetrical knot tied around two threads. Two weft shoots follow each row.", va("O65869", "V&A T.312-1920")),
            ],
            "structureGaps": [
                G("Side finish", "The museum record says the side finish is missing, so it is not drawn."),
            ],
        },
        "ersari": {
            "motifs": [
                P("ersari-palmette", "Ersari palmette", "A diamond flower with a rosette centre and a leaf at each side.", "One of the two repeating field bands: three large red palmettes separated by a rosette.", va("O67192", "V&A IS.962-1883")),
                P("ersari-rosette", "Ersari rosette band", "A central rosette, two pairs of leaves, and a rosette at each side.", "The other field band: a central rosette with two pairs of leaves, flanked by two further rosettes.", va("O67192", "V&A IS.962-1883")),
                P("ersari-border", "Ersari border rosette and X", "A rosette, an X, and another rosette.", "Main border: large rosettes separated by a pair of red X motifs.", va("O67192", "V&A IS.962-1883")),
                P("ersari-lozenge", "Ersari lozenge guard", "A lozenge with a small rosette inside, twice.", "Narrow yellow-ground border of red lozenges, each with a small white floret.", va("O67192", "V&A IS.962-1883")),
            ],
            "gaps": [
                G("Octagonal gul", "This Ersari carpet is the palmette design, not a column of octagonal guls. No second Ersari with those guls was opened, so the gul is not drawn."),
            ],
            "structure": [],
            "structureGaps": [
                G("Knot", "The museum description of IS.962-1883 that was read does not state the knot direction, so a knot plate is not pinned to this carpet."),
            ],
        },
        "tekke": {
            "motifs": [
                P("tekke-gul", "Tekke gul", "A quartered octagon with a bar on each cardinal side and a horn in each quarter.", "Primary gul. The field has ten bands of four inner and outer quartered guls, the quartering carried as a grid.", va("O166554", "V&A T.69-1923")),
                P("tekke-minor", "Tekke minor gul", "A diamond outline with an eight-point star in the centre.", "Secondary gul with a star-shaped centre, set between the primary guls.", va("O166554", "V&A T.69-1923")),
                P("tekke-octagon", "Tekke border octagon", "Two octagons, each holding a hooked cross.", "Main border: hooked crosses inside octagons that flare outward.", va("O166554", "V&A T.69-1923")),
                P("tekke-horn", "Tekke reciprocal horns", "Pairs of horns set head to tail, with a small floret between.", "Inner and outer borders of reciprocal horns, with tiny florets.", va("O166554", "V&A T.69-1923")),
                P("tekke-elem", "Tekke end-panel lozenge", "Three serrated lozenges in a row, each with a small diamond.", "End panels: double vertically linked lozenges with serrated sides.", va("O166554", "V&A T.69-1923")),
            ],
            "gaps": [],
            "structure": [
                P("knot-open-right", "Tekke knot open to the right", "The stippled yarn wraps the left warp and the open side faces right.", "Asymmetrical knot open to the right, around two threads. One weft shoot after each row. Two symmetrical knots sit at the extreme right edge.", va("O166554", "V&A T.69-1923")),
                P("edge-overcast", "Tekke overcast side", "A cord with the working yarn, stippled, crossing it. The steps run down the side.", "One cord oversewn with dark blue wool.", va("O166554", "V&A T.69-1923")),
                P("edge-flatweave", "Tekke plain-weave end", "Wefts pass over and under the warps, and the warps continue as cut fringe.", "Ends of plain weave. The lower fringe is looped warp; the upper warp is knotted over a thick weft cable.", va("O166554", "V&A T.69-1923")),
            ],
            "structureGaps": [],
        },
        "chodor": {
            "motifs": [],
            "gaps": [
                G("Ertmen gul", "No Chodor or Chaudor carpet record opened for this pass described an ertmen gul that could be traced. The gul is not invented."),
                G("Lattice", "The staggered lattice the guide names is not drawn without that object."),
            ],
            "structure": [],
            "structureGaps": [
                G("Knot open to the right", "The guide says Chodor knots are open to the right. No Chodor carpet record was opened to draw that knot from an object."),
            ],
        },
        "ensi": {
            "motifs": [
                P("ensi-quarters", "Ensi quartered field", "Four panels divided by a vertical band and a horizontal band.", "Quartered ensi. A central vertical band lies over a horizontal division. The lower quarters are the smaller pair.", va("O85117", "V&A 1050-1883")),
                P("ensi-polygon", "Ensi stepped polygon", "A stepped polygon holding a smaller rectangle and a trident, beside a half hexagon.", "Upper quarters: offset stepped polygons in diagonal rows, each with a trident. Half hexagons sit along the vertical division, divided into triangles.", va("O85117", "V&A 1050-1883")),
                P("ensi-chevron", "Ensi chevron band", "A row of chevrons.", "The lower skirt of this hanging is a chevron band. The drawing follows that end panel.", va("O85117", "V&A 1050-1883")),
                P("ensi-meander", "Ensi angular meander", "A right-angled meander.", "Central vertical band: a dark red angular meander, repeated in the main border along the top and the sides.", va("O85117", "V&A 1050-1883")),
            ],
            "gaps": [
                G("Tribe", "The museum does not name a tribe for this ensi. It is drawn on the ensi plate because an ensi is a format, which is what this entry is."),
            ],
            "structure": [
                P("knot-symmetric", "Ensi symmetrical knot", "The stippled yarn wraps both warps.", "Symmetrical knot tied around two threads. Two weft shoots after each row.", va("O85117", "V&A 1050-1883")),
            ],
            "structureGaps": [],
        },
        "turkomen": {
            "motifs": [],
            "gaps": [
                G("Gul", "This entry is for Turkmen work whose tribe is not named. A gul from a named tribe would be the wrong plate. No carpet catalogued only as unnamed Turkmen work was traced."),
                G("Stepped diamond", "The guide mentions a stepped diamond on one unnamed piece. No object for that piece was opened."),
            ],
            "structure": [],
            "structureGaps": [
                G("Knot", "The guide says asymmetric knots and does not give an object, so the open side is not drawn."),
            ],
        },
        "afghan-turkmen": {
            "motifs": [],
            "gaps": [
                G("Octagonal gul", "No Khal Mohammadi carpet with a described gul was opened."),
                G("Beshir repeat", "No Afghan Beshir carpet with a described all-over repeat was opened. An Ersari palmette carpet is drawn on the Ersari plate and is not repeated here."),
            ],
            "structure": [],
            "structureGaps": [
                G("Knot", "The guide names an asymmetric knot for Khal Mohammadi and does not cite an object whose knot was read."),
            ],
        },
        "heriz": {
            "motifs": [
                P("heriz-medallion", "Heriz medallion", "An eight-point star inside a lobed lozenge, with a small pendant below.", "Central medallion: an eight-point star in a purple band, inside a wide cusped lozenge, with a pendant at the bottom.", va("O67190", "V&A 389-1880")),
                P("heriz-blossom", "Heriz field blossom", "A stem with a rosette at the head and two smaller blossoms.", "Field blossoms on thick stems over the dark blue ground.", va("O67190", "V&A 389-1880")),
                P("heriz-meander", "Heriz border meander", "A thick scrolling stem, a rosette, and a serrated leaf.", "Main border: a double meander of thick stems, blossoms alternating with serrated leaves.", va("O67190", "V&A 389-1880")),
            ],
            "gaps": [
                G("Corner spandrel", "The record says the field repeats a quarter of the medallion at a larger scale. That quarter is the same medallion, so it is not drawn a second time."),
            ],
            "structure": [],
            "structureGaps": [
                G("Knot", "The description of 389-1880 that was read does not state the knot. The guide’s symmetric knot is not drawn as if this carpet had been counted."),
            ],
        },
        "bakshaish": {
            "motifs": [],
            "gaps": [
                G("Medallion", "No Bakshaish carpet was returned by the museum search, so the boteh, tree, and free-form medallion are not drawn."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "serapi": {
            "motifs": [],
            "gaps": [
                G("Medallion", "Serapi is a trade name. No museum object catalogued as Serapi was found, so the open angular medallion is not drawn."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "karaja": {
            "motifs": [],
            "gaps": [
                G("Hooked octagon", "No Karaja carpet record was found, so the row of hooked octagons is not drawn."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "serab": {
            "motifs": [],
            "gaps": [
                G("Medallion chain", "V&A 363-1897 is catalogued Sarab or Hamadan, and 395-1880 as Hamadan or Sarab. The place is not one type, so the medallion is not drawn on this plate."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "ardabil": {
            "motifs": [],
            "gaps": [
                G("Hooked medallion", "This entry is 20th-century village work. The Safavid Ardabil carpet is a different object and is not used. No village Ardabil carpet was found to trace."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "nw-persian": {
            "motifs": [],
            "gaps": [
                G("Field motif", "The entry is a label for an uncertain village. No object catalogued that way was traced, so a Kurdish or Heriz drawing is not borrowed."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "senneh": {
            "motifs": [
                P("senneh-boteh", "Senneh boteh rows", "Botehs in offset rows. One points the other way.", "Field of a Senneh kilim: eighteen bands of botehs which alternate direction in each row, outlined with small flowers.", va("O68170", "V&A 294-1878")),
                P("senneh-diagonal", "Senneh diagonal border", "Diagonal bands that reverse into a V.", "Main border of red and white diagonal bands. In the upper and lower borders the diagonals reverse at the centre into a V.", va("O68170", "V&A 294-1878")),
            ],
            "gaps": [
                G("Knotted Herati", "294-1878 is a slit-tapestry kilim, not a knotted Senneh pile rug. The Herati field and the diamond medallion of the pile rugs are not on it, and no knotted Senneh design description was opened."),
            ],
            "structure": [
                P("step-slit", "Senneh slit tapestry", "Wefts turn back at a vertical gap. The gap is the slit.", "Hand-woven woollen slit tapestry. The side finish is a returned weft.", va("O68170", "V&A 294-1878")),
            ],
            "structureGaps": [
                G("Symmetric knot", "This object is flatweave, so the symmetric knot the guide gives for pile Senneh is not drawn from it."),
            ],
        },
        "bidjar": {
            "motifs": [
                P("bidjar-lattice", "Bijar diamond lattice", "Diamonds in a lattice, each with a rosette, and a band of serrated leaves.", "Fragment with a green diamond lattice. Each diamond encloses a rosette. Serrated leaves and flowers lie in horizontal bands.", va("O140628", "V&A 991-1886")),
                P("bidjar-lozenge", "Bijar linked lozenges", "Two lozenges linked by a bar, each with a small sprig.", "Top and bottom of the field: linked lozenge compartments containing floral sprigs.", va("O67197", "V&A 147-1884")),
                P("bidjar-leaf", "Bijar serrated leaf", "A repeating serrated leaf.", "Horizontal bands of long serrated leaves between the lattice diamonds.", va("O140628", "V&A 991-1886")),
            ],
            "gaps": [
                G("Mina Khani", "None of the three Bijar records opened names a Mina Khani repeat, so it is not drawn."),
            ],
            "structure": [],
            "structureGaps": [
                G("Knot", "The Bijar descriptions that were read do not state the knot."),
            ],
        },
        "hamadan": {
            "motifs": [],
            "gaps": [
                G("Herati", "V&A 758(IS) is only “possibly Hamadan or Malayer.” 363-1897 is Sarab or Hamadan, and 395-1880 is Hamadan or Sarab. None is a single place, so the medallion is not drawn here."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "kurdish": {
            "motifs": [
                P("kurdish-medallion", "Kurdish medallion", "A wide medallion with an angular niche at each end and a hooked sprig above each niche. A bar crosses the middle.", "The medallion stretches across the field. Each end is an angular niche flanked by two smaller ones, outlined so that the last colours sprout into double hooks.", va("O117632", "V&A T.66-1996")),
            ],
            "gaps": [
                G("Boteh", "T.66-1996 does not describe a boteh. No second Kurdish carpet was opened."),
                G("All-over repeat", "The same carpet is a medallion field, not an all-over repeat."),
            ],
            "structure": [],
            "structureGaps": [
                G("Knot", "The description of T.66-1996 that was read does not state the knot."),
            ],
        },
        "sultanabad": {
            "motifs": [],
            "gaps": [
                G("Palmette lattice", "No Sultanabad workshop carpet with a design that could be traced was opened. The Iranica Ziegler cartoons are not a single traced sheet here."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "ziegler": {
            "motifs": [],
            "gaps": [
                G("Floral spray", "No Ziegler carpet or cartoon was opened far enough to trace a flower. The open floral drawing is not invented."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "mahal": {
            "motifs": [],
            "gaps": [
                G("Medallion", "No Mahallat carpet record was found."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "farahan": {
            "motifs": [
                P("farahan-niche", "Farahan scalloped niche", "A niche with a scalloped arch.", "Millefleur prayer carpet. The niche is scalloped.", va("O85147", "V&A T.99-1973")),
                P("farahan-vase", "Farahan vase", "A vase with flowers rising from the mouth.", "A vase decorated with floral arabesques, and bands of flowers and flower-sprays on a dark blue ground.", va("O85147", "V&A T.99-1973")),
                P("farahan-palmette", "Farahan flaming palmette", "A palmette with a pointed, flame-like head and two side stems.", "One large flaming palmette beneath an inverted crescent, inside the niche.", va("O85147", "V&A T.99-1973")),
                P("farahan-spandrel", "Farahan spandrel", "A quarter of a scalloped diamond with an arabesque and a rosette.", "White-ground scalloped half-diamond under the vase, with quarter-diamonds in the lower corners and matching upper spandrels.", va("O85147", "V&A T.99-1973")),
            ],
            "gaps": [
                G("Herati", "T.99-1973 is the millefleur prayer design, not the Herati the guide also names for Farahan. A second Farahan Herati was not traced."),
            ],
            "structure": [],
            "structureGaps": [
                G("Knot", "The description that was read does not state the knot."),
            ],
        },
        "lilihan": {
            "motifs": [],
            "gaps": [
                G("Floral spray", "No Lilihan carpet record was found."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "qashqai": {
            "motifs": [
                P("qashqai-niche", "Qashqai jagged niche", "A diamond field with a stepped, jagged edge.", "Double jagged niche. A blue jagged band separates the field from the corner medallions.", va("O76734", "V&A T.4-2003")),
                P("qashqai-boteh", "Qashqai boteh", "A boteh with a three-part crown and a diamond inside.", "Offset debased botehs fill the yellow ground. Corner medallions repeat botehs on red.", va("O76734", "V&A T.4-2003")),
                P("qashqai-bird", "Qashqai peacock", "A bird with a three-feather crest and a tail of three feathers, each with an eye.", "Several peacocks are scattered in the field among the botehs.", va("O76734", "V&A T.4-2003")),
                P("qashqai-lattice", "Qashqai criss-cross border", "A lattice of crossing bars.", "Broad white-ground border with a criss-cross in black.", va("O76734", "V&A T.4-2003")),
            ],
            "gaps": [],
            "structure": [
                P("knot-open-left", "Qashqai knot open to the left", "The stippled yarn wraps the right warp. The open side faces left.", "Asymmetrical knot open to the left, around two threads. Two weft shoots. One cord oversewn with green and red wool.", va("O76734", "V&A T.4-2003")),
            ],
            "structureGaps": [
                G("End finish", "The museum says the end finish is not original, so it is not drawn."),
            ],
        },
        "gabbeh": {
            "motifs": [
                P("gabbeh-pair", "Gabbeh horned animals", "Two horned animals facing each other.", "Upper left of the field: two horned animals facing each other.", va("O117631", "V&A T.62-1995")),
                P("gabbeh-graze", "Gabbeh grazing animal", "An animal with its head lowered and no horns.", "Lower right of the field: one animal with a lowered head and no horns.", va("O117631", "V&A T.62-1995")),
                P("gabbeh-camel", "Gabbeh camels", "Two animals with a hump.", "Lower border: two camels, both facing left.", va("O117631", "V&A T.62-1995")),
                P("gabbeh-rosette", "Gabbeh rosette", "A rosette with alternating petals.", "Right-hand border: a rosette with red and white alternating petals.", va("O117631", "V&A T.62-1995")),
                P("gabbeh-tally", "Gabbeh bar motif", "A vertical line crossed by horizontal bars.", "A dark blue motif of a vertical line with horizontal bars, in the upper border and again on the lower border.", va("O117631", "V&A T.62-1995")),
            ],
            "gaps": [],
            "structure": [
                P("knot-open-left", "Gabbeh knot open to the left", "The stippled yarn wraps the right warp.", "Asymmetrical knot open to the left. Pile about 2.5 cm. One cord oversewn alternately in red and light blue. Plain-weave ends of about 3 cm.", va("O117631", "V&A T.62-1995")),
            ],
            "structureGaps": [],
        },
        "shiraz": {
            "motifs": [],
            "gaps": [
                G("Diamond medallion", "No carpet catalogued as Shiraz tribal or village work was opened. The V&A hits for the word Shiraz were not rugs."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "afshar": {
            "motifs": [],
            "gaps": [
                G("Boteh", "No Afshar rug of Kerman was found to trace. The V&A hits for the word were not carpets."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "persian-unnamed": {
            "motifs": [],
            "gaps": [
                G("Motif", "No town or tribe is named, so a motif from a named Persian type is not drawn here."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "kazak": {
            "motifs": [
                P("kazak-lozenge", "Kazak hooked lozenge", "A hooked diamond with concentric diamonds and a cross at the centre.", "Three lozenges, each with a hooked cruciform centre of concentric diamonds, outlined and hooked on all four sides.", va("O117768", "V&A 400-1880")),
                P("kazak-niche", "Kazak niche", "A stepped niche over a diamond.", "Above and below the top lozenge, two niches in an angular cloudband, each with a line of small squares.", va("O117768", "V&A 400-1880")),
                P("kazak-memling", "Kazak Memling gul", "An octagon holding a horned diamond.", "Three rows of Memling-like guls, each containing horned diamonds.", va("O152845", "V&A 402-1880")),
                P("kazak-crab", "Kazak paired triangles", "Two pairs of triangles joined at the base.", "Main border of 400-1880: overlapping triangles joined at the base.", va("O117768", "V&A 400-1880")),
                P("kazak-sun", "Kazak or Genje sunburst", "A sunburst with a cross in the disc and a palmette above and below.", "The museum catalogues this as Kazak or Genje: a sunburst on a red ground with one palmette above and one below. It is drawn once, on this plate.", va("O67286", "V&A T.264-1927")),
            ],
            "gaps": [],
            "structure": [
                P("knot-symmetric", "Kazak symmetrical knot", "The stippled yarn wraps both warps.", "Symmetrical knot around two warp threads. 400-1880 has two cords overcast in blue. 402-1880 has three cords overcast in red.", [va("O117768", "V&A 400-1880"), va("O152845", "V&A 402-1880")]),
            ],
            "structureGaps": [
                G("Three-cord selvedge", "402-1880 has three cords. The shared overcast plate is a single cord, so the three-cord wrap is not drawn as one cord."),
            ],
        },
        "moghan": {
            "motifs": [],
            "gaps": [
                G("Memling gul", "No carpet catalogued as Moghan was opened. The Memling gul from a Kazak carpet is drawn on the Kazak plate and is not repeated here."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "seychour": {
            "motifs": [],
            "gaps": [
                G("Seychour cross", "No carpet catalogued as Seychour was opened, so the cross and the running-dog border are not drawn."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "kuba": {
            "motifs": [],
            "gaps": [
                G("Field motif", "Perepedil and Lezghi, both of this district, are drawn on their own plates. No carpet catalogued only as Kuba, with a described field, was traced for this general entry."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "perepedil": {
            "motifs": [
                P("perepedil-horn", "Perepedil curled horns", "Pairs of curled horns, two rows.", "The field is decorated with horizontal and vertical pairs of curled horns, the pattern the museum calls typical of Perepedil.", va("O120778", "V&A T.444-1980")),
                P("perepedil-octagon", "Perepedil hooked octagon", "An octagon with hooks and a diamond centre.", "Along the central row, octagons with hooked angular decoration.", va("O120778", "V&A T.444-1980")),
                P("perepedil-sprig", "Perepedil sprig", "A stem with three flower heads.", "Small sprigs, each with three flower heads, between the octagons.", va("O120778", "V&A T.444-1980")),
            ],
            "gaps": [
                G("Kufic border", "The record that was read describes the field and does not describe a kufic border, so that border is not drawn."),
            ],
            "structure": [
                P("knot-symmetric", "Perepedil symmetrical knot", "The stippled yarn wraps both warps.", "Symmetrical knot around two warps. Two cotton weft shoots after each row.", va("O120778", "V&A T.444-1980")),
            ],
            "structureGaps": [],
        },
        "shirvan": {
            "motifs": [
                P("shirvan-lozenge", "Shirvan stepped lozenge", "A stepped lozenge with a hexagon and stems that end in blossoms.", "Four linked stepped lozenges. Each holds stylised blossoms on stems from a central hexagon.", va("O120775", "V&A T.119-1977")),
                P("shirvan-s", "Shirvan S motif", "An S with a hook at each end.", "Main border: elaborate S motifs on a red ground, with florets scattered on it.", va("O120775", "V&A T.119-1977")),
                P("shirvan-cross", "Shirvan stepped cross", "A square with a bar on each side.", "Innermost border: stepped crosses.", va("O120775", "V&A T.119-1977")),
            ],
            "gaps": [],
            "structure": [
                P("knot-symmetric", "Shirvan symmetrical knot", "The stippled yarn wraps both warps.", "Symmetrical knot around two threads. Two weft shoots. One cord oversewn with white wool and cotton.", va("O120775", "V&A T.119-1977")),
            ],
            "structureGaps": [],
        },
        "karabagh": {
            "motifs": [
                P("karabagh-diamond", "Karabagh serrated diamond", "A diamond with a serrated edge and a pendant.", "Three diamond medallions with pendants, serrated edges, on a dark pink ground. The museum says probably Karabagh.", va("O153341", "V&A T.309-1920")),
                P("karabagh-boteh", "Karabagh boteh border", "Two botehs linked by a short stem.", "Main border: large botehs. In the lower border they are linked by geometric cloudbands.", va("O153341", "V&A T.309-1920")),
            ],
            "gaps": [
                G("Dragon lattice", "The V&A dragon carpet 420-1906 is catalogued as the Caucasus, with no district. It is drawn on the unnamed Caucasian plate, not here."),
            ],
            "structure": [],
            "structureGaps": [
                G("Knot", "The description of T.309-1920 that was read does not state the knot."),
            ],
        },
        "gendje": {
            "motifs": [],
            "gaps": [
                G("Sunburst", "V&A T.264-1927 is catalogued Kazak or Genje and is drawn on the Kazak plate. It is not repeated here. No carpet catalogued only as Genje was traced."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "zakatala": {
            "motifs": [],
            "gaps": [
                G("Medallion", "No Zakatala carpet record was found."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "lezghi": {
            "motifs": [
                P("lezghi-star", "Lezghi stepped star", "A stepped star with a quartered diamond and hooks at the centre.", "Two vertical rows of large stepped stars. Each has a quartered diamond in a double hooked frame at the centre, and two further stepped outlines.", va("O117935", "V&A T.3-1924")),
                P("lezghi-cross", "Lezghi cross of squares", "A cross of squares, each with a rosette, on a chequered bar.", "Central row: large crosses of eight squares, each with a small rosette, on yellow chequered bands.", va("O117935", "V&A T.3-1924")),
            ],
            "gaps": [],
            "structure": [
                P("knot-symmetric", "Lezghi symmetrical knot", "The stippled yarn wraps both warps.", "Symmetrical knot around two threads. Two cords overcast with red wool.", va("O117935", "V&A T.3-1924")),
                P("step-soumak", "Lezghi soumak end", "The working weft goes forward over four warps and back under two.", "The end is three rows of plain soumak, over four threads and back under two, then weft twining and a knotted fringe.", va("O117935", "V&A T.3-1924")),
            ],
            "structureGaps": [],
        },
        "caucasian-unnamed": {
            "motifs": [
                P("cauc-leaf", "Caucasian dragon-carpet lattice", "Zigzag leaf bands with a rosette on the stem.", "The lattice is horizontal zigzags of elongated leaves. Each leaf has a stem bearing rosettes. The museum names the place as the Caucasus and does not name a district.", va("O100820", "V&A 420-1906")),
                P("cauc-dragon", "Caucasian dragon", "A long spotted body, four legs, a head, and a floral tail.", "In the long panels, spotted dragons with floral tails, and pairs of animals in the panels below.", va("O100820", "V&A 420-1906")),
            ],
            "gaps": [
                G("Village boteh", "This carpet is the 17th-century dragon type. A later village boteh is not on it."),
            ],
            "structure": [
                P("knot-symmetric", "Dragon-carpet symmetrical knot", "The stippled yarn wraps both warps.", "Symmetrical knot around two warp threads. Two weft shoots. The side and end finishes are not original, so they are not drawn.", va("O100820", "V&A 420-1906")),
            ],
            "structureGaps": [],
        },
        "oushak": {
            "motifs": [
                P("oushak-medallion", "Medallion Ushak", "A lobed medallion with an arabesque cross inside.", "Central medallion of floral and vegetal motifs. The museum calls the whole field an ogival pattern of medallions and rosettes in offset rows.", va("O85243", "V&A T.71-1914")),
                P("oushak-rosette", "Medallion Ushak half rosette", "A rosette cut by the repeat, so half of it shows.", "Four large rosettes in half-view surround the central medallion.", va("O85243", "V&A T.71-1914")),
                P("oushak-star", "Star Ushak pendant medallion", "A large diamond with bracket pendants on four sides and a cross at the centre.", "The carpet the museum calls a Star Ushak. The field medallion is a pendant diamond with tracery between the main motifs.", va("O98835", "V&A T.274-1910")),
            ],
            "gaps": [],
            "structure": [],
            "structureGaps": [
                G("Knot", "The Ushak descriptions that were read give knot counts and do not say which knot was used."),
            ],
        },
        "konya": {
            "motifs": [
                P("konya-star", "Konya stars", "Eight-point stars in offset rows, with a dot in the spaces.", "Field of stars on a yellow ground.", va("O368538", "V&A T.442-1980")),
                P("konya-border", "Konya star border", "A row of the same eight-point stars above a dotted line.", "The border repeats the field star. A dotted guard sits inside it.", va("O368538", "V&A T.442-1980")),
            ],
            "gaps": [
                G("Stepped diamond", "T.442-1980 is the star field. It does not show the stepped diamond the guide also names, and no second Konya carpet was opened."),
            ],
            "structure": [],
            "structureGaps": [
                G("Knot", "The museum note does not state the knot."),
            ],
        },
        "turkish-prayer": {
            "motifs": [],
            "gaps": [
                G("Mihrab", "No prayer rug catalogued as Ladik, Kayseri, Bergama, Mudjur or Kula was opened. The Yomut mihrab is a different type and is not repeated here."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "tulu": {
            "motifs": [],
            "gaps": [
                G("Field", "No tulu rug record was found."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "hereke": {
            "motifs": [
                P("hereke-arabesque", "Hereke arabesque", "Repeating S-curves with a small flower in the spaces.", "Field covered with a grid of thin arabesques and tiny flower heads. The museum says Hereke or Kum Kapı.", va("O122293", "V&A T.22-1970")),
                P("hereke-palmette", "Hereke palmette meander", "A scrolling stem with two palmettes and a rosette.", "Main border: a floral meander with arabesques and large palmettes.", va("O122293", "V&A T.22-1970")),
            ],
            "gaps": [],
            "structure": [
                P("knot-symmetric", "Hereke symmetrical knot", "The stippled yarn wraps both warps. The cut ends rise between them.", "Symmetrical knot, the Turkish or Gördes knot, as this entry’s source describes it for Hereke.", src_hereke()),
                P("structure-depressed", "Hereke depressed warps", "Alternate warp ends sit lower. The stippled weft is the one pulled tight. Step 1 is that pull.", "Silk warps, depressed. Two weft shoots after each row.", va("O122293", "V&A T.22-1970")),
            ],
            "structureGaps": [],
        },
        "herki": {
            "motifs": [],
            "gaps": [
                G("Geometric band", "No Herki rug record was found."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "turkish-village": {
            "motifs": [],
            "gaps": [
                G("Motif", "No village is named, so a motif from a named Turkish type is not drawn here."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "mamluk": {
            "motifs": [
                P("mamluk-medallion", "Mamluk medallion", "A many-sided blue medallion, an oval inside it, and an eight-point star.", "A multi-sided blue medallion with a ring of papyrus. Inside, a red oval and a green octagon hold an angular eight-point interlaced star.", va("O100822", "V&A T.26-1943")),
                P("mamluk-papyrus", "Mamluk papyrus", "A fan of three leaves on a stem, with two smaller leaves below.", "The papyrus design in the medallion ring and again in the border.", va("O100822", "V&A T.26-1943")),
                P("mamluk-cartouche", "Mamluk border cartouche", "A cartouche between two circles, with a hexagon in the cartouche.", "Border of red circles alternating with green cartouches. At the sides the central cartouche becomes a circle. A blue hexagon sits in the cartouche.", va("O100822", "V&A T.26-1943")),
            ],
            "gaps": [],
            "structure": [
                P("knot-open-left", "Mamluk knot open to the left", "The stippled yarn wraps the right warp.", "On the Cairo fragment 150-1908 the knot is asymmetrical, open to the left, around two threads, with three weft shoots after each row.", va("O108875", "V&A 150-1908")),
            ],
            "structureGaps": [],
        },
        "chinese-deco": {
            "motifs": [],
            "gaps": [
                G("Floral spray", "No Nichols or Chinese Art Deco carpet was found. The museum search for Nichols did not return a rug."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "peking": {
            "motifs": [],
            "gaps": [
                G("Central medallion", "No Peking carpet record was found."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "khotan": {
            "motifs": [
                P("khotan-cluster", "Khotan five-blossom cluster", "Five blossoms, one in the centre and four around it.", "Groups of five blossoms, with other floral forms, on a red ground.", va("O485626", "V&A T.201-1925")),
                P("khotan-sprig", "Khotan three-blossom sprig", "A stem with three blossoms.", "Inner border: three-blossomed sprigs on blue.", va("O485626", "V&A T.201-1925")),
                P("khotan-wave", "Khotan wave border", "A running wave of two parallel lines.", "Outer border: a conventional wave pattern.", va("O485626", "V&A T.201-1925")),
            ],
            "gaps": [
                G("Pomegranate tree", "T.201-1925 describes blossom groups, not a pomegranate tree. That tree is not drawn."),
            ],
            "structure": [],
            "structureGaps": [
                G("Knot", "The note that was read says wool pile on a cotton warp and does not state the knot."),
            ],
        },
        "rya": {
            "motifs": [],
            "gaps": [
                G("Wedding figures", "No historic wedding ryijy with a described motif was opened. V&A CIRC.597-1969, Saaren Vaahtera, is a 1969 designer piece and its motif is not described, so it is not drawn."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "european-designer": {
            "motifs": [],
            "gaps": [
                G("Motif", "No designer rug with a described motif was opened. Saaren Vaahtera, 1969, is named in the V&A and its drawing is not described."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "navajo": {
            "motifs": [
                P("navajo-diamonds", "Two Grey Hills diamonds", "Two diamonds, joined, inside a broad frame.", "Two central diamonds, interlocking and joined, with broad edges. Natural wool. Early Rug period, about 1920.", src_peabody()),
            ],
            "gaps": [
                G("Storm pattern", "The guide names storm patterns and does not describe the shape. This Two Grey Hills rug does not show one."),
                G("Cross", "The same rug is described as diamonds, not crosses, so a cross is not drawn."),
            ],
            "structure": [
                P("step-navajo", "Navajo continuous warp", "Step 1 is one warp that loops and is not cut. Step 2 is a weft join with no slit.", "The warp is one continuous length, so there is no cut fringe. The slit weave of kilims is not used.", src_wiki_navajo()),
            ],
            "structureGaps": [],
        },
        "hooked": {
            "motifs": [],
            "gaps": [
                G("Floral motif", "No hooked rug in a museum record was opened, so the floral, geometric, and pictorial motifs are not drawn."),
            ],
            "structure": [
                P("step-hook", "Hooked loop", "A hook pulls one stippled loop through a woven base. Step 1 is that pull.", "Loops of yarn or fabric strips are pulled through a stiff woven base with a hook.", src_wiki_hook()),
            ],
            "structureGaps": [],
        },
        "kilim": {
            "motifs": [
                P("kilim-stem", "Kilim flowering stem", "Two vertical stems, each with blossoms at the joints.", "Dark blue field with blossom-bearing stems in yellow, repeated down the length. Eight complete bands.", va("O122058", "V&A 649-1893")),
                P("kilim-figure", "Kilim figures", "Two small standing figures.", "Main border: small anthropomorphic figures in offset rows.", va("O122058", "V&A 649-1893")),
                P("kilim-zigzag", "Kilim zigzag", "Two parallel zigzag lines.", "Inner and outer borders: a zigzag separating two bands.", va("O122058", "V&A 649-1893")),
            ],
            "gaps": [],
            "structure": [
                P("step-slit", "Kilim slit", "Each weft turns back at the colour join. The dashed line is the slit.", "Slit tapestry. The slits are interrupted, not the full length, and they have been stitched. Returned wefts at the sides.", va("O122058", "V&A 649-1893")),
            ],
            "structureGaps": [],
        },
        "bessarabian": {
            "motifs": [],
            "gaps": [
                G("Rose wreath", "V&A T.412-1998 is a tapestry the search returned for Bessarabia, described only as blue and cream, possibly Russia, Ukraine or Romania. No rose or wreath is described, so none is drawn."),
            ],
            "structure": [],
            "structureGaps": [],
        },
        "soumak": {
            "motifs": [
                P("soumak-palmette", "Soumak palmettes", "Palmettes stepped along a diagonal.", "Seven bands of three palmettes. White forms one diagonal. Yellow alternates with green on the next.", va("O67133", "V&A 366-1878")),
                P("soumak-octagon", "Soumak octagon border", "An octagon with a cross and a hooked frame.", "Main border: octagons with a central cross inside two hooked frames.", va("O67133", "V&A 366-1878")),
                P("soumak-dog", "Soumak running dog", "A reciprocal running-dog line.", "Outermost border: reciprocal running dog in dark brown and red.", va("O67133", "V&A 366-1878")),
                P("soumak-flame", "Soumak flame medallion", "A flame-edged medallion with a star.", "A second Caucasian soumak: flame-edged medallions in the offset central row, between paired blossoms.", va("O67295", "V&A T.14-1911")),
            ],
            "gaps": [],
            "structure": [
                P("step-soumak", "Soumak wrap", "Step 1 goes forward over four warps. Step 2 comes back under two. The working weft is stippled.", "Countered soumak. The pattern weft passes over four warp threads and back under two, with one foundation shoot after each row.", va("O67133", "V&A 366-1878")),
            ],
            "structureGaps": [],
        },
        "pictorial": {
            "motifs": [],
            "gaps": [
                G("Village scene", "No pictorial flatweave with a described scene was opened, so the townscape is not drawn."),
            ],
            "structure": [],
            "structureGaps": [],
        },
    }
