#!/usr/bin/env webscript

// library imports

// project imports
import libs.API.Utils;
import libs.Consts.Pagination;
import libs.Database.Tables.Modules;
import libs.MainProcessJsonDB;
import libs.Modules.Queries;
import libs.Modules.Serializer;


public void Process( int, string )
{
    var name    = API.retrieve( "crate", "" );
    var architecture = API.retrieve( "architecture", "" );
    var page    = API.retrieve( "page", 1 );
    var perPage = API.retrieve( "per_page", Consts.NUM_ITEMS_PER_PAGER );
    var query   = API.retrieve( "q", "" );
    var sort    = API.retrieve( "sort", "" );

    if ( page < 1 ) {
        page = 1;
    }
    if ( perPage < 1 || perPage > Consts.MAX_ITEMS_PER_PAGE ) {
        perPage = Consts.NUM_ITEMS_PER_PAGER;
    }

    var filter = "";
    if ( name ) {
        filter = "name = '" + name + "'";
        if ( architecture ) {
            filter += " AND architecture = '" + architecture + "'";
        }
    }
    else if ( query ) {
        filter = "name LIKE '%" + query + "%' OR keywords LIKE '%" + query + "%'";
    }

    retrieveModules( filter, orderBy( sort, query ), page, perPage );
}

private string orderBy( string sort, string query ) const
{
    // never pass the value received from the client on to the database
    if ( sort == "downloads" ) {
        return "downloads DESC, name ASC";
    }
    if ( sort == "new" ) {
        return "added DESC, name ASC";
    }
    if ( sort == "recent-updates" ) {
        return "last_update DESC, name ASC";
    }
    if ( query ) {
        // relevance: exact matches first, followed by names starting with, and names containing the search term
        return "name = '" + query + "' DESC, name LIKE '" + query + "%' DESC, name LIKE '%" + query + "%' DESC, name ASC";
    }

    return "name ASC";
}

private void retrieveModules( string filter, string order, int page, int perPage ) throws
{
    var latest = Modules.LatestQuery( filter );

    Database.Query( "SELECT COUNT(*) AS total FROM ( " + latest + " ) modules" );
    Database.FetchRow();
    var total = cast<int>( Database.GetFieldValue( "total" ) );

    var query = latest + " ORDER BY " + order + " LIMIT " + ( page - 1 ) * perPage + ", " + perPage;
    // print( query );
    var collection = new TModulesCollection( Database.Handle, query );

    Json.BeginArray( "crates" );
    foreach ( TModulesRecord record : collection ) {
        Modules.AddJson( record, true );
    }
    Json.EndArray();

    Json.BeginObject( "meta" );
        Json.AddElement( "total", total );
        Json.AddElement( "page", page );
        Json.AddElement( "per_page", perPage );
        if ( page * perPage < total ) {
            Json.AddElement( "next_page", page + 1 );
        }
        else {
            Json.AddObject( "next_page", "null" );
        }
        if ( page > 1 ) {
            Json.AddElement( "prev_page", page - 1 );
        }
        else {
            Json.AddObject( "prev_page", "null" );
        }
    Json.EndObject();
}
