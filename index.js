
const cachedEntities = {
    languages: [],
    plugin: null,
    renderComponent: true,
    settings: null,
    stats: {
        pageLoadedAt: null,
    },
    template: null,
};

///////////////////////////////////////////////////////////////////////////////
// User event handling

function OnLoadReady()
{
    Globals.Admin = false;
    Globals.Debug = false;

    API.Constructor( "", "api", window.location.protocol.replace( ":", "" ), "v1" );

    var token = GetURLParameter( "token" );
    if ( token ) {
        Cache.token = token;
        Cache.Store();

        // remove the token from the address bar and the browser's history
        history.replaceState( null, "", "/" );
    }
}

// Restores the session of a returning user, the callback is always executed
function RestoreSession( callback )
{
    if ( !Cache.token || Account.IsLoggedIn() ) {
        callback();
        return;
    }

    Account.GithubLogin( Cache.token, () => {
        Cache.FetchUserInfo( RefreshUserName );
        Cache.FetchSettings();

        callback();
    }, ( message ) => {
        if ( message == "GitHub did not accept the token" ) {
            // token has expired or has been revoked
            Cache.token = null;
            Cache.Store();
        }

        notifyError( "LOGIN_FAILED" );

        callback();
    } );
}

function OnLoginFailed( event )
{
    //alert( "OnLoginFailed()" );

    // your code goes here...

    notifyError( "LOGIN_FAILED" );
}

function OnLoginSuccess( event )
{
    //alert( "OnLoginSuccess()" );

    // your code goes here...

    LoadPlugin( "start" );
}

function OnLogout( event )
{
    //alert( "OnLogout()" );

    // your code goes here...

    notifySuccess( "LOGOUT_SUCCESS" );
}

function OnLogoutFailed( event )
{
    //alert( "OnLogoutFailed()" );

    // your code goes here...
}

function OnLogoutSuccess( event )
{
    //alert( "OnLogoutSuccess()" );

    // reload the page to get rid of all user specific data
    window.location.assign( "/" );
}

// User event handling
///////////////////////////////////////////////////////////////////////////////

function RefreshUserName()
{
    var loggedIn = Account.IsLoggedIn();
    var userInfo = Cache.userInfo || {};

    // the display name is optional on GitHub
    var name = loggedIn ? ( userInfo.name || userInfo.login || Account.username ) : "Log in with GitHub";

    $all( ".user-login" ).forEach( element => {
        element.innerText = name;
        element.setAttribute( "href", loggedIn ? "/settings" : "/login" );
    } );
}

function Search()
{
    mHeader.Search();
}
