///////////////////////////////////////////////////////////////////////////////
// mGlobals

var mCurrentPlugin = {};
var mPlugin;
var mPluginCSS;
var mPluginHTML;
var mPluginLoading;
var mPluginScript;
var mRefreshRate = 60; // in seconds
var mRefreshSubscribers = [];

var mElFooter;
var mElHeader;
var mElNavigation;
var mElUserMessage;
var mPluginLoadQueue = Promise.resolve();

// mGlobals
///////////////////////////////////////////////////////////////////////////////

///////////////////////////////////////////////////////////////////////////////
// Event handling

function OnAbort( event )
{
    // request execution aborted

    if ( mPlugin && mPlugin.OnAbort ) {
        mPlugin.OnAbort( event );
        return;
    }

    var message = "";

    if ( event.currentTarget && event.currentTarget.responseText ) {
        message = event.currentTarget.responseText;
    }
    else {
        message = event.message;
    }

    Notifications.notifyWarning( message );
}

function OnAbortIgnored( event )
{
    // we ignore this error
}

function OnError( event )
{
    // request execution failed

    if ( mPlugin && mPlugin.OnError ) {
        mPlugin.OnError( event );
        return;
    }

    var message = "";

    if ( event.currentTarget && event.currentTarget.responseText ) {
        message = event.currentTarget.responseText;
    }
    else {
        message = event.message;
    }

    Notifications.notifyError( message );
}

function OnErrorIgnored( event )
{
    // we ignore this error
}

function OnLoad()
{
    // Initializing components
    // {
    // Plugins
    mPluginCSS     = $( "#plugin_css" );
    mPluginHTML    = $( "#plugin_html" );
    mPluginLoading = $( "#plugin_loading" );
    mPluginScript  = $( "#plugin_script" );
    // }

    window.onpopstate = function( event ) {
        if ( event.state && event.state.id !== null ) {
            if ( !History.Go( event.state.id ) ) {
                // the page has been reloaded in the meantime
                window.location.reload();
            }
        }
    }

    mElFooter      = $( "#footer" );
    mElHeader      = $( "#header" );
    mElNavigation  = $( "#navigation" );
    mElUserMessage = $( "#user-message" );

    API.Constructor( "", "api", window.location.protocol.replace( ":", "" ), "v1" );

    if ( mElFooter ) LoadPluginInto( "footer", mElFooter );
    if ( mElHeader ) LoadPluginInto( "header", mElHeader );
    // if ( mElNavigation ) LoadPluginInto( "navigation", mElNavigation );

    History.Clear();

    LoadPlugin( "start", OnLoadReady );
}

function OnSuccess( event )
{
    // everything is okay
    if ( mPlugin && mPlugin.OnSuccess ) {
        mPlugin.OnSuccess( event );
        return;
    }

    // nothing to do here
}

// Event handling
///////////////////////////////////////////////////////////////////////////////

///////////////////////////////////////////////////////////////////////////////
// Plugin: Home

function FetchUserMessage()
{
    fetch( "user-message.json" )
        .then( response => {
            if ( !response.ok ) {
                throw new Error( "HTTP error " + response.status );
            }

            return response.json();
        } )
        .then( json => {
            if ( json.time > Globals.vm.stats.pageLoadedAt ) {
                if ( mElUserMessage ) {
                    mElUserMessage.innerHTML = json.message;

                    Translations.translate( mElUserMessage );
                }
            }
        } )
        .catch( function () {
            // we don't catch this
        } );
}

function LoadingFinished()
{
    if ( mPluginLoading ) mPluginLoading.classList.add( "hidden" );
    if ( mPluginHTML ) mPluginHTML.classList.remove( "hidden" );
}

function LoadingStarted()
{
    if ( mPluginLoading ) mPluginLoading.classList.remove( "hidden" );
    if ( mPluginHTML ) mPluginHTML.classList.add( "hidden" );
}

function ScrollToBottom()
{
    if ( mElFooter ) {
        mElFooter.scrollIntoView();
    }
}

function ScrollToTop()
{
    if ( mElHeader ) {
        mElHeader.scrollIntoView();
    }
}

// Plugin: Home
///////////////////////////////////////////////////////////////////////////////

///////////////////////////////////////////////////////////////////////////////
// Generic plugin loading

function __loadPluginCSS( pluginName, target, forceCacheRefresh )
{
    if ( pluginName.length === 0 ) {
        return false;
    }

    var root = target ? target : document.body;

    var pluginURL = API.__buildPluginUrl__( pluginName + "/style.css", false );
    pluginURL += "?v=" + APP_VERSION;

    var pluginCSS = document.createElement( "link" );
    pluginCSS.setAttribute( "rel", "stylesheet" );
    pluginCSS.setAttribute( "type", "text/css" );
    pluginCSS.setAttribute( "href", pluginURL );
    root.appendChild( pluginCSS );

    return true;
}

