# ADR-001: Use JWT for Stateless Authentication

## Status
Accepted

## Context
Nexo needed authentication that:
- Works with single-page React app
- Doesn't require server session storage
- Scales to multiple backend instances
- Simple to implement and test

Options considered:
- Session cookies: Stateful, requires server memory
- JWT: Stateless, scales horizontally
- OAuth2: Overkill for internal team app

## Decision
Use JWT (JSON Web Tokens) stored in localStorage for stateless authentication.

## Rationale
1. **Stateless:** No session storage needed; scales horizontally
2. **Simple:** Standard, well-understood implementation
3. **SPA-Friendly:** Works naturally with React and localStorage
4. **Self-contained:** Token includes user info (email, role)

## Consequences
- **Positive:**
  - Can scale backend without shared session state
  - Frontend can verify token without server call
  - Easy to test (no session mocking)
  
- **Negative:**
  - Token cannot be revoked immediately (exp time ~1 hour)
  - Slightly larger request size (token in header)
  - localStorage vulnerable to XSS (use httpOnly in production)

## Implementation
- Token generation: Spring Security with jjwt library
- Token claims: `userId`, `email`, `role`, `exp`
- Verification: Custom Spring filter on each request
- Logout: Client-side (remove token), token expires server-side
