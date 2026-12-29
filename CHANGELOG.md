# 1.1.0 · Integrated project

- Added root npm workspace, lockfile, shared startup and an isolated database integration test. Removed the accidental frontend lockfile, bundled dependencies, logs, personal uploads, local configuration, obsolete database scripts and diagnostic endpoint.
- Added persistent local MongoDB, first-run credentials and a separate production startup path. Fixed conflicting email and index number indexes. Startup now waits for the database. Missing API routes return JSON 404.
- Replaced fixed localhost API and chat client addresses, repaired navigation links and corrected daily lesson loading. Socket.IO now serves its matching client.
- Added compression, reduced duplicate database lookups and omitted PDF payloads from lesson lists. Linked legacy assignment routes to the LMS. Added database-backed attendance, student marks, pending work and teacher totals. A missing subject count is returned as null because lessons lack a subject field.
- Removed the embedded admin password, fallback signing key and verbose request logs. Restricted meals, media, profiles and student attendance. Limited multipart media uploads and changed disk writes to asynchronous operations.
- External database mode uses administrator-assisted recovery. Email delivery is not configured. The local demo can display a reset token on screen.

## Follow-up review (1.1.0)
- Chat: use assigned teacher index for class rooms, limit message length and clamp history limits.
- Finance: separate unpaid count and detail list, validate amounts and periods, align class lookup, display actual student fee records, prevent invented partial batch payments and detect failed batch requests.
- Gallery: restrict new collection media data URLs, cap payload size and escape rendered gallery metadata.
- Added API regression cases for chat membership, finance and gallery. JavaScript syntax checks passed; integration suite could not start in this environment because dependencies could not be downloaded. Real-time socket delivery, browser workflows, uploads and hosted persistence remain unverified.
