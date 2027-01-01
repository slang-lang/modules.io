#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

php tests/test_semver.php
php tests/test_source_consistency.php
./SyntaxCheck.os
