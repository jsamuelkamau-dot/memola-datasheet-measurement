# Benchmark specification tables: sources

Thirteen text files from ten different organisations. Every page is public, needs no sign-in, and was fetched on 2026-12-22. Times are UTC (Adelaide local time is UTC+10:30).

The files in `final/` are the held-out set. Do not open `final/` or read the "Final set" section below before the measured run.

## How the text was made

- Each page was fetched once as plain HTML with no cookies or personal details. A script turned the specification section into text. No row was typed by hand.
- One table row per line, cells separated by one tab, headings and table captions on their own lines. Line 1 is the product name as the page prints it.
- Inside a cell, runs of spaces, non-breaking spaces and line breaks became one space. Nothing else was changed: no unit conversion, no added punctuation, decimal commas kept.
- Superscript and subscript characters that the page builds with markup come out as plain characters.

## How the key was made

Each key object is `{"label", "value", "unit", "form"}`. The label is the first cell of the row, whole, exactly as printed.

- A row is keyed when its first cell names a parameter and the row prints a number with a unit. The unit may be printed after the number or only in the label cell; in both cases the label is kept whole.
- `single`: one number and one unit.
- `range`: a from-to span. The value is the span as printed.
- `multi`: the row prints several values. There is one object per value and unit pair, and every object from that row has form `multi`, including a pair that is itself a span.
- A size printed as a product, such as length x width x height with one unit, is one object: the value is the whole printed product and the form is `multi`.
- Values separated by a slash that share one unit are separate objects with the same unit.
- A sign or plus-minus mark printed in front of a number is part of the value. A word in front of a number is not.
- Not keyed: rows with no number; numbers with no unit (counts, ratios, factors, codes, part numbers, protection classes); thread designations; rows of a value grid whose first cell is a number or a unit and not a parameter name; headings; footnotes and sentences with no label cell.

Checks run on every file: the key parses; each object has exactly the four fields; each label, value and unit appears verbatim on one line of the matching text file.

## Development set

| File | Organisation | Product | URL | Fetched (UTC) | Key objects |
|---|---|---|---|---|---|
| dev/01.txt | Metabo | Mega 400-50 W compressor (601536000) | https://www.metabo.com/com/en/tools/compressed-air/compressors/mobile-workshop-compressors/mega-400-50-w-compressor/601536000 | 2026-12-22 11:24:11 | 24 |
| dev/02.txt | Wilo | BAC50-134-2.2/2-C0-G1 monobloc pump | https://wilo.com/oem/en/Products/en/products/bac_id243/4249506 | 2026-12-22 11:24:07 | 14 |
| dev/03.txt | Graco | Husky 1050 diaphragm pump, part 651152 | https://www.graco.com/gb/en/in-plant-manufacturing/product/651152-husky-1050.html | 2026-12-22 11:23:56 | 14 |
| dev/04.txt | Huber | Unichiller 025 chiller | https://www.huber-online.com/en/products/cooling-units/chillers-up-to-25-kw/unichiller-up-to-25-kw/unichiller-025 | 2026-12-22 11:32:47 | 14 |

Not copied exactly, or worth knowing:

- dev/01: nothing beyond the whitespace rule.
- dev/02: line 1 joins the model heading and the product-type heading with a space. Symbols the page prints as subscripts come out as plain letters. Line 11 is keyed as two pairs. Lines 31 and 32 print a diameter with no unit and are not keyed.
- dev/03: the page holds the table in two unit views; the file is the view shown by default on this page (checked in a browser). Fractions on lines 3 and 6 are keyed as printed.
- dev/04: line 1 joins two headings with a space. The last block of the section, a prose note with no table, is left out. Lines 12 to 15 are a value grid and are not keyed. Line 21 is a thread designation and is not keyed. Line 33 is keyed as two pairs.

## Final set

Held out. Do not read before the measured run.

