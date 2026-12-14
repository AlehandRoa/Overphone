# Chrome Web Store – Privacy practices tab

Copy these answers into the developer dashboard (item → **Privacy practices**).

## Single purpose
Overphone shows a virtual phone on top of the current web page, so that the user can use websites in
their mobile layout and the phone's built-in tools and games without leaving the page.

## Permission justifications

**storage**
Saves the user's settings (wallpaper, widgets, theme, language, size), Home Screen layout, notes, game
progress and the phone's position locally with chrome.storage, so the phone opens the way the user left
it. Nothing is sent anywhere.

**scripting**
Injects the phone (content/phone.js, phone.css) into the current tab when the user presses the keyboard
shortcut or clicks the toolbar button, and into the next tab when the user switches tabs while the phone
is open.

**activeTab**
Lets the shortcut and the toolbar button add the phone to the tab the user is looking at.

**declarativeNetRequest**
Websites opened inside the phone are shown in an iframe, which most sites block with headers. Session
rules remove the X-Frame-Options and CSP headers from sub-frame responses and send a mobile User-Agent,
so the sites load in the phone in their mobile layout. The rules are limited to:
- the domains of the apps in the phone (built-in list plus sites the user adds) and their sign-in domains;
- tabs where the phone is currently open (while the user has the phone in its separate always-on-top
  window, frames of those domains anywhere, since the window isn't tied to a tab);
- common embeds (YouTube embed, reCAPTCHA, Maps embed, Google sign-in button, Instagram embed) are
  explicitly excluded, so ordinary pages are not affected.
Requests made by those app sites inside those tabs also get the mobile User-Agent, so the site's data
requests match its mobile page. The rules are recalculated whenever the phone opens, closes or changes
tab, and removed when it is not open anywhere.

**cookies**
While the phone is on screen, marks the cookies of the app sites as usable in a frame (SameSite=None),
so the user stays signed in to those sites inside the phone. The original cookie attributes are kept
and restored when the phone closes (also after a browser crash). Cookie values are never read for any
other purpose, stored elsewhere or sent anywhere.

**Host permission (<all_urls>)**
The phone can be opened on any page the user is visiting, and the user can add any website as an app,
so the extension needs to inject the phone into any page and apply the frame rules above to any site the
user chooses. The content script content/frame-mobile.js is registered for all frames, but it exits
immediately unless it runs inside the phone's own iframe (window.name "telefon-app"); there it makes
the site use its mobile layout and reports navigation / media state to the phone.

## Remote code
**No, I am not using remote code.** All JavaScript is packaged with the extension. The websites shown
in the phone are regular web pages loaded in an iframe; the extension does not execute code fetched from
the network.

## Data usage
Select **none** of the data types: Overphone does not collect or transmit personally identifiable
information, health, financial, authentication, personal communications, location, web history, user
activity or website content. Everything it stores stays in chrome.storage on the user's computer.

Tick all three certifications:
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

## Privacy policy URL
https://github.com/AlehandRoa/Overphone/blob/main/PRIVACY.md
