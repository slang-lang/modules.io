
// Maps URLs to plugins and vice versa, so that pages can be bookmarked, shared and reloaded

const SORT_ORDERS = [ "relevance", "downloads", "recent-updates", "new" ];

Router = {

    // opens the plugin that belongs to the current URL
    Route: function() {
        var path = window.location.pathname;
        var crate = path.match( /^\/crates\/([^/]+)\/?$/ );

        if ( crate ) {
            var params = new URLSearchParams( window.location.search );
            this.ShowModule( decodeURIComponent( crate[ 1 ] ), params.get( "architecture" ) );
        }
        else if ( path.match( /^\/(crates|search)\/?$/ ) ) {
            var params = new URLSearchParams( window.location.search );

            this.ShowSearch( params.get( "q" ), params.get( "sort" ), params.get( "page" ) );
        }
        else if ( path.match( /^\/settings\/?$/ ) && Account.IsLoggedIn() ) {
            this.ShowSettings();
        }
        else {
            this.ShowOverview();
        }

        return false;
    },

    // All of these return false, so that they can be used as click handlers for ordinary links

    ShowModule: function( name, architecture ) {
        Parameters.clear();
        Parameters.add( "crate", name );
        Parameters.add( "architecture", architecture || "" );

        var url = "/crates/" + encodeURIComponent( name );
        if ( architecture ) {
            url += "?architecture=" + encodeURIComponent( architecture );
        }

        LoadPluginWithHistory( "crateView", null, url );

        return this.__opened__();
    },

    ShowOverview: function() {
        Parameters.clear();

        LoadPluginWithHistory( "overviewView", null, "/" );

        return this.__opened__();
    },

    ShowSearch: function( query, sort, page ) {
        page = Math.max( 1, parseInt( page ) || 1 );
        sort = SORT_ORDERS.includes( sort ) ? sort : SORT_ORDERS[ 0 ];

        Parameters.clear();
        Parameters.add( "q", query || "" );
        Parameters.add( "sort", sort );
        Parameters.add( "page", page );

        LoadPluginWithHistory( "searchView", null, this.SearchURL( query, sort, page ) );

        return this.__opened__();
    },

    ShowSettings: function() {
        Parameters.clear();

        LoadPluginWithHistory( "settingsView", null, "/settings" );

        return this.__opened__();
    },

    SearchURL: function( query, sort, page ) {
        var params = new URLSearchParams();

        if ( query ) params.set( "q", query );
        if ( sort && sort != SORT_ORDERS[ 0 ] ) params.set( "sort", sort );
        if ( page > 1 ) params.set( "page", page );

        return ( query ? "/search" : "/crates" ) + ( params.size ? "?" + params : "" );
    },

    __opened__: function() {
        window.scrollTo( 0, 0 );

        return false;
    }

};
