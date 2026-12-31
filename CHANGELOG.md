## [Unreleased] — Authentication and privacy improvements

- Hardened token validation and bounded login attempts.
- Disabled demo password recovery in production; removed misleading login controls.
- Retired stale offline caching and removed the unreferenced prototype script, stylesheet and manifest.
- Bounded admin user pagination and added security regression tests.


## [Unreleased] - 2026-12-29

### Added

- MongoDB Atlas application database configuration.
- Mandatory database connection configuration.
- Search engine noindex response headers.
- Updated cloud deployment documentation.
- Updated optimization and testing reports.

### Changed

- Simplified database connection and shutdown logic.
- Updated environment configuration requirements.
- Updated README with installation and testing instructions.
- Documented production dependency installation.

### Removed

- Embedded local MongoDB runtime.
- Automatic local database fallback.
- Automatic local administrator credential generation.
- Obsolete local database files.

### Verified

- 114 JavaScript and inline scripts parsed successfully.
- Automated integration workflow passed.
- Zero dependency vulnerabilities reported by npm audit.
- MongoDB Atlas connection successful.
- API health check successful.
- Production startup successful.

### Pending

- Final source code and security review.
- Full browser testing.
- Render deployment.
- Persistent cloud file storage.
