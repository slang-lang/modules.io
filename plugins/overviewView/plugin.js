mPlugin = {

    // consts
    OVERVIEW_VIEW: "overviewView",

    // instance members
    pluginName: "overviewView",

    OnLoad: function() {
        // nothing to do here
    },

    OnLoadReady: function() {
        document.title = "Slang Modules";

        this.QueryModules();

        LoadingFinished();
    },

    QueryModules: function() {
        Parameters.clear();

        get( "summary/", ( response ) => {

            // user might have opened another page in the meantime
            if ( response.new_crates && IsPlugin( "overviewView" ) ) {
                mPlugin.RenderModules( response );
            }

        } );
    },

    RenderModules: function( data ) {
        $( "#num_downloads" ).innerText = Number( data.num_downloads ).toLocaleString();
        $( "#num_modules" ).innerText   = Number( data.num_crates ).toLocaleString();

        this.RenderList( "#just_updated", data.just_updated );
        this.RenderList( "#most_downloaded", data.most_downloaded );
        this.RenderList( "#new_crates", data.new_crates );
    },

    RenderList: function( element, modules ) {
        var tplModule = Templates.clone( "template-crate-list-item" );

        $( element ).innerHTML = modules.map( module => tplModule.clone()
                .bind( "CRATE", module.name )
                .bind( "ARCHITECTURE", module.architecture )
                .bind( "CRATE_URL", encodeURIComponent( module.name ) )
                .bind( "VERSION", module.newest_version )
                .str()
            ).join( "" );
    }

};

mCurrentPlugin = mPlugin;
