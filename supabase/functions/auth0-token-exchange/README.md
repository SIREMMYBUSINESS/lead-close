# Auth0 to Supabase session bridge

Auth0 stays the only sign-in screen. After Auth0 signs someone in, the app
sends Auth0's access token to this function, which verifies it against
Auth0's public keys (issuer + audience checked), mirrors the user into
Supabase auth if they don't exist yet, and returns a Supabase session
(access token + refresh token) for the same person.

verify_jwt must be false: the caller authenticates with an Auth0 token in
the Authorization header, not a Supabase JWT, and the function validates it
itself with jose against Auth0's JWKS.

The user mirror matches on email. Auth0-issued synthetic addresses (for
token subjects without an email claim) are namespaced under `@auth0.bridge`.
