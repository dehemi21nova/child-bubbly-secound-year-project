# Child Bubbly optimization report

Reviewed on 2026-12-29 in the Child-Bubbly npm workspace. Team attribution, dashboard pages and the original visual theme remain in place. This copy had no Git history. Nothing was pushed or deployed.

## Measurements

| Measure | Before | After |
| --- | ---: | ---: |
| Project files | 152 | 153 |
| JS, HTML and CSS lines | 85,223 | 80,037 |
| Project bytes | 8,627,483 | 8,239,883 |
| npm audit critical findings | 3 | 0 |

Measured regular files under the npm root, including hidden project files, examples, tests, docs and lockfile. Excluded node_modules, Git metadata, .local, uploads and private .env files. The initial inventory skipped .gitignore by prefix, so its original 114 bytes and one file are included above. Source lines include blanks, comments and inline scripts, counting each physical line once. After includes this report. These are source measurements. No latency, memory, load or throughput benchmark was performed.

## Removed after reference checks

Searched scripts, templates, styles, manifests and documentation, including URL-encoded spaces. Public paths used by unknown external consumers cannot be checked here.

| Removed path | Reason |
| --- | --- |
| Images/Bubbly copy.jpg | Pages use the PNG logo. |
| frontend/assets/css/finance-management.css | The finance screen loads the enhanced stylesheet. |
| frontend/assets/js/finance-management.js | Superseded by finance-management-enhanced.js. |
| frontend/assets/js/finance-management-new.js | Another unreferenced implementation of the same screen. |
| frontend/assets/js/password-change-modal.js | No script reference. Active account flows are implemented separately. |
| frontend/assets/js/teacher-attendance.js | No script reference. The active attendance pages have their own handlers. |

Added three shared gallery assets, one shared upload module, two test utilities and this report. Removed an unmounted self-registration handler, an unused reset-token method, duplicate gallery content, hidden download markup and duplicated setup and event handlers. Removed three administrator-only test utilities with no project callers, including name-pattern bulk deletion and forced teacher deletion. The removed paths under /api/admin were /test-teachers, /cleanup-test-teachers and /teachers/:teacherId/force-delete. Normal account deactivation, restoration and permanent removal remain available.

## Changes

- Dashboard startup loads the selected admin section. Concurrent class selectors share an in-flight request. Student class labels use the signed-in profile without requesting the admin class list. Student creation and edits resolve class IDs to active class names for the LMS, finance and chat.
- The admin statistics controller uses an aggregation and a class count. Shared handlers cover role-specific account reads and deactivation. Finance summaries narrow projections and reuse the annual request when filters match.
- Attendance uses shared date filters, a roster lookup map and validated bulk writes. Teacher requests are constrained by assigned class, including missing filters, conflicting IDs and individual record changes. Student summaries are self-scoped.
- Removed redundant Class index declarations while retaining unique fields. Added student roster and role indexes, explicit finance compound indexes and a gallery sort index. No existing database indexes were dropped.
- Teacher and student galleries share styles, listing, modal and download code. All four media pages share escaping. Preview queries return one file per collection. Folder queries omit the duplicate flat file array. The default API retains both representations.
- Profile and gallery uploads use server-selected extensions and header checks. Gallery deletion cleans up generated disk files. The suite uses a temporary upload directory. Header checks cannot establish that an entire file is safe.
- Restricted event writes to staff, excluded reset metadata from normal queries, narrowed authentication reads and enforced socket token expiry. Chat refresh reconciles group membership from active rosters. Extended ignore rules for private keys, npm configuration, cloud files, dumps and archives.

## Dependencies

The initial audit traced three critical entries to two driver advisories covering SRV validation (GHSA-qmhq-mh7j-xr7c) and OIDC host restrictions (GHSA-c5cf-gf4q-92vj). The affected chains were Mongoose and the disposable MongoDB helper. Updated Mongoose from the 7.x range to 9.13.7 and mongodb-memory-server-core from 10.2.3 to 12.1.0. The lockfile resolves their MongoDB drivers to 7.9.1 and 7.10.1 respectively. Migrated pre-hooks and the class update return option. No forced audit fix or permanent browser dependency was added. All remaining direct dependencies have project callers.

## Verification

Windows, Node 22.14.0, fictional records only. The sandbox blocked npm and loopback initially. Approved local runs used a temporary database and headless Chrome with Playwright Core 1.66.1. The new helper encountered a locked older cached executable. A cached 7.0.24 executable supported interim checks. The initial slow 7.0.28 download run outlived its original timeout and was stopped. Subsequent runs used the downloaded 7.0.28 binary.

- Clean npm ci succeeded. Both full and production-only npm audits reported zero vulnerabilities.
- npm run check parsed 114 JavaScript files and inline script blocks combined.
- npm test passed the school workflow, including account creation, roles, class assignment, attendance, planning, submission, grading, fees, events, meals, chat, media uploads, authenticated retrieval and deletion. The transfer and deactivation checks passed after moving the deleted-file check before deactivation so that authentication and file removal were tested separately.
- Chrome reached all three dashboards, checked admin totals and Kids navigation, opened gallery collections, triggered both role downloads and verified a student-to-teacher Socket.IO message. The first student download probe used a hidden button. The corrected probe uses the visible photo control.
- npm run dev in an isolated source copy returned HTTP 200 for / and /api/health and shut down after the probe. The first probe had a Windows path quoting error. Existing local records and credentials were left in place.

## Limits and handoff

Only selected browser workflows were exercised. External page resources were blocked during Chrome checks. Visual parity across devices, every modal, real PDF rendering, long-lived token expiry, upload concurrency and hosted persistence remain unverified. No live Atlas or Render resources were used. See [the deployment checklist](DEPLOYMENT.md).

Use fictional data only. Review old student records with missing or inconsistent class names and IDs, especially after class renames. Room membership refreshes when class chat is loaded. Immediate session revocation on logout or deactivation, full HTML sanitization across legacy templates, rate limiting, secure password recovery, file scanning, cross-document transaction safety and privacy controls still need review. The gallery remains shared across authenticated roles. Large inline media can still produce large responses. Review indexes and backups before migration. Check the original repository history separately for secrets and attribution.
