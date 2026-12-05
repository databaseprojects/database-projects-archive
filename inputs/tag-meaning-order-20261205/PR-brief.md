# Found Photographs: group tags by meaning

Work for a cloud agent. Do not merge. Do not publish. Do not write to the Found Photos Tags Google Sheet. Do not run Sync to site. Do not write `found-photographs/photo-tags.json`.

## Goal

Open a ready (not draft) pull request that makes the gallery’s displayed tags follow meaning groups instead of a single A–Z list. This is an order-only change: every photo’s tag *set* stays the same, and `key`, `bk` (36 `_sharp` backs), `ar`, `sv`, `loc`, and `n` stay byte-identical to the live index.

## What controls the order Billy sees

Tags are no longer shown under photos, and the lightbox does not list them. The only visible order is the **tag bar**.

- Live `js/found.js` (`FP_V` 20261205a, byte-identical to the Pages branch) walks `data.tags` from `found-photographs/data/index.v1.json` in array order (`renderBar`). It does **not** re-sort with `localeCompare` or any other A–Z sort.
- Tags with fewer than `minTagCount` (3) uses are hidden, unless they are in `featuredTags`. `tagGroups` and `clusterTagGroups` are unused by the live renderer.
- `_fpTags` / per-photo `tg` are used only to filter the grid, but this update still reorders every photo’s `tg` into the same meaning order, so any future on-photo list would match the bar.
- The Dec 2 builder (`order_vocab` / `clump_rank`) builds `data.tags` from `tag-clumps.json`. Updating that file (and `CLUMP_ORDER` in the builder) is how future builds keep this order.

Today the bar starts with print-condition tags, then a mixed people/clothing clump in A–Z, which is why dress, family and girl sit next to each other.

## Source of the input

- Inputs branch: `inputs/tag-meaning-order-20261205` (from `cursor/archive-portfolio-b69f`)
- New index: `inputs/tag-meaning-order-20261205/index.v1.json`
- New clumps: `inputs/tag-meaning-order-20261205/tag-clumps.json`
- Updated builder: `inputs/tag-meaning-order-20261205/build-found-index.py`
- This brief: `inputs/tag-meaning-order-20261205/PR-brief.md`

## Files to apply (in this order)

1. Branch `found-photos/tag-meaning-order-20261205` from `cursor/archive-portfolio-b69f`.
2. Replace `found-photographs/tag-clumps.json` with the input `tag-clumps.json` **first** (vocab order depends on it).
3. Replace `found-photographs/build-found-index.py` with the input builder. The only logic change is `CLUMP_ORDER` (the meaning groups below) and `clump_rank` / `sort_key` so ranks follow the list order inside each group. That is required so animal types stay beside their parent instead of sorting A–Z across all animals. Do not rebuild the index with this script (it would also need a rewritten `photo-tags.json`, which you must not write). Copy the provided `index.v1.json`.
4. Replace `found-photographs/data/index.v1.json` with the input `index.v1.json`.
5. Bump `FP_V` in `found-photographs/index.html` to `20261205b`.
6. Do not rerun `build-clump-candidates.py` (visual clumps do not use tags). Do not change `clumps.json`, `photo-tags.json`, or the Google Sheet.
7. Open a **READY** (not draft) pull request into `cursor/archive-portfolio-b69f`, titled exactly: `Found Photographs: group tags by meaning`.
8. Verify the diff touches only `found-photographs/data/index.v1.json`, `found-photographs/tag-clumps.json`, `found-photographs/build-found-index.py`, and `found-photographs/index.html`.
9. Verify that in the index, fields other than `tags` and `tg` are unchanged, `bk` still has 36 `_sharp` names, `n` is 1012, and each photo’s tag *set* matches live (only the order changed).
10. **DO NOT MERGE.** Leave the PR open for Billy to review.

## Group order used in the input

people, wearables, animals, plants, homes, vehicles, documents and print, then the rest (print colour, setting, other buildings and structures, landscape and water, sky and weather, objects and furniture, events and activities).

Within people, wearables, and the later groups, tags are A–Z. Within animals, tags follow the parent-then-types mapping below, not A–Z across all animals.

Assignments come from the existing tag-groups list, extended for cleaned singular names. `shirtless` is in people (it is not a wearable). The clothing group is named wearables here.

## Animal parent-to-types mapping

Parent first, then its types in this order. Extra related tags in parentheses sit after the types and are not treated as types.

- animal (then: cage, enclosure, taxidermy, begging, feeding, grazing)
- bear: polar bear
- bird: duck, goose, swan, cygnet, penguin, chicken, emu, parrot, peacock, pelican, pheasant, seagull, turkey
- camel
- cat: kitten, black and white cat, tabby cat
- cow: calf, cattle, dairy cow
- deer
- dog: puppy, beagle, chihuahua, collie, german shepherd, husky, labrador, poodle, samoyed, sled dogs, spaniel, terrier, yorkshire terrier (then: doghouse, leash)
- dolphin: porpoise
- elephant
- fish: salmon, steelhead (then: hanging fish)
- giraffe
- goat
- gopher
- gorilla
- horse: foal, pony, clydesdale, pack horse, pinto horse, donkey, mule (then: harness, saddle)
- kangaroo
- monkey
- pig: piglet
- porcupine
- rabbit
- rhinoceros
- seal: sea lion
- sheep: lamb, bighorn sheep
- squirrel: black squirrel, ground squirrel
- whale: beluga whale, killer whale

`cygnet` is immediately after `swan`. Families themselves are listed A–Z by parent, after the generic `animal` block.

## Checks already run on the input

- Each meaning group is contiguous in the vocab, in every photo’s tag list, and in the tag bar after the `minTagCount` filter.
- People and wearables do not interleave. Wearables follow people directly in this input (kept, not a hard cross-group rule).
- Every animal type sits directly after its parent or a sibling type (or starts its family block if the parent is not in that list).
- Tag sets and non-tag fields are unchanged.

## Do not

- Merge the pull request.
- Publish or deploy.
- Write to the Google Sheet.
- Run Sync to site.
- Write or rewrite `photo-tags.json`.
- Change any index field other than the tag order already in the input file.
