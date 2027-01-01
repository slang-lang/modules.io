<?php

function semverKey(string $version): array
{
    $withoutBuild = explode('+', $version, 2)[0];
    $parts = explode('-', $withoutBuild, 2);
    $core = array_map('intval', explode('.', $parts[0]));

    $identifiers = [];
    if (isset($parts[1])) {
        foreach (explode('.', $parts[1]) as $identifier) {
            $identifiers[] = ctype_digit($identifier)
                ? [0, (int) $identifier]
                : [1, $identifier];
        }
    } else {
        $identifiers[] = [2, ''];
    }

    return [$core[0], $core[1], $core[2], $identifiers];
}

function compareSemver(string $left, string $right): int
{
    $leftCore = semverKey($left);
    $rightCore = semverKey($right);

    for ($index = 0; $index < 3; $index++) {
        $comparison = $leftCore[$index] <=> $rightCore[$index];
        if ($comparison !== 0) {
            return $comparison;
        }
    }

    $leftIdentifiers = $leftCore[3];
    $rightIdentifiers = $rightCore[3];
    $count = max(count($leftIdentifiers), count($rightIdentifiers));

    for ($index = 0; $index < $count; $index++) {
        $leftIdentifier = $leftIdentifiers[$index] ?? [2, ''];
        $rightIdentifier = $rightIdentifiers[$index] ?? [2, ''];

        if (!isset($leftIdentifiers[$index])) {
            return -1;
        }
        if (!isset($rightIdentifiers[$index])) {
            return 1;
        }

        if ($leftIdentifier[0] === 2 && $rightIdentifier[0] !== 2) {
            return 1;
        }
        if ($rightIdentifier[0] === 2 && $leftIdentifier[0] !== 2) {
            return -1;
        }

        $comparison = $leftIdentifier[0] <=> $rightIdentifier[0];
        if ($comparison !== 0) {
            return $comparison;
        }

        $comparison = $leftIdentifier[1] <=> $rightIdentifier[1];
        if ($comparison !== 0) {
            return $comparison;
        }
    }

    return 0;
}

$ordered = [
    '1.0.0-alpha',
    '1.0.0-alpha.1',
    '1.0.0-alpha.beta',
    '1.0.0-beta',
    '1.0.0-beta.2',
    '1.0.0-beta.11',
    '1.0.0-rc.1',
    '1.0.0',
];

$sorted = $ordered;
usort($sorted, static function (string $left, string $right): int {
    return compareSemver($left, $right);
});

if ($sorted !== $ordered) {
    fwrite(STDERR, json_encode($sorted) . PHP_EOL);
    throw new RuntimeException('SemVer precedence failed');
}

echo "SemVer precedence tests passed\n";
