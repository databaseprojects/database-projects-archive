# Found Photographs: group tags by meaning (size-ranked groups)

Work for a cloud agent. Do not merge. Do not publish. Do not write to the Found Photos Tags Google Sheet. Do not run Sync to site. Do not write `found-photographs/photo-tags.json`. Do not open a new pull request.

## Goal

Update **existing PR 741** (https://github.com/databaseprojects/database-projects-archive/pull/741, branch `found-photos/tag-meaning-order-20261205`) so the meaning groups are ranked by size, largest first, with A–Z order inside every group. This is still an order-only change: every photo’s tag *set* stays the same, and `key`, `bk` (36 `_sharp` backs), `ar`, `sv`, `loc`, `n`, `featuredTags`, and `tagGroups` stay byte-identical to the live Pages index and to the current PR head.

## Source of the input

- Inputs branch: `inputs/tag-meaning-order-20261205`
- New index: `inputs/tag-meaning-order-20261205/index.v1.json`
- New clumps: `inputs/tag-meaning-order-20261205/tag-clumps.json`
- Updated builder: `inputs/tag-meaning-order-20261205/build-found-index.py`
- This brief: `inputs/tag-meaning-order-20261205/PR-brief.md`

These files replace the earlier meaning-order inputs on the same branch.

## Files to apply on the existing PR branch

1. On `found-photos/tag-meaning-order-20261205` (the head of PR 741), replace:
   - `found-photographs/tag-clumps.json` with the input `tag-clumps.json` **first**
   - `found-photographs/build-found-index.py` with the input builder
   - `found-photographs/data/index.v1.json` with the input `index.v1.json`
2. Bump `FP_V` in `found-photographs/index.html` from `20261205b` to `20261205c` (the index content is changing again; keep the cache-buster in step with it).
3. Do not rerun `build-clump-candidates.py`. Do not change `clumps.json`, `photo-tags.json`, or the Google Sheet. Do not rebuild the index with the builder (that would need a rewritten `photo-tags.json`). Copy the provided files.
4. Push the commits to `found-photos/tag-meaning-order-20261205` so they land on **existing PR 741**. Do not open a new PR. Leave the title `Found Photographs: group tags by meaning`.
5. Verify the PR diff against `cursor/archive-portfolio-b69f` still touches only `found-photographs/data/index.v1.json`, `found-photographs/tag-clumps.json`, `found-photographs/build-found-index.py`, and `found-photographs/index.html`.
6. Verify that in the index, fields other than `tags` and `tg` are unchanged, `bk` still has 36 `_sharp` names, `n` is 1012, and each photo’s tag *set* matches live (only the order changed).
7. **DO NOT MERGE.**

## Group order (largest vocab first)

Size is the number of distinct tags in `data.tags`. The filtered bar count (uses ≥ `minTagCount` 3, plus featured tags) is shown for comparison. The two rankings differ, so **vocab count** is what was used.

| Vocab tags | Bar tags | Group |
| ---: | ---: | --- |
| 137 | 32 | objects and furniture |
| 114 | 65 | homes |
| 99 | 30 | other buildings and structures |
| 88 | 40 | animals |
| 80 | 25 | vehicles |
| 77 | 41 | landscape and water |
| 60 | 27 | plants |
| 32 | 12 | events and activities |
| 29 | 13 | wearables |
| 23 | 12 | people |
| 19 | 15 | documents and print |
| 13 | 8 | sky and weather |
| 8 | 4 | setting |
| 5 | 4 | print colour |

“Rest” is not a catch-all: the later semantic groups (objects and furniture, other buildings, landscape, events, print colour, and so on) are ranked in the same list as people, wearables, animals, plants, homes, vehicles, and documents.

Bar ranking would have started with homes (65), then landscape and water (41), animals (40), objects and furniture (32), … — different from the vocab ranking, which starts with objects and furniture (137).

`CLUMP_ORDER` in the builder matches this vocab ranking, and `tag-clumps.json` lists tags in the A–Z (or parent-then-types) order, so future builds keep it. `clump_rank` / `sort_key` still follow list order inside each group.

## Order inside each group

Every group is A–Z, not by frequency.

Animals are the one structured exception to a single flat A–Z list:
- The generic `animal` block comes first, and its members are A–Z: animal, begging, cage, enclosure, feeding, grazing, taxidermy.
- Parent families then go A–Z (bear, bird, camel, …).
- Each parent is directly followed by its types, and those types are A–Z. For example: bird, then chicken, cygnet, duck, emu, goose, …; dog, then beagle, chihuahua, collie, …, puppy, … Related non-type tags (doghouse, leash, harness, saddle, hanging fish) sit after that family’s types, A–Z.

## Checks already run on the input

- Each meaning group is contiguous in the vocab, in every photo’s tag list, and in the tag bar after the `minTagCount` filter.
- Every animal type sits directly after its parent or a sibling type (or starts its family block if the parent is not in that list).
- Every non-animal group is A–Z. Animal parents are A–Z. Types within each family are A–Z. The generic animal block is A–Z.
- Tag sets and non-tag fields are unchanged versus live and versus the previous PR 741 index.

## Do not

- Merge PR 741 or any other pull request.
- Open a new pull request.
- Publish or deploy.
- Write to the Google Sheet.
- Run Sync to site.
- Write or rewrite `photo-tags.json`.
