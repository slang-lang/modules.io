mPlugin = {

    // consts
    SEARCH_VIEW: "SEARCH",
    SORT_LABELS: {
        "relevance": "Relevance",
        "downloads": "All-Time Downloads",
        "recent-updates": "Recent Updates",
        "new": "Newly Added"
    },

    // instance members
    pluginName: "searchView",
    page: 1,
    query: "",
    sort: "relevance",

    OnLoad: function() {
        // nothing to do here
    },

    OnLoadReady: function() {
        this.query = Parameters.get( "q" ) || "";
        this.sort  = Parameters.get( "sort" ) || "relevance";
        this.page  = Parameters.get( "page" ) || 1;

        this.QueryModules();
    },

    QueryModules: function() {
        // "current" identifies the request, since responses may arrive in a different order
        var current = this.request = {};

        Parameters.clear();
        Parameters.add( "page", this.page );
        Parameters.add( "q", this.query );
        Parameters.add( "sort", this.sort );

        get( "crates/", ( response ) => {

            if ( !IsPlugin( "searchView" ) || mPlugin.request != current ) {
                return;
            }

            if ( response.crates ) {
                mPlugin.RenderHeader();
                mPlugin.RenderModules( response );
                mPlugin.RenderPages( response.meta );
            }
            else {
                notifyErrorNT( "The search is currently not available." );
            }

            LoadingFinished();

        }, () => {

            notifyErrorNT( "The search is currently not available." );

            LoadingFinished();

        } );
    },

    RenderHeader: function() {
        document.title = ( this.query ? "Search results for '" + this.query + "'" : "All modules" ) + " - Slang Modules";

        // keep the search field in sync, e.g. after using the browser's back button
        $( "#search" ).value = this.query;

        $( "#search_results_header" ).innerHTML = Templates.clone( this.query ? "template-search-results-header" : "template-all-modules-header" )
            .bind( "SEARCH", this.query )
            .str();

        $( "#sort_label" ).innerText = this.query || this.sort != "relevance" ? this.SORT_LABELS[ this.sort ] : "Name";

        var tplOrder = Templates.clone( "template-sort-order" );
        $( "#sort_orders" ).innerHTML = Object.keys( this.SORT_LABELS ).map( order => tplOrder.clone()
                .bind( "LABEL", this.query || order != "relevance" ? this.SORT_LABELS[ order ] : "Name" )
                .bind( "ORDER", order )
                .bind( "URL", Router.SearchURL( this.query, order ) )
                .str()
            ).join( "" );
    },

    RenderModules: function( modules ) {
        var tplLinks  = Templates.clone( "template-search-result-links" );
        var tplResult = Templates.clone( "template-search-result" );

        $( "#results" ).innerHTML = modules.crates.map( module => tplResult.clone()
                .bind( "CRATE", module.name )
                .bind( "ARCHITECTURE", module.architecture )
                .bind( "CRATE_URL", encodeURIComponent( module.name ) )
                .bind( "DESCRIPTION", module.description )
                .bind( "DOWNLOADS_ALL_TIME", module.downloads )
                .bind( "LAST_UPDATE", FormatDate( module.updated_at ) )
                .bind( "LAST_UPDATE_ISO", module.updated_at )
                .bind( "VERSION", module.newest_version )
                .bindHTML( "LINKS", IsWebURL( module.repository ) ? tplLinks.clone().bind( "LINK_REPOSITORY", module.repository ).str() : "" )
                .str()
            ).join( "" );
    },

    RenderPages: function( meta ) {
        var first    = ( meta.page - 1 ) * meta.per_page + 1;
        var last     = Math.min( meta.page * meta.per_page, meta.total );
        var numPages = Math.ceil( meta.total / meta.per_page );

        $( "#results_range" ).innerText = first <= last ? first + "-" + last : "0";
        $( "#results_total" ).innerText = meta.total;

        if ( numPages < 2 ) {
            $( "#pages" ).innerHTML = "";
            return;
        }

        var tplPage = Templates.clone( "template-page" );

        // at most 9 pages with the current page in the center
        var from = Math.max( 1, Math.min( meta.page - 4, numPages - 8 ) );
        var to   = Math.min( numPages, from + 8 );

        var pages = "";
        for ( var page = from; page <= to; ++page ) {
            pages += tplPage.clone()
                        .bind( "CLASS", page == meta.page ? "active" : "" )
                        .bind( "PAGE", page )
                        .bind( "URL", Router.SearchURL( this.query, this.sort, page ) )
                        .str();
        }

        var next     = Math.min( meta.page + 1, numPages );
        var previous = Math.max( Math.min( meta.page - 1, numPages ), 1 );

        $( "#pages" ).innerHTML = Templates.clone( "template-pages" )
            .bind( "NEXT", next )
            .bind( "NEXT_URL", Router.SearchURL( this.query, this.sort, next ) )
            .bind( "PREVIOUS", previous )
            .bind( "PREVIOUS_URL", Router.SearchURL( this.query, this.sort, previous ) )
            .bindHTML( "PAGES", pages )
            .str();
    },

    ShowPage: function( page ) {
        return Router.ShowSearch( this.query, this.sort, page );
    },

    SortBy: function( order ) {
        return Router.ShowSearch( this.query, order );
    }

};

mCurrentPlugin = mPlugin;
