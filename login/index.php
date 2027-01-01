<?php

require_once __DIR__ . '/../github-callback/config.php';

$redirect_uri = 'https://modules.slang-lang.org/github-callback/';

// GitHub authorization endpoint
$auth_url = "https://github.com/login/oauth/authorize?" . http_build_query([
    'client_id' => $client_id,
    'redirect_uri' => $redirect_uri,
    'scope' => 'user',
]);

// Redirect the user to GitHub for authentication
header("Location: $auth_url");
exit;

?>
