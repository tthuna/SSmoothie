# Contributing to Smoothie

Bug reports and small fixes are welcome. Before starting a large change (a new layout, a new visual direction), [open an issue](https://github.com/tthuna/SSmoothie/issues) so we can agree on it first.

## Reporting a bug

Include your Steam client and Millennium versions, the page where the problem shows up, and a screenshot. Hide your account name and friends list first.

## Working on the theme

There is no build step: edit the CSS or JavaScript files, run `install.cmd` to copy them into Millennium, then restart Steam.

## Checks

If you change `libraryroot.custom.js`, run:

```sh
node tests/color.test.mjs
```

## Pull requests

- One topic per pull request.
- Add before and after screenshots for visual changes.
- Say what changed, why, and how you tested it.
