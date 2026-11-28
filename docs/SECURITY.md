# APH — Security

## Principles

1. **Server-side secrets only.** Database URLs, service-role keys, AI keys and
   signing material live in `.env` on the server. The browser bundle contains no
   secrets — it only calls same-origin `/api/v1/*`.
2. **No plaintext passwords.** The demo admin password is stored as a PBKDF2
   hash (SHA-256, 120k iterations, per-build salt) and compared in constant time
   with `hmac.compare_digest`.
3. **Short-lived tokens.** Admin JWTs are HS256, expire after
   `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` (60 by default) and carry an explicit
   `role` claim; every `/api/v1/admin/*` route requires `administrator`.
4. **Least privilege in the UI.** The admin panel stores its token in
   `localStorage` for the demo; a production build moves to httpOnly cookies.

## Threat notes

| Risk | Mitigation |
|------|-----------|
| SQL injection | All queries via SQLAlchemy Core/ORM parameter binding; no string SQL with user input |
| Broken object access | Slugs are public read-only identifiers; writes require admin JWT |
| Mass assignment | Admin PATCH accepts an allow-list (`price_yer`, `rx`, `short_ar`, `warnings_ar`) via Pydantic |
| XSS | React escapes output; no `dangerouslySetInnerHTML` anywhere |
| CSRF | API is stateless + Bearer tokens (not cookie-authenticated) |
| DoS via search | `pageSize ≤ 100`, `q ≤ 120 chars`, indexed columns |
| Secret leakage | `.gitignore` covers `.env`, keys, service accounts; `.env.example` holds placeholders only |
| Supply chain | Pinned Python/Node dependency versions, lockfiles committed |

## Production checklist

- [ ] Rotate `JWT_SECRET` to a random 32+ byte value.
- [ ] Replace the bootstrap admin with Supabase Auth + `user_profiles.role`.
- [ ] Set `CORS_ORIGINS` to the exact production origin (not `*`).
- [ ] Terminate TLS at the reverse proxy; enable HSTS.
- [ ] Move admin tokens to httpOnly, Secure, SameSite=Lax cookies.
- [ ] Enable PostgreSQL RLS policies from `database/rls_policies.sql`.
- [ ] Turn on request rate limiting at the proxy for `/api/v1/admin/login`.
- [ ] Ship application logs to a central store with PII redaction.

## Reporting

Security issues: contact the project owner privately before public disclosure.
