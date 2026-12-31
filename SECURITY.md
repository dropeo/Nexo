# Security

Nexo is a portfolio project. Its live demo holds sample data only: please do not enter real personal data or passwords.

## Reporting a vulnerability

Open an [issue](https://github.com/dropeo/Nexo/issues) that says which part is affected, without the steps to
exploit it, and ask for a private contact. The details are then shared in private.

Only the latest version on the default branch is maintained.

## In scope

- The web app in `frontend/`.
- The API in `backend/`: sign-in, roles and the rules about who can change what.
- The Docker files and the CI workflow.

## What already protects the project

- Every rule about who can see or change something is checked on the server, not only hidden in the interface.
- The user is read from the database on every request: a disabled account or a changed role applies at once.
- Sign-in locks an IP and email pair for 15 minutes after 5 failures, and answers the same for an unknown email.
- Passwords are stored with bcrypt (cost 12). Without `JWT_SECRET` a random key is created at each start.
- The browser gets a strict Content Security Policy with Trusted Types.