| File | Organisation | Product | URL | Fetched (UTC) | Key objects |
|---|---|---|---|---|---|
| final/05.txt | Julabo | VALEGRO 1201H recirculating cooler | https://www.julabo.com/en/products/recirculating-coolers/valegro-recirculating-coolers/valegro-1201h | 2026-12-22 11:23:55 | 20 |
| final/05b.txt | Julabo | VALEGRO 1501H recirculating cooler (sibling of 05) | https://www.julabo.com/en/products/recirculating-coolers/valegro-recirculating-coolers/valegro-1501h | 2026-12-22 11:30:16 | 20 |
| final/06.txt | Danfoss | Solenoid valve EV220B, code 032U7541 | https://store.danfoss.com/en/Industrial-Automation/Valves/Solenoid-Valves/Solenoid-valve,-EV220B/p/032U7541 | 2026-12-22 11:23:59 | 32 |
| final/06b.txt | Danfoss | Solenoid valve EV220B, code 032U7132 (sibling of 06) | https://store.danfoss.com/en/Industrial-Automation/Valves/Solenoid-Valves/Solenoid-valve,-Type:-EV220B/p/032U7132 | 2026-12-22 11:30:19 | 31 |
| final/07.txt | ABB (Baldor-Reliance) | EM3311T electric motor | https://www.baldor.com/catalog/EM3311T | 2026-12-22 11:14:27 | 22 |
| final/07b.txt | ABB (Baldor-Reliance) | EM3313T electric motor (sibling of 07) | https://www.baldor.com/catalog/EM3313T | 2026-12-22 11:30:24 | 22 |
| final/08.txt | Systemair | X-AXC 800-6-4 (B) axial fan | https://www.systemair.com/en-in/p/61794 | 2026-12-22 11:24:03 | 9 |
| final/09.txt | Vacuubrand | ME 4 NT diaphragm vacuum pump, item 20731000 | https://shop.vacuubrand.com/en/diaphragm-pump-me-4-nt-20731000.html | 2026-12-22 11:25:35 | 20 |
| final/10.txt | Kärcher | HD 10/25-4 S Classic high-pressure cleaner | https://www.kaercher.com/int/professional/high-pressure-cleaners/cold-water-high-pressure-cleaners/super-class/hd-10-25-4-s-classic-13674020.html | 2026-12-22 11:28:27 | 14 |

The two Danfoss addresses redirect to a longer address on the same site that ends in the same product code.

Not copied exactly, or worth knowing (line numbers only, no row text):

- final/05 and 05b: a badge word after the product name is dropped from line 1. The jump list and the country selector that sit inside the section are left out. A footnote marker comes out as a plain digit. Lines 20 and 21 are a value grid and are not keyed. Lines 49 to 53 start with an order code, not a parameter name, and are not keyed. Lines 26 and 55 are sentences and are not keyed. Line 8 is a thread designation and is not keyed. Line 9 is keyed as two pairs. Line 47 is keyed as a range with the unit taken from the label.
- final/06 and 06b: line 1 joins the product name heading and the product code heading with a space. The duplicate tables the page keeps for narrow screens are left out. Lines 24 and 59 are keyed with the printed fraction. Lines 33, 50 and 63 are keyed although the number sits inside a description, a comment or a pack count; line 50 of 06 gives two pairs and line 50 of 06b gives one.
- final/07 and 07b: the page prints this section as label and value pairs, not as an HTML table; each pair is one line. Line 1 joins the catalogue number and the description line with a space. On lines 9, 11, 12 and 22 every printed value and unit pair is keyed, including pairs that repeat. Line 20 is keyed as two pairs although the numbers sit inside a product name. Line 40 is keyed for the wire gauge only.
- final/08: the rows were read from the data block inside the page that the browser draws the table from, and matched the table as drawn in a browser. Empty cells are kept, so some lines end with a tab. On lines 11 and 16 the keyed value is the number without the word in front of it. Line 3 is a heading and is not keyed.
- final/09: line 1 joins two parts of the heading with a space. Line 15 is keyed as a range although it sits inside a connection description. Line 16 is a thread designation and is not keyed. Line 18 is keyed as two pairs.
- final/10: nothing beyond the whitespace rule. Line 4 is keyed although it is a count with a unit in the label. Line 10 is keyed as two pairs. Line 14 is keyed with the inch mark as the unit.

