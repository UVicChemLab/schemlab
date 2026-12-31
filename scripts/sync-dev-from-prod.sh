#!/usr/bin/env bash
# Copy production data into the local dev database (wipes all local data).
#
# Requires PROD_DATABASE_URL (the DIRECT Neon endpoint, not the pooled one)
# in mise.local.toml [env], then run: mise run db-sync
#
# The local schema is a superset of production's (extra nullable
# question.organization_id), so a data-only restore is safe; the denormalized
# column is backfilled from each question's set afterwards.
set -euo pipefail

DB_CONTAINER_NAME="schemlab-postgres"
LOCAL_DB_URL="postgresql://postgres:password@localhost:5432/schemlab"

: "${PROD_DATABASE_URL:?Set PROD_DATABASE_URL in mise.local.toml [env], then run via: mise run db-sync}"

echo "This wipes ALL local dev data and replaces it with a copy of production"
echo "(including real user emails, password hashes and OAuth tokens)."
read -r -p "Continue? [y/N] " REPLY
case "$REPLY" in
[yY] | [yY][eE][sS]) ;;
*) echo "Aborted." ; exit 1 ;;
esac

echo "Dumping production..."
docker exec -e PROD_DATABASE_URL="$PROD_DATABASE_URL" "$DB_CONTAINER_NAME" sh -c \
  'pg_dump "$PROD_DATABASE_URL" --format=custom --no-owner --no-privileges --file /tmp/prod.dump'

echo "Truncating local tables..."
docker exec "$DB_CONTAINER_NAME" psql -U postgres -d schemlab -c \
  "TRUNCATE \"user\", account, authenticator, \"verificationToken\", \"PasswordResetToken\", \"TwoFactorToken\", organization, role, user_organization_role, \"set\", \"type\", level, question, answer RESTART IDENTITY CASCADE;"

echo "Restoring production data..."
docker exec "$DB_CONTAINER_NAME" sh -c \
  'pg_restore --list /tmp/prod.dump | grep -v drizzle > /tmp/toc.txt && pg_restore --data-only --disable-triggers --no-owner --use-list=/tmp/toc.txt --dbname '"$LOCAL_DB_URL"' /tmp/prod.dump'

echo "Backfilling question.organization_id from sets..."
docker exec "$DB_CONTAINER_NAME" psql -U postgres -d schemlab -c \
  "UPDATE question SET organization_id = (SELECT s.organization_id FROM \"set\" s WHERE s.set_id = question.set_id) WHERE organization_id IS NULL;"

echo "Done. Local dev now mirrors production data."
