# CSV Preflight

Find spreadsheet import problems in your browser. The app reads a local file or pasted text and points to the original line and column. It does not upload, store or rewrite your data.

## Try it in a minute

**[Open CSV Preflight](https://vamshi0011.github.io/csv-preflight/)** and choose **Try sample data** to start. For offline use, follow the steps below.

[Download the project ZIP](https://github.com/vamshi0011/csv-preflight/archive/refs/heads/main.zip), extract it and open **index.html** in a modern browser. Keep the JavaScript and CSS files beside it. No server, account or installation is required.

Click **Try sample data** or open [orders.csv](examples/orders.csv). The six orders contain four findings.

| Line | Finding | Suggested review |
| --- | --- | --- |
| 3 | Blank quantity | Check the original order |
| 4 | Leading space | Confirm the city spelling |
| 5 | Duplicate of line 2 | Verify the order ID before deleting anything |
| 6 | Missing field | Check whether the city was omitted |

Use the filter to review a single category. **Save report** exports all findings as JSON, including counts and locations but excluding file names, column names and cell values. **Clear** resets the current input.

## What the checks mean

- Comma, tab, pipe and semicolon delimiters are supported. Select one manually. Use UTF-8 with a header row.
- Quoted fields can contain separators, escaped double quotes and multiple lines. Line numbers refer to the first physical line of each record.
- Header names are compared after trimming and lowercasing. Duplicate data rows are compared as parsed strings, preserving leading zeroes. Line endings are normalized.
- Missing fields and blank cells are distinct. Malformed quotes stop parsing so later line numbers are not guessed.
- Local files are limited to 5 MiB, 50,000 data rows, 500 columns and 300,000 cells including the header. Pasted input is limited to 5,242,880 UTF-16 code units.
- The tool checks structure. It cannot know your database schema, validate the meaning of a value or determine whether a duplicate is intentional.

## Development

Run `node --test audit.test.js` with Node.js 22 or later. No packages are required. The parser and checks live in [audit.js](audit.js), separate from the [browser interface](app.js).

For bug reports, provide a small invented CSV, the delimiter, expected findings and browser version. Never include customer or employee records. Contributions should include a regression test.

[MIT licence](LICENSE)
