
function execute( pluginFunc, callback_success = OnSuccess, callback_error = OnErrorIgnored, callback_abort = OnAbortIgnored )
{
    return API.execute( pluginFunc, callback_success, callback_error, callback_abort );
}

// HTTP methods
function get( url, callbackSuccess = OnSuccess, callbackError = OnErrorIgnored, callbackAbort = OnAbortIgnored )
{
    return API.get( url, callbackSuccess, callbackError, callbackAbort );
}
function getExternal( url, callbackSuccess = OnSuccess, callbackError = OnErrorIgnored, callbackAbort = OnAbortIgnored )
{
    return API.external( url, "GET", null, callbackSuccess, callbackError, callbackAbort );
}
function patch( url, callbackSuccess = OnSuccess, callbackError = OnErrorIgnored, callbackAbort = OnAbortIgnored )
{
    return API.post( url, callbackSuccess, callbackError, callbackAbort, "PATCH" );
}
function post( url, callbackSuccess = OnSuccess, callbackError = OnErrorIgnored, callbackAbort = OnAbortIgnored )
{
    return API.post( url, callbackSuccess, callbackError, callbackAbort );
}
function postExternal( url, body, callbackSuccess = OnSuccess, callbackError = OnErrorIgnored, callbackAbort = OnAbortIgnored )
{
    return API.external( url, "POST", body, callbackSuccess, callbackError, callbackAbort );
}


API = {

    postfix: "",
    prefix: "api",
    protocol: "https",
    version: "v1",

    Constructor: function( prefix, postfix, protocol, version ) {
        this.prefix   = prefix   ? prefix   : "";
        this.postfix  = postfix  ? postfix  : "";
        this.protocol = protocol ? protocol : "";
        this.version  = version  ? version  : "";
    },

    external: function( url, method, body, callbackSuccess, callbackError = OnErrorIgnored, callbackAbort = OnAbortIgnored ) {
        fetch( url, {
            method: method,
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json"
            },
            body: body,
            cache: "default"
          } )
            .then( response => {
                if ( !response.ok ) {
                    throw new Error( "HTTP error " + response.status );
                }

                return response.json();
            } )
            .then( data => {
                callbackSuccess( data );
            } )
            .catch( error => {
                callbackError( error );
            } );
    },

    get: function( pluginFunc, callbackSuccess, callbackError = OnErrorIgnored, callbackAbort = OnAbortIgnored, method = "GET" ) {
        if ( pluginFunc.length === 0 ) {
            return false;
        }

        var pluginURL = this.__buildApiUrl__( pluginFunc, true );

        var xmlhttp = new XMLHttpRequest();
        xmlhttp.addEventListener( "abort", callbackAbort, false );
        xmlhttp.addEventListener( "error", callbackError, false );
        xmlhttp.addEventListener( "load", ( event ) => {
            if ( xmlhttp.readyState == 4 ) {
                if ( xmlhttp.status == 200 ) {
                    var json = {};

                    if ( ParseJSON( event.currentTarget.responseText, json ) ) {
                        callbackSuccess( json.message );
                    }
                    else {
                        callbackError( event );
                    }
                }
                else {
                    callbackError( event );
                }
            }
        }, false );
        xmlhttp.open( method, pluginURL, true );
        xmlhttp.send();

        return true;
    },

    post: function( pluginFunc, callbackSuccess, callbackError = OnErrorIgnored, callbackAbort = OnAbortIgnored, method = "POST" ) {
        if ( pluginFunc.length === 0 ) {
            return false;
        }

        var pluginURL = this.__buildApiUrl__( pluginFunc, true );

        var xmlhttp = new XMLHttpRequest();
        xmlhttp.addEventListener( "abort", callbackAbort, false );
        xmlhttp.addEventListener( "error", callbackError, false );
        xmlhttp.addEventListener( "load", ( event ) => {
            if ( xmlhttp.readyState == 4 ) {
                if ( xmlhttp.status == 200 ) {
                    var json = {};

                    if ( ParseJSON( event.currentTarget.responseText, json ) ) {
                        if ( json.message.result && json.message.result == "success" ) {
                            callbackSuccess( json.message );
                        }
                        else {
                            callbackError( event );
                        }
                    }
                    else {
                        callbackError( event );
                    }
                }
                else {
                    callbackError( event );
                }
            }
        }, false );
        xmlhttp.open( method, pluginURL, true );
        xmlhttp.send();

        return true;
    },

    __buildApiUrl__: function( pluginFunc, addParameters, version ) {
        if ( !version ) {
            version = this.version;		// use most recent API version
        }

        // based on currently selected theme remove trading-URL
        var hostname = this.protocol + "://" + this.prefix + window.location.host + "/" + this.postfix;

        var paramStr = "";
        var result = pluginFunc;

        if ( addParameters !== false ) {
            for ( var i = 0; i < Parameters.size(); i++ ) {
                var name = Parameters.at(i).name;
                var value = Parameters.at(i).value;

                if ( value === null || value === undefined ) {
                    continue;
                }

                paramStr += ( paramStr ? "&" : "" ) + encodeURIComponent( name ) + "=" + encodeURIComponent( value );
            }

            if ( paramStr !== "" ) {
                result += "?" + paramStr;
            }
        }

        return hostname + "/" + version + "/" + result;
    },

    __buildPluginUrl__: function( pluginFunc, addParameters ) {
        return this.__buildUrl__( "plugins/" + pluginFunc, addParameters );
    },

    __buildUrl__: function( funcName, addParameters ) {
        var paramStr = "";
        var result = funcName;

        if ( addParameters !== false ) {
            for ( var i = 0; i < Parameters.size(); i++ ) {
                var name = Parameters.at(i).name;
                var value = Parameters.at(i).value;

                if ( value === null || value === undefined ) {
                    continue;
                }

                paramStr += ( paramStr ? "&" : "" ) + encodeURIComponent( name ) + "=" + encodeURIComponent( value );
            }

            if ( paramStr !== "" ) {
                result += "?" + paramStr;
            }
        }

        // plugins are always relative to the root, no matter which page is currently shown in the address bar
        return window.location.origin + "/" + result;
    }

};

