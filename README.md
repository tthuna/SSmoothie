# Smoothie

A calm dark theme for the Steam client, made for [Millennium](https://steambrew.app).

- Near-black frame, rounded panels, violet accent
- Icon-only navigation rail (the Steam logo opens the Steam menu), with the game list next to it
- Steam's full game page, its main button in the game's own color
- On game pages, the game's art as a soft blurred backdrop
- Game icon dims and recovers when selected, and pulses while downloading

Options (Millennium > Themes > Smoothie settings): **Game list** `Names` (default) / `Icons`, **Game page** `Full` (default) / `Minimal`.

## Install

1. Install [Millennium](https://steambrew.app) and launch Steam once.
2. On this page, click **Code > Download ZIP** and extract it.
3. Double-click `install.cmd` in the extracted folder.
4. Restart Steam, open Millennium settings > Themes and select **Smoothie**.

To update, download the ZIP again and run `install.cmd` again.

## Uninstall

Select another theme in Millennium, then delete `Steam\millennium\themes\smoothie`.

## Development

No build step: edit `libraryroot.custom.css` / `libraryroot.custom.js` and restart Steam.
`libraryroot.custom.js` remaps Steam's own colors at runtime, so the theme follows Steam updates.

```sh
node tests/color.test.mjs
```

## Support
Smoothie is free. If you like it, you can [buy me a coffee on Ko-fi](https://ko-fi.com/tthunadev).
