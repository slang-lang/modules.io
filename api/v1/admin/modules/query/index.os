#!/usr/bin/env webscript

// library imports

// project imports
import libs.API.Profile;
import libs.API.Utils;
import libs.Database.Tables.Modules;
import libs.MainProcessJsonDB;
import libs.Modules.Queries;
import libs.Modules.Serializer;


public void Process( int, string )
{
    API.VerifyApiKey();

    var owner = API.retrieve( "identifier" );

    retrieveAllModulesByOwner( owner );
}

private void retrieveAllModulesByOwner( string owner ) throws
{
    var query = Modules.LatestQuery( "owner = '" + owner + "'" ) + " ORDER BY name ASC";
    // print( query );

    var collection = new TModulesCollection( Database.Handle, query );

    Json.BeginArray( "modules" );
    foreach ( TModulesRecord record : collection ) {
        Modules.AddJson( record, false );
    }
    Json.EndArray();
}
