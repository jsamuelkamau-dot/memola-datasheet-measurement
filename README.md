# Memola: datasheet reading and offer check, measured

Memola is a Forge app for Jira, Confluence and Rovo. Two of its checks depend on reading *label, value, unit* out of whatever a person pastes: the conflict check (two sources give different values for the same thing) and the offer check (a supplier's offer compared line by line with the recorded specification).

This folder holds everything needed to repeat the measurement quoted on the Memola project page: the datasheet rows, the expected values, the reader exactly as it was frozen, and the script.

## Result

| Measure | Result |
|---|---|
| Held-out datasheets, single-value rows read with label, number and unit all correct | **116 of 128 (91%)** |
| Held-out datasheets, readings Memola produced that were correct | 124 of 130 (95%) |
| Offer check on sibling models: values that really differ, flagged as deviations | **17 of 17** |
| Offer check: values wrongly flagged as a deviation | 0 |
| Offer check: a real difference passed as matching | 0 |

## Repeat it

Needs Node.js 18 or later. No install step and no network access.

```
node measure.cjs final
node measure.cjs dev
node measure.cjs final --misses
```

`final` prints one line per datasheet, the totals above, and the three offer checks. `--misses` lists every row the reader did not read.

## Method

1. Thirteen specification tables were collected from the public product pages of ten manufacturers. Every page, product and fetch time is in `SOURCES.md`.
2. Before any program was run, a separate collector wrote down the expected label, value and unit of every row from the manufacturer's own table. Those are the `*.key.json` files.
3. Four datasheets (`datasheets/dev`) were used to build the reader. The reader was then frozen. `reader.js` is that frozen file; its SHA-256 begins `ca837978356486c0`.
4. The other six manufacturers (`datasheets/final`, nine files) were run once. The reader had never seen them.
5. A row counts as read only when the label, the number and the unit all match the key.
6. For the offer check, one model's datasheet is recorded as the specification and its sibling model's datasheet is checked as the offer. The truth is the two keys. Three manufacturers have a sibling pair: Julabo, Danfoss and ABB (Baldor-Reliance).

The held-out manufacturers are Julabo, Danfoss, ABB (Baldor-Reliance), Systemair, Vacuubrand and Kärcher. The development manufacturers are Metabo, Wilo, Graco and Huber.

## How Memola treats what it cannot read

A line the reader cannot read is reported as *not checked*. It is never reported as matching. That is why the offer check raised no false deviation and passed no real difference.

## Files

| Path | What it is |
|---|---|
| `measure.cjs` | The measurement script |
| `reader.js` | Memola's reader and offer check, as frozen before the held-out run |
| `datasheets/dev`, `datasheets/final` | Specification rows as text (`NN.txt`) and the expected values (`NN.key.json`) |
| `SOURCES.md` | Manufacturer, product, public address and fetch time of every file, and the keying rules |

The specification rows are facts published by each manufacturer on its public product page, reproduced here only so the measurement can be checked. Each manufacturer's page, linked in `SOURCES.md`, is the authority for its product.
