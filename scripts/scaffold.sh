#!/usr/bin/env bash
# Creates the empty target folder structure. Safe to run repeatedly.
set -euo pipefail
dirs=(
  docs
  packages/shared/src/{enums,schemas,clock}
  packages/engine/src/{collections,policy,applications,updates,compliance,tasksequence}
  packages/engine/test
  packages/api/prisma/migrations
  packages/api/src/{routes,services,plugins}
  packages/api/test
  packages/agent/src/{handlers,logging}
  packages/agent/test
  "packages/web/app/(console)/assets"
  "packages/web/app/(console)/software"
  "packages/web/app/(console)/monitoring"
  "packages/web/app/(console)/administration"
  packages/web/app/software-center
  packages/web/components
  packages/web/lib
  scripts
)
for d in "${dirs[@]}"; do
  mkdir -p "$d"
done
find packages -type d -empty -exec touch {}/.gitkeep \;
echo "Scaffold ready."
