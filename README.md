# YT Video Privacy · 1.2.0

[ITA](./README.it.md) | **[ENG](./README.md)**

YT Video Privacy is a Chrome extension that opens supported videos in YouTube’s privacy-enhanced player. You can filter banners, skip ads automatically when the Skip button appears, and share a link to the current playback position.

## Install

1. Extract the source archive. Open `chrome://extensions` in Chrome 145 or later and enable Developer mode.
2. Click **Load unpacked** and select the inner `YT_Video_Privacy` folder containing `manifest.json`. For the standalone extension ZIP, select the extracted folder itself.
3. Press **Alt+Shift+Y** to review the active mode and language. Reload open YouTube tabs after changes.

The extension starts in **Off** mode. Choose **Auto** or **Manual** to get started. English is the default language. Select **ITA** in the popup or setup page to switch both to Italian.

## Controls

| Option | What it does |
| --- | --- |
| Auto | Opens supported single-video links in the privacy-enhanced player. Search results and channel pages stay on YouTube. |
| Manual | Keeps the standard player until you choose to open the video in privacy-enhanced mode. |
| Off | Disables automatic conversion and ad filtering. Reload open tabs to apply the change. |
| Ad filtering | Hides sponsored panels, blocks selected ad requests and tries to click Skip when available. |
| Open on YouTube once | Returns to the standard player for comments, sign-in or playback issues. Auto resumes on the next video. |
| Copy link | Copies an embed or YouTube link. Enable the current position option to share the exact moment you reached. |

For sharing, use the regular YouTube link. A standalone embed link can trigger error 153 if the browser omits the referrer. You can also convert links locally on the setup page without opening them, even in Off mode.

## Supported links

Try [this example at 1:30](https://youtu.be/Kmgo00avvEw?t=90) in Auto mode. The player opens with `start=90`. Standard watch links, mobile links and short youtu.be links are supported.

The extension leaves Shorts, explicit live and embed URLs, playlists and comment links unchanged. Live streams and private videos with ordinary watch URLs may still be converted. Use Manual mode to choose individually.

## Privacy and limitations

YouTube still receives your IP address, the video ID and any start time. For marked player requests, Chrome sends a referrer containing the extension ID to identify the client. The extension stores preferences locally, does not read cookies and keeps no viewing history of its own.

Some videos require sign-in or disallow embedding. Ads may still appear, including non-skippable ads and sponsorships recorded in the video. YouTube may restrict playback when ad blocking is enabled.

## Development

The [extension folder](./YT_Video_Privacy/) contains the Manifest V3 configuration, JavaScript, HTML, styles, icons and network rules. No build step or npm packages are required.

Run the automated tests from the repository root with Node.js 24.

```sh
node --test test/*.test.cjs
```

Open `test/prova-locale.html` in Chrome for 40 offline checks. The setup page also provides 30 network rule simulations for the active mode. Reload the extension and refresh YouTube tabs after changing scripts or rules.

## References

- [Chrome · Load and update a local extension](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)
- [Chrome · Network rules and request simulation](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
- [YouTube · Embedding and privacy-enhanced mode](https://support.google.com/youtube/answer/171780?hl=en)
- [YouTube · Ad blocking and playback](https://support.google.com/youtube/answer/14129599?hl=en)
