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

    var collection = new TModulesCollection( Database.Handle, Modules.SummaryQuery() );

    retrieveModules( "just_updated", collection, 0 );
    retrieveModules( "most_downloaded", collection, 10 );
    retrieveModules( "new_crates", collection, 20 );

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

private void retrieveModules( string key, TModulesCollection collection, int offset ) throws
{
    Json.BeginArray( key );
    for ( var index = offset; index < collection.size() && index < offset + 10; index++ ) {
        Modules.AddJson( collection.at( index ), false );
    }
    Json.EndArray();
}
