<?php

function readSource(string $path): string
{
    $source = file_get_contents(__DIR__ . '/../' . $path);
    if ($source === false) {
        throw new RuntimeException("Could not read $path");
    }

    return $source;
}

$queries = readSource('libs/Modules/Queries.os');
if (!str_contains($queries, 'PARTITION BY name, architecture')) {
    throw new RuntimeException('Latest-module query is not architecture-scoped');
}
if (!str_contains($queries, 'WITH latest AS')) {
    throw new RuntimeException('Summary query no longer uses one latest-module source');
}

$serializer = readSource('libs/Modules/Serializer.os');
foreach (['description', 'documentation', 'categories'] as $field) {
    if (!str_contains($serializer, 'JsonEscape( record.' . ucfirst($field) . ' )')) {
        throw new RuntimeException("$field is not serialized");
    }
}

$api = readSource('javascript/api.js');
if (!str_contains($api, 'window.location.origin')) {
    throw new RuntimeException('API requests are not same-origin');
}

echo "Source consistency tests passed\n";
