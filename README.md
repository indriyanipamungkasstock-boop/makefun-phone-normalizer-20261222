# Fastest Phone Normalizer

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/indriyanipamungkasstock-boop/makefun-phone-normalizer-20261222/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/indriyanipamungkasstock-boop/makefun-phone-normalizer-20261222/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

A Node 22 entry for the [Fastest Phone Normalizer](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984) bounty on [make.fun](https://make.fun): it normalizes messy international phone numbers to E.164 form, or `INVALID`.

## How it works

`main.ts` imports `run.mjs`, a one-pass byte scanner. For each test case it reads the single `/input/<id>.in` file and writes `/output/<id>.out`, one answer line per input line. It implements the bounty rules' seven steps exactly:

1. An extension tail (`x`, `ext`, `ext.`, `extension`, `#`, any letter case, 1–6 digits) is recognised and dropped; any other tail starting at a letter or `#` makes the line `INVALID`.
2. Noise (spaces, tabs, `-`, `.`, `/`, `(`, `)`) is stripped; a second `+`, a `+` after a digit, or any other character makes the line `INVALID`.
3. The international prefix: `+`, `00`, or `011`; a leading trunk `0` with no country is `INVALID`; exactly ten digits starting 2–9 with no prefix are a North American number.
4. The calling code must be one of the 46 in the table (1, 2, or 3 digits).
5. One trunk `0` after the calling code is dropped where the table gives one.
6. The national number must have an allowed length, must not start with `0` (except Italy, +39, which keeps it), and under +1 must start with 2–9.
7. The answer is `+` + calling code + national number.

Speed: a single pass over the input buffer into a preallocated output buffer, no strings, no regular expressions, precomputed calling-code tables — only Node's own start-up dominates the run.

## Files

- `main.ts` — entrypoint (imports `run.mjs`)
- `run.mjs` — the normalizer
- `LICENSE` — MIT
