mPlugin = {

    // consts
    CRATE_VIEW: "crateView",

    // instance members
    pluginName: "crateView",

    OnLoad: function() {
        // nothing to do here
    },

    OnLoadReady: function() {
        this.QueryModule( Parameters.get( "crate" ), Parameters.get( "architecture" ) );
    },

    CopyInstallCommand: function() {
        navigator.clipboard.writeText( $( "#install_command" ).innerText )
            .then( () => { notifySuccessNT( "Copied to clipboard." ); } )
            .catch( () => { notifyErrorNT( "Could not access the clipboard." ); } );
    },

    QueryModule: function( crate, architecture ) {
        // "crate" identifies the request, since responses may arrive in a different order
        this.crate = crate;
        this.architecture = architecture;

        document.title = crate + " - Slang Modules";

        Parameters.clear();
        Parameters.add( "crate", crate );
        Parameters.add( "architecture", architecture || "" );

        get( "crates/", ( response ) => {

            if ( !IsPlugin( "crateView" ) || mPlugin.crate != crate || mPlugin.architecture != architecture ) {
                return;
            }

            if ( response.crates && response.crates.length ) {
                mPlugin.RenderModule( response.crates[ 0 ] );
            }
            else if ( response.crates ) {
                mPlugin.RenderNotFound( crate );
            }
            else {
                notifyErrorNT( "The module could not be loaded." );
            }

            LoadingFinished();

        }, () => {

            notifyErrorNT( "The module could not be loaded." );

            LoadingFinished();

        } );
    },

    RenderModule: function( module ) {
        var tplKeyword = Templates.clone( "template-keyword" );
        var tplVersion = Templates.clone( "template-module-version" );

        // keywords are stored as comma separated list
        var keywords = ( module.keywords || "" ).split( "," )
            .map( keyword => keyword.trim() )
            .filter( keyword => keyword )
            .map( keyword => tplKeyword.clone()
                .bind( "KEYWORD", keyword )
                .bind( "KEYWORD_URL", encodeURIComponent( keyword ) )
                .str()
            ).join( "" );

        var repository = !IsWebURL( module.repository ) ? "" : Templates.clone( "template-module-repository" )
            .bind( "LINK_REPOSITORY", module.repository )
            .str();

        var versions = module.versions.map( version => tplVersion.clone().bind( "VERSION", version ).str() ).join( "" );

        $( "#module" ).innerHTML = Templates.clone( "template-module" )
            .bind( "ARCHITECTURE", module.architecture )
            .bind( "CRATE", module.name )
            .bind( "DESCRIPTION", module.description )
            .bind( "DOWNLOADS_ALL_TIME", module.downloads )
            .bind( "LAST_UPDATE", FormatDate( module.updated_at ) )
            .bind( "LAST_UPDATE_ISO", module.updated_at )
            .bind( "NUM_VERSIONS", module.versions.length + ( module.versions.length == 1 ? " version" : " versions" ) )
            .bind( "REPORT_TITLE", encodeURIComponent( "Report module: " + module.name ) )
            .bind( "VERSION", module.newest_version )
            .bindHTML( "KEYWORDS", keywords )
            .bindHTML( "REPOSITORY", repository )
            .bindHTML( "VERSIONS", versions )
            .str();
    },

    RenderNotFound: function( crate ) {
        $( "#module" ).innerHTML = Templates.clone( "template-module-not-found" )
            .bind( "CRATE", crate )
            .str();
    }

};

mCurrentPlugin = mPlugin;
