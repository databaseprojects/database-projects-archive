# Found Photographs: cleaned tags (tags only)

Work for a cloud agent. Do not merge. Do not publish. Do not write to the Found Photos Tags Google Sheet. Do not run Sync to site. Do not write `found-photographs/photo-tags.json`.

## Goal

Open a ready (not draft) pull request that puts the already-verified tags-only `index.v1.json` onto the live Pages branch, and bumps the cache-buster, nothing else.

## Source of the input

- Inputs branch: `inputs/tags-only-20261205` (from `cursor/archive-portfolio-b69f`)
- New index: `inputs/tags-only-20261205/index.v1.json`
- This brief: `inputs/tags-only-20261205/PR-brief.md`

The index was built from:

- Live `found-photographs/data/index.v1.json` on `cursor/archive-portfolio-b69f`
- Cleaned tags from the Found Photos Tags sheet (id `1u-OSDTKZ3eBpTlyodbgqQYKozQBnw36H0M5LR8t5wlU`, Sheet1 column C, rows 2–1013)
- Official builder functions imported from `found-photographs/build-found-index.py` on that same branch: `rows_from_index`, `unique_tags`, `tag_ids`, `clump_rank`, `order_vocab`, `sort_names`, and `dump`

Sheet row order matches live `key` (1,012). Per-photo `tg` follows the sheet’s grouped tag order. `key`, `bk`, `ar`, `sv`, `loc`, and `n` are byte-identical to the live file (`rows_from_index`). JSON formatting matches the official `dump()`: compact separators, `ensure_ascii=False`, no trailing newline.

## Order of work (important)

Vocab ordering in `build-found-index.py` depends on `clump_rank()` / `order_vocab()`, which read **`found-photographs/tag-clumps.json`**, not `clump-candidates.json`.

Visual photo clumps are a different thing. `build-clump-candidates.py` compares Cloudinary fronts (shape, border, tone, palette). It does not read tags. **Do not rerun it for this tags-only change.** `clumps.json` is still empty (nothing confirmed).

If `tag-clumps.json` is ever updated to the new singular and synonym names, that update must happen **before** the index is built, because `order_vocab` sorts the tag list by clump rank. This input was already built with the official functions against the **current** `tag-clumps.json` on the Pages branch. Renamed tags that are not listed there sort after every named clump — that is the official rule, not a bug. Do not update `tag-clumps.json` in this PR. Copy the provided index; do not rebuild it, or the file will no longer match the reviewed input.

Recommended sequence for this PR:

1. Branch `found-photos/tags-only-20261205` from `cursor/archive-portfolio-b69f`.
2. Replace `found-photographs/data/index.v1.json` with `inputs/tags-only-20261205/index.v1.json` from branch `inputs/tags-only-20261205`.
3. Bump `FP_V` in `found-photographs/index.html` to `20261205a`.
4. Do not rerun `build-clump-candidates.py`. Do not change `tag-clumps.json`, `clump-candidates.json`, `clumps.json`, or `photo-tags.json`.
5. Open a **READY** (not draft) pull request into `cursor/archive-portfolio-b69f`, titled exactly: `Found Photographs: cleaned tags (tags only)`.
6. Verify the diff touches only `found-photographs/data/index.v1.json` and `found-photographs/index.html`.
7. Verify that in the index, fields other than `tags` and `tg` are unchanged (`featuredTags` and `tagGroups` were run through `sort_names` and did not change). Confirm `bk` still has 36 `_sharp` names, `n` is 1012, and `key` / `ar` / `sv` / `loc` are unchanged.
8. **DO NOT MERGE.** Leave the PR open for Billy to review.

## What changed in the index (already applied in the input file)

- `tags` (distinct vocab): 857 → 784, ordered by official `order_vocab` / `clump_rank` from current `tag-clumps.json`.
- `tg`: rebuilt from the sheet for all 1,012 photos.
- Plurals made singular, and clear synonym merges (orca → killer whale, couch → sofa, presents → gift, coast → coastline, aerial → aerial view, and the rest of the verified merge list).
- `house only` on 160 photos.
- `ocean horizon` on the photos at sheet rows 395, 812, 965, 975, and 976.
- No pipe characters in any tag string.
- `featuredTags` remains `["black-and-white","colour","sepia"]` after `sort_names`. No cleanup renames. `house` was not a featured tag, so nothing to rename or keep.
- `tagGroups` remains `[["black-and-white","color","colour","sepia"]]` after `sort_names`. `color` is not in the live or new vocab (pre-existing alias beside `colour`); left unchanged because it is not a cleanup rename.
- `minTagCount` stays 3.
- Backs, including the 36 sharpened ones, are untouched.

The live sheet matches the published CSV. It differs from `verified-tags-after-main-write.csv` on 24 rows, all by the later addition of `house only` on cottage/cabin photos (136 + 24 = 160). The current sheet is the source of truth.

## Do not

- Merge the pull request.
- Publish or deploy.
- Write to the Google Sheet.
- Run Sync to site.
- Write or rewrite `photo-tags.json`.
- Change any index field other than the tags already in the input file.
