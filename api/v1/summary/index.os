#!/usr/bin/env webscript

// library imports

// project imports
import libs.API.Utils;
import libs.Database.Tables.Modules;
import libs.MainProcessJsonDB;
import libs.Modules.Queries;
import libs.Modules.Serializer;


public void Process( int, string )
{
    retrieveModuleMetaData();

    retrieveModules( "just_updated", "last_update DESC" );
    retrieveModules( "most_downloaded", "downloads DESC" );
    // we don't store when a module has been downloaded, so this is the same as "most_downloaded"
    retrieveModules( "most_recently_downloaded", "downloads DESC" );
    retrieveModules( "new_crates", "added DESC" );

    Json.BeginArray( "popular_keywords" );
    Json.EndArray();

    Json.BeginArray( "popular_categories" );
    Json.EndArray();
}

private void retrieveModuleMetaData() throws
{
    Database.Query( "SELECT COUNT( DISTINCT name ) AS num_modules, COALESCE( SUM( downloads ), 0 ) AS num_downloads FROM modules" );
    Database.FetchRow();

    Json.AddElement( "num_crates", cast<int>( Database.GetFieldValue( "num_modules" ) ) );
    Json.AddElement( "num_downloads", cast<int>( Database.GetFieldValue( "num_downloads" ) ) );
}

private void retrieveModules( string key, string order ) throws
{
    var collection = new TModulesCollection( Database.Handle, Modules.LatestQuery() + " ORDER BY " + order + ", name ASC LIMIT 10" );

    Json.BeginArray( key );
    foreach ( TModulesRecord record : collection ) {
        Modules.AddJson( record, false );
    }
    Json.EndArray();
}
