# HTTPS proxy setup

- [Review](#review)
- [Flow and screens](#flow-and-screens)
- [Layout and accessibility](#layout-and-accessibility)

## Review

Approved v3. The user approved the list-first flow, three-field form, and fixed-domain previews at commit `5369858`. [Editable Penpot page: simple-proxy / 001-https-proxy](https://penpot.lan/#/workspace?file-id=6705e17a-cba2-80cb-8009-036b894a4b74&page-id=8f5e16a6-c07a-8069-8009-036bb25143a8). The local SVGs reproduce the board layouts; Penpot's native export returned HTTP 500.

Name is one short DNS label, such as `photos`. All proxies share one fixed deployment domain. The form previews the derived HTTPS URL beneath Name; `example.test` is illustrative.

## Flow and screens

The [home page](design/proxies.svg) lists every configured proxy. Each row shows a linked hostname above its target IP and port. Selecting a hostname opens that service directly over HTTPS. Keep **Add proxy** above the list, including when the list is empty. Use the same one-column list on mobile. Show “Loading proxies…” during the initial fetch; on failure, offer Retry rather than showing an empty list.

1. [Create](design/create.svg): enter the short name, target IP address, and port. Enter or **Create proxy** submits all three fields.
2. [Validation](design/validation.svg): keep all values. Explain the first invalid field and focus it. Require a single DNS label without dots, a valid IP address, and a whole port number from 1 to 65535. Report a name already in use next to Name.
3. [Saving](design/saving.svg): announce “Creating…” and prevent duplicate submissions. [Error](design/error.svg): preserve the entries and offer **Try again**.
4. [Ready](design/ready.svg): show the HTTPS address and target after the route is ready. **Back to proxies** returns to the list with the new entry alongside all existing entries. **Open service** navigates directly to that address in the same tab, without an iframe.

## Layout and accessibility

Use a single column at both reference widths: 760 px on [desktop](design/create.svg) and 360 px on [mobile](design/mobile.svg). Cap inputs at 616 px. Use 24 px mobile gutters, allow vertical scrolling, and wrap long hostnames. Reuse a labeled input, primary action, inline error, and status message. Inputs are 44 px high with 6 px corners. Use sans-serif type: 16 px body, 36 px desktop heading, 28 px mobile heading.

Colors: canvas `#F4F7F6`, fields `#FFFFFF`, text `#142E28`, action `#146451`, border `#657D73`, error `#902828`, busy action `#495B54`. Target WCAG AA: 4.5:1 body text and 3:1 control boundaries. Use a 2 px action-colored focus outline with a 2 px offset. Tab order follows the fields, then the action. Associate labels and error text with inputs; announce save results and move focus to the success heading. These are requirements; contrast, keyboard, and screen-reader behavior have not been tested.
