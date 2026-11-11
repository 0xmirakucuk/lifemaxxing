#!/usr/bin/env bash
# Runs the Supabase migration + RLS/sync tests against a local PostgreSQL (15+).
# Usage: PGHOST=localhost PGUSER=postgres ./scripts/test-db.sh
set -euo pipefail
DB="${TEST_DB:-lifemaxxing_test}"
cd "$(dirname "$0")/.."
psql -v ON_ERROR_STOP=1 -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
psql -v ON_ERROR_STOP=1 -q -d "$DB" \
  -f supabase/tests/00_supabase_stub.sql \
  -f supabase/migrations/20261108000000_initial_schema.sql \
  -f supabase/migrations/20261111000000_engagement_notifications.sql \
  -f supabase/tests/10_rls_and_sync.sql
