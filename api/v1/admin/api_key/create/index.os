#!/usr/bin/env webscript

// library imports

// project imports
import libs.Accounts.AccountTools;
import libs.API.Profile;
import libs.API.Utils;
import libs.MainProcessJsonDB;


public void Process( int, string )
{
    API.VerifyApiKey();

    var identifier = API.retrieve( "identifier" );

    Accounts.GenerateApiKey( identifier );

    Json.AddElement( "apiKey", Accounts.GetApiKey( identifier ) );
    Json.AddElement( "result", "success" );
}

