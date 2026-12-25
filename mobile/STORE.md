# Store listing, draft

Name check, 25 December 2026: no app called Bookself found in the UK or US App Store or on Google Play. Two older Google Play apps used
it and are gone, and an unrelated French service runs at bookself.app. Search the trademark registers before launch.

**Name**: Bookself
**Subtitle** (30 characters at most): A reading journal you talk to
**Category**: Books. Second choice: Lifestyle.
**Keywords**: reading tracker,book journal,bookshelf,reading log,book notes,voice notes,goodreads import,kindle

**Description**

Close the book, tap the mic and say what you thought. Bookself writes it down, keeps your page, and puts the book on a 3D
shelf you can spin and open.

- Log a session in seconds: page, reading time and thoughts, spoken or typed.
- Photograph a cover, or scan the barcode.
- "Where was I?" reminds you of the story using only your own notes, so nothing is spoiled.
- See what kind of reader you are, and follow the threads running through your books with small things to do off the page.
- Ask your journal anything you've ever written about a book.
- Bring your books from Goodreads or StoryGraph, and your highlights from Kindle.

Your notes stay yours: no ads, no trackers, download everything or delete it all from Account. The features written by Claude stay
off until you switch them on.

## Privacy answers

Everything is linked to the reader's account and used only to run the app. Nothing is used for tracking.

| Data | Why |
| --- | --- |
| Name, email address | Account |
| Photos (covers they add) | App features |
| Other user content (notes, reviews, highlights) | App features. Shared with Anthropic only after they agree |
| Audio | Not collected. Speech is turned into text by the phone's own service |

## For the reviewer

- Give a test account with a few books and notes in it, since sign-in needs Google or Apple.
- Account deletion: Account tab, Delete my account.
- AI permission: asked the first time a Claude feature is used; switch in the Account tab.

## Still needed

- Trademark check, and screenshots from a real phone (iPhone 6.9 inch and an Android phone).
- `SUPPORT_EMAIL` set on the server, so the privacy page has a contact address.
- Open Library asks that its live search isn't used for high-traffic commercial apps. Fine for a small launch; agree terms
  with them or change `lib/bookSearch.ts` to a paid source before growing.