function __loadPluginHTML( pluginName, target, forceCacheRefresh )
{
    if ( pluginName.length === 0 ) {
        mPluginHTML.innerHTML = "";
        mPluginHTML.style.border = "0px";

        return false;
    }

    // optionally use index.os, index.php or index.html
    var pluginURL = API.__buildPluginUrl__( pluginName + "/", true );

    return fetch( pluginURL, { method: "POST" } )
        .then( response => {
            if ( !response.ok ) {
                throw new Error( "HTTP error " + response.status );
            }

            return response.text();
        } )
        .then( html => {
            if ( !target ) {
                return;
            }

            target.innerHTML = html;

            Translations.translate( target );
        } );
}

function __loadPluginJS( pluginName, target, callback, forceCacheRefresh )
{
    if ( pluginName.length === 0 ) {
        return Promise.resolve();
    }

    var root = target ? target : document.body;

    var pluginURL = API.__buildPluginUrl__( pluginName + "/plugin.js", false );

    return new Promise( ( resolve, reject ) => {
        var pluginJS = document.createElement( "script" );
        var complete = false;
        var loaded = function() {
            if ( complete ) {
                return;
            }

            complete = true;

            if ( mCurrentPlugin && mCurrentPlugin.OnLoad ) {
                mCurrentPlugin.OnLoad();
                mCurrentPlugin.OnLoadReady();
                mCurrentPlugin = {};

                Translations.translate( target );
            }

            if ( callback ) {
                callback();
            }

            resolve();
        };

        pluginJS.onload = loaded;
        pluginJS.onreadystatechange = function() {
            if ( pluginJS.readyState == "loaded" || pluginJS.readyState == "complete" ) {
                loaded();
            }
        };
        pluginJS.onerror = reject;

        pluginJS.setAttribute( "type", "text/javascript" );
        pluginJS.setAttribute( "src", pluginURL );
        root.appendChild( pluginJS );
    } );
}

function __enqueuePluginLoad( load )
{
    mPluginLoadQueue = mPluginLoadQueue.then( load, load );

    return mPluginLoadQueue;
}

function __loadPluginTemplateHTML( pluginName, target, forceCacheRefresh )
{
    if ( pluginName.length === 0 ) {
        mPluginHTML.innerHTML = "";
        mPluginHTML.style.border = "0px";

        return false;
    }

    // optionally use index.os, index.php or index.html
    var pluginURL = API.__buildPluginUrl__( pluginName + "/templates.html", true );

    return fetch( pluginURL, { method: "POST" } )
        .then( response => {
            if ( !response.ok ) {
                throw new Error( "HTTP error " + response.status );
            }

            return response.text();
        } )
        .then( html => {
            if ( !target ) {
                return;
            }

            target.innerHTML += html;

            Translations.translate( target );
        } );
}

function LoadPlugin( pluginName, callback, forceCacheRefresh )
{
    return __enqueuePluginLoad( () => {
        if ( mPlugin && mPlugin.pluginName == pluginName ) {
            // plugin is already running, it only has to be refreshed with the current parameters
            if ( mPlugin.OnLoadReady ) {
                mPlugin.OnLoadReady();
            }

            if ( callback ) {
                callback();
            }

            return Promise.resolve();
        }

        if ( mPlugin && mPlugin.OnUnload ) {
            mPlugin.OnUnload();
        }

        // show loading spinner
        LoadingStarted();

        // and automatically deactivate it after some time has passed,
        // in case the plugin hadn't deactivated is already
        setTimeout( () => { LoadingFinished(); }, 1000 * 3 );

        Parameters.add( "v", APP_VERSION );

        if ( Globals.Debug ) {
            var notification = document.createElement( "div" );
            notification.innerHTML += "<p>" + Parameters.toString() + "</p>";
            mPluginHTML.appendChild( notification );
        }

        mPlugin = null;

        forceCacheRefresh = false;

        return __loadPluginHTML( pluginName, mPluginHTML, forceCacheRefresh )
            .then( () => __loadPluginTemplateHTML( pluginName, mPluginHTML, forceCacheRefresh ) )
            .then( () => __loadPluginCSS( pluginName, mPluginHTML, forceCacheRefresh ) )
            .then( () => __loadPluginJS( pluginName, mPluginHTML, callback, forceCacheRefresh ) )
            .catch( error => {
                OnError( error );
                throw error;
            } );
    } );
}

function LoadPluginInto( pluginName, target, immediateCallback, asyncCallback )
{
    return __enqueuePluginLoad( () => {
        if ( immediateCallback ) {
            immediateCallback();
        }

        return __loadPluginHTML( pluginName, target )
            .then( () => __loadPluginTemplateHTML( pluginName, target ) )
            .then( () => __loadPluginCSS( pluginName, target, false ) )
            .then( () => __loadPluginJS( pluginName, target, asyncCallback, false ) )
            .catch( error => {
                OnError( error );
                throw error;
            } );
    } );
}

function LoadPluginWithHistory( pluginName, callback, url )
{
    History.PushState( pluginName, url );

    LoadPlugin( pluginName, callback );
}

// Generic plugin loading
///////////////////////////////////////////////////////////////////////////////
