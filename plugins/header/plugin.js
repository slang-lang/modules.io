
mHeader = {

    // consts
    HEADER_VIEW: "header",

    // instance members
    pluginName: "header",

    Search: function() {
        var query = $( "#search" ).value.trim();
        if ( !query ) {
            return;
        }

        Router.ShowSearch( query );
    },

    Username: function() {
        if ( Account.IsLoggedIn() ) {
            return Router.ShowSettings();
        }

        window.location.assign( "/login" );

        return false;
    }

};
